import os
from google import genai
from dotenv import load_dotenv

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=api_key) if api_key and api_key != "dummy" else None

def generate_ai_reason(product_name: str, status_flag: str, own_price: float, recommended_price: float,
                       market_median: float, current_margin: float, expected_margin: float,
                       sales_trend_pct: float, fallback_reason: str) -> str:
    """Uses gemini-3-flash-preview to write crisp shop-owner advice, with safe rule-based fallback."""
    if not client or status_flag == "OPTIMAL":
        return fallback_reason

    prompt = f"""
    You are a sharp pricing advisor for an Indian small retail store owner.
    Write a 2-sentence plain-language pricing recommendation (no jargon, crisp numbers).
    Product: {product_name}
    Status: {status_flag}
    Current Price: ₹{own_price} | Market Median Equivalent: ₹{market_median}
    Recommended Price: ₹{recommended_price}
    Margin Change: {current_margin}% -> {expected_margin}%
    3-Month Sales Trend: {sales_trend_pct}%
    Explain clearly why this price change makes sense and how it helps profit or sales.
    """
    try:
        response = client.models.generate_content(
            model="gemini-3-flash-preview",
            contents=prompt,
        )
        return response.text.strip()
    except Exception:
        # Agar offline ho ya API quota issue aaye, toh instant fallback reason return karega
        return fallback_reason