import statistics
from ai_advisor import generate_ai_reason


def normalize_to_base_unit(value: float, unit: str):
    """Converts kg -> g and L -> ml so unit prices are apples-to-apples."""
    u = unit.strip().lower()
    if u == "kg":
        return float(value) * 1000.0, "g"
    if u in ["l", "ltr", "liter"]:
        return float(value) * 1000.0, "ml"
    return float(value), u


def compute_recommendation(product: dict, sales: list, competitors: list):
    # 1. Owner unit price
    own_qty, base_unit = normalize_to_base_unit(
        float(product["pack_size_value"]), product["pack_size_unit"]
    )
    own_price = float(product["current_price"])
    cost_price = float(product["cost_price"])
    min_margin_pct = float(product["min_margin_pct"])
    own_unit_price = own_price / own_qty

    # Guardrail floor price (Minimum allowed selling price)
    guardrail_min_price = round(cost_price * (1 + min_margin_pct / 100.0), 2)

    # 2. Competitor unit prices
    comp_unit_prices = []
    for c in competitors:
        c_qty, c_unit = normalize_to_base_unit(
            float(c["pack_size_value"]), c["pack_size_unit"]
        )
        if c_unit == base_unit and c_qty > 0:
            comp_unit_prices.append(float(c["listed_price"]) / c_qty)

    if not comp_unit_prices:
        return None

    mkt_min_u = min(comp_unit_prices)
    mkt_med_u = statistics.median(comp_unit_prices)
    mkt_max_u = max(comp_unit_prices)

    # 3. Sales trend (Month 1 vs Month 3)
    sales_sorted = sorted(sales, key=lambda x: x["month_label"])
    sales_trend_pct = 0.0
    if len(sales_sorted) >= 2 and sales_sorted[0]["units_sold"] > 0:
        first_m = sales_sorted[0]["units_sold"]
        last_m = sales_sorted[-1]["units_sold"]
        sales_trend_pct = round(((last_m - first_m) / first_m) * 100, 1)

    # 4. Compare owner unit price against market median
    diff_from_median_pct = ((own_unit_price - mkt_med_u) / mkt_med_u) * 100

    status_flag = "OPTIMAL"
    raw_suggested_price = own_price

    if diff_from_median_pct > 10.0:
        status_flag = "OVERPRICED"
        # Suggest pricing slightly above market median (+2%) to stay competitive
        raw_suggested_price = round(mkt_med_u * own_qty * 1.02, 2)
    elif diff_from_median_pct < -10.0:
        status_flag = "UNDERPRICED"
        # Capture lost margin by moving halfway toward market median
        target_unit_price = (own_unit_price + mkt_med_u) / 2.0
        raw_suggested_price = round(target_unit_price * own_qty, 2)

    # 5. Enforce Guardrail (Never drop below cost + min_margin)
    guardrail_triggered = False
    if raw_suggested_price < guardrail_min_price:
        recommended_price = guardrail_min_price
        guardrail_triggered = True
    else:
        recommended_price = raw_suggested_price

    current_margin_pct = round(((own_price - cost_price) / own_price) * 100, 1)
    expected_margin_pct = round(
        ((recommended_price - cost_price) / recommended_price) * 100, 1
    )

    # 6. Rule-based fallback explanation
    if status_flag == "OVERPRICED":
        fallback_reason = (
            f"Your price (₹{own_price}) is {abs(round(diff_from_median_pct))}% above the market median "
            f"(₹{round(mkt_med_u * own_qty, 2)} equivalent) and sales changed by {sales_trend_pct}% over 3 months. "
            f"Lowering to ₹{recommended_price} improves competitiveness while keeping a {expected_margin_pct}% margin."
        )
        if guardrail_triggered:
            fallback_reason += (
                f" (Protected by your {min_margin_pct}% minimum margin guardrail)."
            )
    elif status_flag == "UNDERPRICED":
        fallback_reason = (
            f"Your price (₹{own_price}) is {abs(round(diff_from_median_pct))}% below market median with strong demand "
            f"({sales_trend_pct:+}% sales trend), leaving profit on the table. Raising to ₹{recommended_price} lifts margin "
            f"from {current_margin_pct}% to {expected_margin_pct}% while still beating the market median."
        )
    else:
        fallback_reason = (
            f"Your price (₹{own_price}) is well-aligned within 10% of the market median "
            f"(₹{round(mkt_med_u * own_qty, 2)} equivalent) with a healthy {current_margin_pct}% margin. Hold current price."
        )

    # 7. Enhance reason with Gemini AI (only for OVERPRICED / UNDERPRICED items)
    final_reason = generate_ai_reason(
        product_name=product["name"],
        status_flag=status_flag,
        own_price=own_price,
        recommended_price=recommended_price,
        market_median=round(mkt_med_u * own_qty, 2),
        current_margin=current_margin_pct,
        expected_margin=expected_margin_pct,
        sales_trend_pct=sales_trend_pct,
        fallback_reason=fallback_reason,
    )

    return {
        "product_id": product["product_id"],
        "market_min_unit_price": round(mkt_min_u, 4),
        "market_median_unit_price": round(mkt_med_u, 4),
        "market_max_unit_price": round(mkt_max_u, 4),
        "status_flag": status_flag,
        "recommended_price": recommended_price,
        "expected_margin_pct": expected_margin_pct,
        "current_margin_pct": current_margin_pct,
        "sales_trend_pct": sales_trend_pct,
        "guardrail_min_price": guardrail_min_price,
        "reason_text": final_reason,
    }