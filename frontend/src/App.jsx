import { useEffect, useState } from "react";
import {
  TrendingDown,
  TrendingUp,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  RefreshCw,
  Sliders,
  Check,
  X,
  ExternalLink,
  Upload,
} from "lucide-react";
import WhatIfModal from "./components/WhatIfModel";
import CsvUploadModal from "./components/CsvUploadModal";

const API_BASE = "http://127.0.0.1:8000/api";

export default function App() {
  const [data, setData] = useState({ kpis: null, products: [] });
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("ALL");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showUpload, setShowUpload] = useState(false);

  const fetchDashboard = async () => {
    try {
      const res = await fetch(`${API_BASE}/dashboard`);
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error("Failed to fetch dashboard:", err);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleLoadDemo = async () => {
    setLoading(true);
    try {
      await fetch(`${API_BASE}/load-demo`, { method: "POST" });
      await fetchDashboard();
    } catch (err) {
      alert("Error loading demo data. Make sure FastAPI backend is running on port 8000.");
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (productId, action, customPrice = null) => {
    try {
      await fetch(`${API_BASE}/recommendations/${productId}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, custom_price: customPrice }),
      });
      await fetchDashboard();
    } catch (err) {
      console.error("Action failed:", err);
    }
  };

  const filteredProducts = data.products.filter((p) => {
    if (filter === "ALL") return true;
    return p.status_flag === filter;
  });

  // Compute simulated monthly gross profit lift if all flagged recommendations are accepted
  const projectedMonthlyLift = data.products.reduce((acc, p) => {
    if (!p.recommended_price || p.status_flag === "OPTIMAL") return acc;
    const latestUnits = p.sales_history?.length
      ? Number(p.sales_history[p.sales_history.length - 1].units_sold)
      : 40;
    const curProfit = (Number(p.current_price) - Number(p.cost_price)) * latestUnits;
    const newProfit = (Number(p.recommended_price) - Number(p.cost_price)) * latestUnits;
    return acc + (newProfit - curProfit);
  }, 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white font-bold shadow-xs">
              ₹
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900">
                Price Pulse <span className="text-xs font-medium text-indigo-600">AI Pricing Advisor</span>
              </h1>
              <p className="text-xs text-slate-500">Store: GreenLeaf Organics ({data.products.length} SKUs)</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowUpload(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Upload className="h-4 w-4 text-slate-600" />
              Upload Excel / CSV
            </button>

            <button
              onClick={handleLoadDemo}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              {loading ? "Analyzing Products..." : "Load GreenLeaf Demo Data"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* KPI Cards */}
        {data.kpis && data.kpis.total_products > 0 ? (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Overpriced SKUs</span>
                  <TrendingDown className="h-5 w-5 text-rose-500" />
                </div>
                <p className="mt-2 text-3xl font-extrabold text-rose-600">{data.kpis.overpriced_count}</p>
                <p className="mt-1 text-xs text-slate-500">Above market median • Falling sales</p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Underpriced SKUs</span>
                  <TrendingUp className="h-5 w-5 text-amber-500" />
                </div>
                <p className="mt-2 text-3xl font-extrabold text-amber-600">{data.kpis.underpriced_count}</p>
                <p className="mt-1 text-xs text-slate-500">Below market median • Margin left behind</p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Guardrail Compliance</span>
                  <ShieldCheck className="h-5 w-5 text-emerald-600" />
                </div>
                <p className="mt-2 text-3xl font-extrabold text-emerald-600">{data.kpis.guardrail_compliance_pct}%</p>
                <p className="mt-1 text-xs text-slate-500">Zero recommendations below min margin</p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Est. Monthly Profit Lift</span>
                  <Sparkles className="h-5 w-5 text-indigo-600" />
                </div>
                <p className="mt-2 text-3xl font-extrabold text-indigo-600">
                  +₹{Math.max(0, Math.round(projectedMonthlyLift)).toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-xs text-slate-500">Simulated lift at current volume</p>
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "ALL", label: `All Products (${data.products.length})` },
                  { id: "OVERPRICED", label: `Overpriced (${data.kpis.overpriced_count})` },
                  { id: "UNDERPRICED", label: `Underpriced (${data.kpis.underpriced_count})` },
                  { id: "OPTIMAL", label: "Optimal / Hold" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setFilter(tab.id)}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      filter === tab.id
                        ? "bg-slate-900 text-white"
                        : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-500">
                Unit-normalized comparison across varying pack sizes (g / ml)
              </p>
            </div>

            {/* Product Recommendation Cards */}
            <div className="mt-4 space-y-4">
              {filteredProducts.map((p) => {
                const isOver = p.status_flag === "OVERPRICED";
                const isUnder = p.status_flag === "UNDERPRICED";
                const mktMedianPackEq = p.market_median_unit_price
                  ? (Number(p.market_median_unit_price) * Number(p.pack_size_value)).toFixed(0)
                  : "-";

                return (
                  <div
                    key={p.product_id}
                    className={`rounded-2xl border bg-white p-5 shadow-2xs transition ${
                      isOver
                        ? "border-l-4 border-l-rose-500 border-slate-200"
                        : isUnder
                        ? "border-l-4 border-l-amber-500 border-slate-200"
                        : "border-slate-200"
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                      {/* Left: Product Info + AI Explanation */}
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-mono font-semibold text-slate-600">
                            {p.product_id}
                          </span>
                          <h3 className="text-base font-bold text-slate-900">{p.name}</h3>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              isOver
                                ? "bg-rose-50 text-rose-700"
                                : isUnder
                                ? "bg-amber-50 text-amber-700"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {p.status_flag}
                          </span>
                          {p.owner_action !== "PENDING" && (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                p.owner_action === "ACCEPTED"
                                  ? "bg-indigo-50 text-indigo-700"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> {p.owner_action}
                            </span>
                          )}
                        </div>

                        {/* AI Plain-Language Reasoning */}
                        <p className="mt-2.5 rounded-xl bg-slate-50 p-3 text-sm leading-relaxed text-slate-700 border border-slate-100">
                          {p.reason_text}
                        </p>

                        {/* Competitor Evidence & Source/Date Attribution */}
                        {p.competitors?.length > 0 && (
                          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-semibold text-slate-600">Matched Market Data:</span>
                            {p.competitors.map((c, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-0.5"
                              >
                                {c.competitor_name} ({c.pack_size_value}{c.pack_size_unit}: ₹{c.listed_price}) •{" "}
                                <span className="text-slate-400">{c.fetched_at}</span>
                                <ExternalLink className="h-3 w-3 text-slate-400" />
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Right: Price Comparison & Action Buttons */}
                      <div className="flex shrink-0 flex-col justify-between gap-3 rounded-xl bg-slate-50 p-4 border border-slate-200/80 lg:w-80">
                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div>
                            <p className="text-[11px] text-slate-500">Current</p>
                            <p className="text-base font-bold text-slate-800">₹{p.current_price}</p>
                          </div>
                          <div>
                            <p className="text-[11px] text-slate-500">Mkt Median</p>
                            <p className="text-base font-bold text-slate-600">₹{mktMedianPackEq}</p>
                          </div>
                          <div>
                            <p className="text-[11px] font-semibold text-indigo-600">Suggested</p>
                            <p className="text-lg font-extrabold text-indigo-600">₹{p.recommended_price}</p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-xs text-slate-600">
                          <span>Cost: ₹{p.cost_price}</span>
                          <span>
                            New Margin: <strong className="text-emerald-700">{p.expected_margin_pct}%</strong> (Min {p.min_margin_pct}%)
                          </span>
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                          <button
                            onClick={() => setSelectedProduct(p)}
                            className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <Sliders className="h-3.5 w-3.5" /> What-If
                          </button>
                          <button
                            onClick={() => handleAction(p.product_id, "ACCEPTED")}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" /> Accept
                          </button>
                          <button
                            onClick={() => handleAction(p.product_id, "REJECTED")}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="mt-16 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <h2 className="text-lg font-bold text-slate-900">No Store Data Loaded Yet</h2>
            <p className="mt-1 text-sm text-slate-500">
              Click <strong>"Load GreenLeaf Demo Data"</strong> or <strong>"Upload Excel / CSV"</strong> in the top right to analyze your products.
            </p>
          </div>
        )}
      </main>

      {/* What-If Simulator Modal */}
      <WhatIfModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onApplyPrice={handleAction}
      />

      {/* Custom Excel / CSV Upload Modal */}
      <CsvUploadModal
        isOpen={showUpload}
        onClose={() => setShowUpload(false)}
        onSuccess={fetchDashboard}
      />
    </div>
  );
}