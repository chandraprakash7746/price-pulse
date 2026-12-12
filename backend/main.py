import os
import io
import pandas as pd
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from database import get_db_connection
from pricing_engine import compute_recommendation

app = FastAPI(title="Price Pulse API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ActionRequest(BaseModel):
    action: str  # 'ACCEPTED', 'REJECTED', or 'PENDING'
    custom_price: float | None = None


async def read_tabular_file(upload_file: UploadFile) -> pd.DataFrame:
    """Reads both Excel (.xlsx/.xls) and CSV (.csv) files seamlessly."""
    content = await upload_file.read()
    filename = (upload_file.filename or "").lower()
    if filename.endswith((".xlsx", ".xls")):
        return pd.read_excel(io.BytesIO(content))
    return pd.read_csv(io.BytesIO(content))


def ingest_and_analyze(cat_df: pd.DataFrame, sales_df: pd.DataFrame, comp_df: pd.DataFrame):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("TRUNCATE TABLE recommendations, competitor_prices, sales_history, products RESTART IDENTITY CASCADE;")

        # 1. Insert products
        for _, row in cat_df.iterrows():
            cur.execute(
                """
                INSERT INTO products (product_id, name, category, pack_size_value, pack_size_unit, cost_price, current_price, min_margin_pct, stock_qty)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    str(row["product_id"]).strip(), str(row["name"]).strip(), str(row["category"]).strip(),
                    float(row["pack_size_value"]), str(row["pack_size_unit"]).strip(),
                    float(row["cost_price"]), float(row["current_price"]),
                    float(row.get("min_margin_pct", 15.0)), int(row["stock_qty"])
                ),
            )

        # 2. Insert sales history
        for _, row in sales_df.iterrows():
            cur.execute(
                """
                INSERT INTO sales_history (product_id, month_label, units_sold, revenue)
                VALUES (%s, %s, %s, %s)
                """,
                (str(row["product_id"]).strip(), str(row["month_label"]).strip(), int(row["units_sold"]), float(row["revenue"])),
            )

        # 3. Insert competitor prices
        for _, row in comp_df.iterrows():
            cur.execute(
                """
                INSERT INTO competitor_prices (matched_product_id, competitor_name, competitor_product_name, pack_size_value, pack_size_unit, listed_price, source_url, fetched_at)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    str(row["matched_product_id"]).strip(), str(row["competitor_name"]).strip(), str(row["competitor_product_name"]).strip(),
                    float(row["pack_size_value"]), str(row["pack_size_unit"]).strip(),
                    float(row["listed_price"]), str(row["source_url"]).strip(), str(row["fetched_at"]).strip()
                ),
            )

        # 4. Run pricing engine for each product
        cur.execute("SELECT * FROM products ORDER BY product_id;")
        products = cur.fetchall()

        for prod in products:
            pid = prod["product_id"]
            cur.execute("SELECT * FROM sales_history WHERE product_id = %s;", (pid,))
            sales = cur.fetchall()
            cur.execute("SELECT * FROM competitor_prices WHERE matched_product_id = %s;", (pid,))
            comps = cur.fetchall()

            rec = compute_recommendation(prod, sales, comps)
            if rec:
                cur.execute(
                    """
                    INSERT INTO recommendations (
                        product_id, market_min_unit_price, market_median_unit_price, market_max_unit_price,
                        status_flag, recommended_price, expected_margin_pct, reason_text
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                    """,
                    (
                        pid, rec["market_min_unit_price"], rec["market_median_unit_price"],
                        rec["market_max_unit_price"], rec["status_flag"],
                        rec["recommended_price"], rec["expected_margin_pct"], rec["reason_text"]
                    ),
                )

        conn.commit()
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cur.close()
        conn.close()


@app.post("/api/load-demo")
def load_greenleaf_demo():
    base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data"))
    try:
        cat_df = pd.read_csv(os.path.join(base_dir, "catalogue.csv"))
        sales_df = pd.read_csv(os.path.join(base_dir, "sales_history.csv"))
        comp_df = pd.read_csv(os.path.join(base_dir, "competitor_prices.csv"))
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Sample CSV files not found in data/.")

    ingest_and_analyze(cat_df, sales_df, comp_df)
    return {"message": "GreenLeaf Organics demo data loaded and analyzed successfully!", "total_products": len(cat_df)}


