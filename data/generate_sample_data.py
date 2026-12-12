# data/generate_sample_data.py
import pandas as pd
import random

random.seed(42)

# Core demo items + realistic organic store items (Total 40)
base_items = [
    # Flagship Overpriced Items (High price, falling sales)
    ("GL-001", "Wildflower Raw Honey 500g", "Sweeteners", 500, "g", 190, 340, 18, 45, [60, 44, 28]),
    ("GL-002", "Himalayan Pink Salt 1kg", "Spices & Salt", 1000, "g", 45, 110, 20, 120, [95, 78, 52]),
    ("GL-003", "Organic Almonds California 500g", "Dry Fruits", 500, "g", 360, 560, 15, 30, [40, 31, 19]),
    ("GL-004", "A2 Gir Cow Desi Ghee 500ml", "Oils & Ghee", 500, "ml", 520, 820, 15, 22, [35, 26, 15]),
    
    # Flagship Underpriced Items (Low price, strong rising sales, thin margin)
    ("GL-005", "Cold Pressed Coconut Oil 1L", "Oils & Ghee", 1000, "ml", 240, 275, 15, 65, [55, 72, 98]),
    ("GL-006", "Organic Quinoa White 500g", "Grains", 500, "g", 130, 152, 15, 80, [48, 66, 89]),
    ("GL-007", "Chia Seeds Raw 250g", "Seeds", 250, "g", 85, 98, 15, 110, [70, 92, 130]),
    ("GL-008", "Organic Jaggery Powder 1kg", "Sweeteners", 1000, "g", 72, 84, 15, 95, [80, 105, 140]),
]

# Remaining 32 balanced / mixed organic items to reach 40 products
extra_templates = [
    ("Turmeric Powder Lakadong", "Spices & Salt", 250, "g", 95, 135),
    ("Flax Seeds Roasted", "Seeds", 250, "g", 60, 88),
    ("Brown Basmati Rice", "Grains", 1000, "g", 110, 155),
    ("Green Tea Loose Leaf", "Beverages", 100, "g", 120, 175),
    ("Apple Cider Vinegar", "Beverages", 500, "ml", 140, 210),
    ("Peanut Butter Unsweetened", "Spreads", 350, "g", 115, 165),
    ("Rolled Oats Gluten Free", "Grains", 500, "g", 85, 125),
    ("Cashew Nuts Whole W320", "Dry Fruits", 250, "g", 210, 290),
]

catalogue_rows = []
sales_rows = []
comp_rows = []

months = ["2026-09", "2026-10", "2026-11"]
competitors = [
    ("NatureBasket Online", "https://open-market-feed.example.org/naturebasket"),
    ("OrganicIndia Direct", "https://open-market-feed.example.org/organicindia"),
    ("FarmFresh D2C", "https://open-market-feed.example.org/farmfresh"),
]

# Build full 40 items list
all_items = list(base_items)
idx = 9
for i in range(32):
    name, cat, sz, unit, cost, price = extra_templates[i % len(extra_templates)]
    variant = f"{name} Pack #{i//8 + 1} ({sz}{unit})"
    pid = f"GL-{idx:03d}"
    s1 = random.randint(30, 80)
    sales_trend = [s1, int(s1 * random.uniform(0.92, 1.08)), int(s1 * random.uniform(0.90, 1.10))]
    all_items.append((pid, variant, cat, sz, unit, cost, price, 15, random.randint(20, 150), sales_trend))
    idx += 1

for pid, name, cat, sz, unit, cost, price, min_m, stock, s_trend in all_items:
    catalogue_rows.append({
        "product_id": pid, "name": name, "category": cat,
        "pack_size_value": sz, "pack_size_unit": unit,
        "cost_price": cost, "current_price": price,
        "min_margin_pct": min_m, "stock_qty": stock
    })
    
    for m_idx, m in enumerate(months):
        sales_rows.append({
            "product_id": pid, "month_label": m,
            "units_sold": s_trend[m_idx], "revenue": s_trend[m_idx] * price
        })
        
    # Generate 3 competitor listings with varying pack sizes (0.5x, 1x, 2x)
    unit_price = price / sz
    for c_idx, (c_name, url) in enumerate(competitors):
        size_mult = [0.5, 1.0, 2.0][c_idx]
        c_size = sz * size_mult
        if pid in ["GL-001", "GL-002", "GL-003", "GL-004"]:
            # Competitors are cheaper than GreenLeaf
            c_unit_price = unit_price * random.uniform(0.75, 0.86)
        elif pid in ["GL-005", "GL-006", "GL-007", "GL-008"]:
            # Competitors are more expensive than GreenLeaf
            c_unit_price = unit_price * random.uniform(1.18, 1.32)
        else:
            c_unit_price = unit_price * random.uniform(0.94, 1.06)
            
        comp_rows.append({
            "matched_product_id": pid,
            "competitor_name": c_name,
            "competitor_product_name": f"{name.split(' (')[0]} - {int(c_size)}{unit}",
            "pack_size_value": c_size,
            "pack_size_unit": unit,
            "listed_price": round(c_unit_price * c_size, 2),
            "source_url": url,
            "fetched_at": "2026-12-11"
        })

pd.DataFrame(catalogue_rows).to_csv("data/catalogue.csv", index=False)
pd.DataFrame(sales_rows).to_csv("data/sales_history.csv", index=False)
pd.DataFrame(comp_rows).to_csv("data/competitor_prices.csv", index=False)
print("Generated 40 products, 120 sales rows, and 120 competitor listings in data/!")