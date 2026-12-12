-- backend/schema.sql

-- 1. Owner ka product catalogue
CREATE TABLE IF NOT EXISTS products (
    product_id VARCHAR(20) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(50) NOT NULL,
    pack_size_value NUMERIC(10, 2) NOT NULL, -- e.g. 500
    pack_size_unit VARCHAR(10) NOT NULL,     -- e.g. 'g', 'ml', 'pcs'
    cost_price NUMERIC(10, 2) NOT NULL,
    current_price NUMERIC(10, 2) NOT NULL,
    min_margin_pct NUMERIC(5, 2) DEFAULT 15.00, -- Guardrail: minimum margin %
    stock_qty INT NOT NULL DEFAULT 0
);

-- 2. Pichle 3 mahine ki sales history (demand trend dekhne ke liye)
CREATE TABLE IF NOT EXISTS sales_history (
    sale_id SERIAL PRIMARY KEY,
    product_id VARCHAR(20) REFERENCES products(product_id) ON DELETE CASCADE,
    month_label VARCHAR(20) NOT NULL, -- e.g. '2026-09', '2026-10', '2026-11'
    units_sold INT NOT NULL,
    revenue NUMERIC(12, 2) NOT NULL
);

-- 3. Market / Competitor prices (Source aur Date mandatory hai)
CREATE TABLE IF NOT EXISTS competitor_prices (
    comp_id SERIAL PRIMARY KEY,
    matched_product_id VARCHAR(20) REFERENCES products(product_id) ON DELETE CASCADE,
    competitor_name VARCHAR(100) NOT NULL,
    competitor_product_name VARCHAR(150) NOT NULL,
    pack_size_value NUMERIC(10, 2) NOT NULL,
    pack_size_unit VARCHAR(10) NOT NULL,
    listed_price NUMERIC(10, 2) NOT NULL,
    source_url VARCHAR(255) NOT NULL,
    fetched_at DATE NOT NULL DEFAULT CURRENT_DATE
);

-- 4. System ke generated recommendations aur owner ka action
CREATE TABLE IF NOT EXISTS recommendations (
    rec_id SERIAL PRIMARY KEY,
    product_id VARCHAR(20) REFERENCES products(product_id) ON DELETE CASCADE,
    market_min_unit_price NUMERIC(10, 4),
    market_median_unit_price NUMERIC(10, 4),
    market_max_unit_price NUMERIC(10, 4),
    status_flag VARCHAR(20) NOT NULL, -- 'OVERPRICED', 'UNDERPRICED', 'OPTIMAL'
    recommended_price NUMERIC(10, 2) NOT NULL,
    expected_margin_pct NUMERIC(5, 2) NOT NULL,
    reason_text TEXT NOT NULL,
    owner_action VARCHAR(20) DEFAULT 'PENDING', -- 'ACCEPTED', 'REJECTED', 'PENDING'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);