@app.post("/api/upload-csv")
async def upload_custom_csv(
    catalogue: UploadFile = File(...),
    sales: UploadFile = File(...),
    competitors: UploadFile = File(...)
):
    cat_df = await read_tabular_file(catalogue)
    sales_df = await read_tabular_file(sales)
    comp_df = await read_tabular_file(competitors)
    ingest_and_analyze(cat_df, sales_df, comp_df)
    return {"message": "Custom Excel/CSV files uploaded and analyzed!", "total_products": len(cat_df)}


@app.get("/api/dashboard")
def get_dashboard_data():
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute(
        """
        SELECT p.*, r.rec_id, r.market_min_unit_price, r.market_median_unit_price, r.market_max_unit_price,
               r.status_flag, r.recommended_price, r.expected_margin_pct, r.reason_text, r.owner_action
        FROM products p
        LEFT JOIN recommendations r ON p.product_id = r.product_id
        ORDER BY 
            CASE r.status_flag 
                WHEN 'OVERPRICED' THEN 1 
                WHEN 'UNDERPRICED' THEN 2 
                ELSE 3 
            END, p.product_id;
        """
    )
    items = cur.fetchall()

    for item in items:
        pid = item["product_id"]
        cur.execute("SELECT month_label, units_sold, revenue FROM sales_history WHERE product_id = %s ORDER BY month_label;", (pid,))
        item["sales_history"] = cur.fetchall()

        cur.execute("SELECT competitor_name, competitor_product_name, pack_size_value, pack_size_unit, listed_price, source_url, fetched_at FROM competitor_prices WHERE matched_product_id = %s;", (pid,))
        item["competitors"] = cur.fetchall()

    cur.close()
    conn.close()

    total = len(items)
    overpriced = sum(1 for i in items if i["status_flag"] == "OVERPRICED")
    underpriced = sum(1 for i in items if i["status_flag"] == "UNDERPRICED")
    compliant = sum(
        1 for i in items
        if i["recommended_price"] is not None
        and float(i["recommended_price"]) >= float(i["cost_price"]) * (1 + float(i["min_margin_pct"]) / 100.0) - 0.01
    )

    return {
        "kpis": {
            "total_products": total,
            "overpriced_count": overpriced,
            "underpriced_count": underpriced,
            "guardrail_compliance_pct": round((compliant / total * 100), 1) if total > 0 else 100.0,
        },
        "products": items,
    }


@app.post("/api/recommendations/{product_id}/action")
def update_recommendation_action(product_id: str, payload: ActionRequest):
    if payload.action not in ["ACCEPTED", "REJECTED", "PENDING"]:
        raise HTTPException(status_code=400, detail="Invalid action")

    conn = get_db_connection()
    cur = conn.cursor()

    if payload.custom_price is not None and payload.action == "ACCEPTED":
        cur.execute("SELECT cost_price, min_margin_pct FROM products WHERE product_id = %s;", (product_id,))
        prod = cur.fetchone()
        if not prod:
            cur.close()
            conn.close()
            raise HTTPException(status_code=404, detail="Product not found")

        cost_price = float(prod["cost_price"])
        min_margin = float(prod["min_margin_pct"])
        guardrail_floor = round(cost_price * (1 + min_margin / 100.0), 2)

        if payload.custom_price < guardrail_floor:
            cur.close()
            conn.close()
            raise HTTPException(
                status_code=400,
                detail=f"Custom price ₹{payload.custom_price} violates minimum margin guardrail (₹{guardrail_floor}).",
            )

        new_margin = round(((payload.custom_price - cost_price) / payload.custom_price) * 100, 1)
        cur.execute(
            """
            UPDATE recommendations
            SET owner_action = %s, recommended_price = %s, expected_margin_pct = %s
            WHERE product_id = %s RETURNING *;
            """,
            (payload.action, payload.custom_price, new_margin, product_id),
        )
    else:
        cur.execute(
            "UPDATE recommendations SET owner_action = %s WHERE product_id = %s RETURNING *;",
            (payload.action, product_id),
        )

    updated = cur.fetchone()
    conn.commit()
    cur.close()
    conn.close()

    if not updated:
        raise HTTPException(status_code=404, detail="Product recommendation not found")
    return {"message": f"Recommendation marked as {payload.action}", "recommendation": updated}