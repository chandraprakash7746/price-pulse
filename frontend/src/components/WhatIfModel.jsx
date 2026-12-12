import { useState } from "react";
import { X, ShieldAlert, TrendingUp, Sliders } from "lucide-react";

export default function WhatIfModal({ product, onClose, onApplyPrice }) {
  if (!product) return null;

  const currentPrice = Number(product.current_price);
  const costPrice = Number(product.cost_price);
  const minMarginPct = Number(product.min_margin_pct);
  const guardrailFloor = Number((costPrice * (1 + minMarginPct / 100)).toFixed(2));
  const recommendedPrice = Number(product.recommended_price || currentPrice);

  const salesList = product.sales_history || [];
  const baseUnits = salesList.length > 0 ? Number(salesList[salesList.length - 1].units_sold) : 50;

  const [simPrice, setSimPrice] = useState(recommendedPrice);

  // Price elasticity simulation (Assumed category elasticity = -1.2)
  const elasticity = -1.2;
  const priceChangePct = ((simPrice - currentPrice) / currentPrice) * 100;
  const volumeChangePct = priceChangePct * elasticity;
  const projectedUnits = Math.max(1, Math.round(baseUnits * (1 + volumeChangePct / 100)));

  const currentProfit = (currentPrice - costPrice) * baseUnits;
  const projectedProfit = (simPrice - costPrice) * projectedUnits;
  const projectedMarginPct = (((simPrice - costPrice) / simPrice) * 100).toFixed(1);

  const violatesGuardrail = simPrice < guardrailFloor;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              <Sliders className="h-3.5 w-3.5" /> Interactive What-If Simulator
            </span>
            <h3 className="mt-1.5 text-lg font-bold text-slate-900">{product.name}</h3>
            <p className="text-xs text-slate-500">
              Cost: ₹{costPrice} • Guardrail Floor ({minMarginPct}% min margin):{" "}
              <span className="font-semibold text-slate-700">₹{guardrailFloor}</span>
            </p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Slider Section */}
        <div className="my-5 rounded-xl bg-slate-50 p-4 border border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-700">Simulated Selling Price</span>
            <div className="text-right">
              <span className="text-2xl font-extrabold text-indigo-600">₹{simPrice}</span>
              <span className={`ml-2 text-xs font-semibold ${priceChangePct >= 0 ? "text-emerald-600" : "text-amber-600"}`}>
                ({priceChangePct >= 0 ? "+" : ""}{priceChangePct.toFixed(1)}%)
              </span>
            </div>
          </div>

          <input
            type="range"
            min={Math.max(10, Math.round(costPrice * 0.9))}
            max={Math.round(currentPrice * 1.35)}
            step="1"
            value={simPrice}
            onChange={(e) => setSimPrice(Number(e.target.value))}
            className="w-full accent-indigo-600 cursor-pointer"
          />

          <div className="mt-2 flex justify-between text-xs text-slate-500">
            <span>Current: ₹{currentPrice}</span>
            <button
              onClick={() => setSimPrice(recommendedPrice)}
              className="font-semibold text-indigo-600 hover:underline cursor-pointer"
            >
              Reset to AI Suggested (₹{recommendedPrice})
            </button>
          </div>

          {violatesGuardrail && (
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-red-50 p-2.5 text-xs font-medium text-red-700 border border-red-200">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              Guardrail Warning: ₹{simPrice} drops below your {minMarginPct}% minimum margin floor (₹{guardrailFloor}).
            </div>
          )}
        </div>

        {/* Impact Comparison Grid */}
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl border border-slate-200 p-3">
            <p className="text-xs text-slate-500">Est. Monthly Units</p>
            <p className="mt-1 text-lg font-bold text-slate-900">{projectedUnits}</p>
            <p className="text-[11px] text-slate-400">vs {baseUnits} now</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <p className="text-xs text-slate-500">Est. Gross Margin</p>
            <p className={`mt-1 text-lg font-bold ${violatesGuardrail ? "text-red-600" : "text-emerald-600"}`}>
              {projectedMarginPct}%
            </p>
            <p className="text-[11px] text-slate-400">Min required: {minMarginPct}%</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <p className="text-xs text-slate-500">Monthly Profit Impact</p>
            <p className={`mt-1 text-lg font-bold ${projectedProfit >= currentProfit ? "text-emerald-600" : "text-amber-600"}`}>
              {projectedProfit >= currentProfit ? "+" : "-"}₹{Math.abs(Math.round(projectedProfit - currentProfit))}
            </p>
            <p className="text-[11px] text-slate-400">₹{Math.round(projectedProfit)} total/mo</p>
          </div>
        </div>

        <p className="mt-3 text-[11px] text-slate-400 flex items-center gap-1">
          <TrendingUp className="h-3.5 w-3.5" />
          Simulated projection assuming category price elasticity of -1.2 (labeled estimate, not guaranteed actuals).
        </p>

        {/* Footer Actions */}
        <div className="mt-5 flex justify-end gap-2.5 border-t border-slate-100 pt-4">
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            disabled={violatesGuardrail}
            onClick={() => {
              onApplyPrice(product.product_id, "ACCEPTED", simPrice);
              onClose();
            }}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 cursor-pointer"
          >
            {simPrice === recommendedPrice
              ? `Accept AI Price (₹${simPrice})`
              : `Apply Simulated Price (₹${simPrice})`}
          </button>
        </div>
      </div>
    </div>
  );
}