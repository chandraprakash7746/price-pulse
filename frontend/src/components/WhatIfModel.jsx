import { useState, useEffect } from "react";
import {
  X,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Sliders,
  Sparkles,
  ExternalLink,
  Check,
  Ban,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export default function WhatIfModal({ product, onClose, onApplyPrice }) {
  if (!product) return null;

  const currentPrice = Number(product.current_price);
  const costPrice = Number(product.cost_price);
  const minMarginPct = Number(product.min_margin_pct);
  const guardrailFloor = Number((costPrice * (1 + minMarginPct / 100)).toFixed(2));
  const recommendedPrice = Number(product.recommended_price || currentPrice);
  const mktMedianPackEq = product.market_median_unit_price
    ? Number((Number(product.market_median_unit_price) * Number(product.pack_size_value)).toFixed(2))
    : currentPrice;

  const salesList = product.sales_history || [];
  const baseUnits = salesList.length > 0 ? Number(salesList[salesList.length - 1].units_sold) : 50;

  const [simPrice, setSimPrice] = useState(recommendedPrice);

  useEffect(() => {
    setSimPrice(Number(product.recommended_price || product.current_price));
  }, [product]);

  // Price elasticity simulation (Assumed category elasticity = -1.2)
  const elasticity = -1.2;
  const priceChangePct = ((simPrice - currentPrice) / currentPrice) * 100;
  const volumeChangePct = priceChangePct * elasticity;
  const projectedUnits = Math.max(1, Math.round(baseUnits * (1 + volumeChangePct / 100)));

  const currentProfit = (currentPrice - costPrice) * baseUnits;
  const projectedProfit = (simPrice - costPrice) * projectedUnits;
  const projectedMarginPct = (((simPrice - costPrice) / simPrice) * 100).toFixed(1);

  const violatesGuardrail = simPrice < guardrailFloor;
  const isOver = product.status_flag === "OVERPRICED";
  const isUnder = product.status_flag === "UNDERPRICED";

  const chartData = salesList.map((s) => ({
    month: s.month_label,
    units: Number(s.units_sold),
    revenue: Number(s.revenue),
  }));

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[2px] transition-opacity">
      <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl border-l border-slate-200">
        {/* Drawer Header */}
        <div className="flex items-start justify-between border-b border-slate-200 bg-slate-50/70 px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-slate-200/80 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                {product.product_id}
              </span>
              <span className="text-xs font-medium text-slate-500">
                {product.category} • {product.pack_size_value}
                {product.pack_size_unit}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${
                  isOver
                    ? "bg-rose-100 text-rose-700"
                    : isUnder
                    ? "bg-amber-100 text-amber-800"
                    : "bg-emerald-100 text-emerald-700"
                }`}
              >
                {product.status_flag}
              </span>
            </div>
            <h2 className="mt-1.5 text-xl font-bold text-slate-900">{product.name}</h2>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* AI Advisor Insight Card */}
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700">
              <Sparkles className="h-4 w-4" /> AI Pricing Diagnosis
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
              {product.reason_text}
            </p>
          </div>

          {/* 3-Month Sales Velocity Recharts Graph */}
          {chartData.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    3-Month Sales Velocity (Units Sold)
                  </h4>
                  <p className="text-xs text-slate-400">Historical demand trend before price adjustment</p>
                </div>
                <span className="text-xs font-semibold text-slate-700 tabular-nums">
                  Latest: {baseUnits} units/mo
                </span>
              </div>
              <div className="h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={isOver ? "#e11d48" : "#4f46e5"} stopOpacity={0.25} />
                        <stop offset="95%" stopColor={isOver ? "#e11d48" : "#4f46e5"} stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        border: "none",
                        borderRadius: "8px",
                        color: "#fff",
                        fontSize: "12px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="units"
                      stroke={isOver ? "#e11d48" : "#4f46e5"}
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#salesGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Interactive What-If Price Simulator */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                <Sliders className="h-4 w-4 text-indigo-600" /> Interactive Price Simulator
              </span>
              <span className="text-xs text-slate-500">
                Cost: <strong>₹{costPrice}</strong> • Guardrail Floor: <strong>₹{guardrailFloor}</strong> ({minMarginPct}%)
              </span>
            </div>

            <div className="mt-4 flex items-baseline justify-between">
              <div>
                <p className="text-xs text-slate-500">Simulated Selling Price</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-indigo-600 tabular-nums">₹{simPrice}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-xs font-bold tabular-nums ${
                      priceChangePct >= 0 ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {priceChangePct >= 0 ? "+" : ""}
                    {priceChangePct.toFixed(1)}% vs current
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSimPrice(recommendedPrice)}
                className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 cursor-pointer"
              >
                Reset to AI (₹{recommendedPrice})
              </button>
            </div>

            <input
              type="range"
              min={Math.max(10, Math.round(costPrice * 0.9))}
              max={Math.round(Math.max(currentPrice, mktMedianPackEq) * 1.3)}
              step="1"
              value={simPrice}
              onChange={(e) => setSimPrice(Number(e.target.value))}
              className="mt-4 w-full accent-indigo-600 cursor-pointer"
            />

            <div className="mt-1.5 flex justify-between text-[11px] text-slate-400 tabular-nums">
              <span>Min Slider: ₹{Math.max(10, Math.round(costPrice * 0.9))}</span>
              <span>Mkt Median: ₹{mktMedianPackEq}</span>
              <span>Current: ₹{currentPrice}</span>
            </div>

            {violatesGuardrail ? (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600" />
                Guardrail Blocked: ₹{simPrice} violates your {minMarginPct}% minimum margin floor (₹{guardrailFloor}).
              </div>
            ) : (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 text-xs font-medium text-emerald-800">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                Margin Guardrail Safe: {projectedMarginPct}% gross margin (above {minMarginPct}% floor).
              </div>
            )}

            {/* Simulated KPI Output */}
            <div className="mt-4 grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <p className="text-[11px] font-medium text-slate-500">Est. Monthly Volume</p>
                <p className="mt-1 text-lg font-extrabold text-slate-900 tabular-nums">{projectedUnits} units</p>
                <p className="text-[11px] text-slate-400">Currently {baseUnits} units</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <p className="text-[11px] font-medium text-slate-500">Projected Margin</p>
                <p
                  className={`mt-1 text-lg font-extrabold tabular-nums ${
                    violatesGuardrail ? "text-rose-600" : "text-emerald-600"
                  }`}
                >
                  {projectedMarginPct}%
                </p>
                <p className="text-[11px] text-slate-400">Floor: {minMarginPct}%</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <p className="text-[11px] font-medium text-slate-500">Est. Profit Delta</p>
                <p
                  className={`mt-1 text-lg font-extrabold tabular-nums ${
                    projectedProfit >= currentProfit ? "text-indigo-600" : "text-amber-600"
                  }`}
                >
                  {projectedProfit >= currentProfit ? "+" : "-"}₹
                  {Math.abs(Math.round(projectedProfit - currentProfit)).toLocaleString("en-IN")}
                </p>
                <p className="text-[11px] text-slate-400">Simulated monthly</p>
              </div>
            </div>

            <p className="mt-2.5 flex items-center gap-1 text-[11px] text-slate-400">
              <TrendingUp className="h-3.5 w-3.5" />
              Simulated estimate using -1.2 category elasticity (not guaranteed actuals).
            </p>
          </div>

          {/* Unit-Normalized Competitor Evidence Table */}
          {product.competitors?.length > 0 && (
            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                Unit-Matched Competitor Evidence ({product.competitors.length} Listings)
              </h4>
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-3.5 py-2.5 font-semibold">Competitor</th>
                      <th className="px-3.5 py-2.5 font-semibold">Pack Size</th>
                      <th className="px-3.5 py-2.5 font-semibold">Listed Price</th>
                      <th className="px-3.5 py-2.5 font-semibold">Fetched Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {product.competitors.map((c, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="px-3.5 py-2.5 font-medium text-slate-800 flex items-center gap-1.5">
                          {c.competitor_name}
                          <ExternalLink className="h-3 w-3 text-slate-400" />
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-600">
                          {c.pack_size_value}
                          {c.pack_size_unit}
                        </td>
                        <td className="px-3.5 py-2.5 font-semibold text-slate-900 tabular-nums">
                          ₹{c.listed_price}
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-400">{c.fetched_at}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Drawer Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            onClick={() => {
              onApplyPrice(product.product_id, "REJECTED");
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 cursor-pointer"
          >
            <Ban className="h-3.5 w-3.5" /> Reject Suggestion
          </button>

          <div className="flex items-center gap-2.5">
            <button
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Close
            </button>
            <button
              disabled={violatesGuardrail}
              onClick={() => {
                onApplyPrice(product.product_id, "ACCEPTED", simPrice);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 cursor-pointer"
            >
              <Check className="h-4 w-4" />
              {simPrice === recommendedPrice
                ? `Accept AI Price (₹${simPrice})`
                : `Apply Simulated Price (₹${simPrice})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}