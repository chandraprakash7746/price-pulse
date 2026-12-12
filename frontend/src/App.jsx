import { useEffect, useState, useMemo } from "react";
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
  Upload,
  Search,
  LayoutDashboard,
  AlertTriangle,
  Package,
  ArrowUpRight,
  ChevronRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  AreaChart,
  Area,
} from "recharts";
import WhatIfModal from "./components/WhatIfModel";
import CsvUploadModal from "./components/CsvUploadModal";

const API_BASE = "http://127.0.0.1:8000/api";

export default function App() {
  const [data, setData] = useState({ kpis: null, products: [] });
  const [loading, setLoading] = useState(false);
  const [activeNav, setActiveNav] = useState("OVERVIEW"); // 'OVERVIEW' | 'PRIORITY' | 'CATALOGUE'
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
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

  const categories = useMemo(() => {
    const set = new Set(data.products.map((p) => p.category).filter(Boolean));
    return ["ALL", ...Array.from(set)];
  }, [data.products]);

  const filteredProducts = useMemo(() => {
    return data.products.filter((p) => {
      if (activeNav === "PRIORITY" && p.status_flag === "OPTIMAL") return false;
      if (statusFilter !== "ALL" && p.status_flag !== statusFilter) return false;
      if (categoryFilter !== "ALL" && p.category !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = p.name?.toLowerCase().includes(q);
        const matchId = p.product_id?.toLowerCase().includes(q);
        if (!matchName && !matchId) return false;
      }
      return true;
    });
  }, [data.products, activeNav, statusFilter, categoryFilter, searchQuery]);

  // Simulated Monthly Profit Lift
  const projectedMonthlyLift = useMemo(() => {
    return data.products.reduce((acc, p) => {
      if (!p.recommended_price || p.status_flag === "OPTIMAL") return acc;
      const latestUnits = p.sales_history?.length
        ? Number(p.sales_history[p.sales_history.length - 1].units_sold)
        : 40;
      const curProfit = (Number(p.current_price) - Number(p.cost_price)) * latestUnits;
      const newProfit = (Number(p.recommended_price) - Number(p.cost_price)) * latestUnits;
      return acc + (newProfit - curProfit);
    }, 0);
  }, [data.products]);

  // Recharts Data: Top Flagged SKUs Price Comparison
  const benchmarkChartData = useMemo(() => {
    return data.products
      .filter((p) => p.status_flag !== "OPTIMAL")
      .slice(0, 8)
      .map((p) => {
        const mktMed = p.market_median_unit_price
          ? Math.round(Number(p.market_median_unit_price) * Number(p.pack_size_value))
          : Number(p.current_price);
        return {
          sku: p.product_id,
          name: p.name,
          Current: Number(p.current_price),
          MarketMedian: mktMed,
          Suggested: Number(p.recommended_price),
        };
      });
  }, [data.products]);

  const acceptedCount = data.products.filter((p) => p.owner_action === "ACCEPTED").length;
  const optimalCount = data.products.filter((p) => p.status_flag === "OPTIMAL").length;

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Left Enterprise Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-slate-900 text-slate-300 lg:flex">
        <div className="flex items-center gap-3 border-b border-slate-800 px-6 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500 text-white font-extrabold text-lg shadow-sm">
            ₹
          </div>
          <div>
            <span className="text-base font-extrabold tracking-tight text-white">Price Pulse</span>
            <span className="block text-[11px] font-medium text-indigo-400">Pricing Intelligence</span>
          </div>
        </div>

        {/* Store Selector Pill */}
        <div className="px-4 pt-5">
          <div className="rounded-xl border border-slate-800 bg-slate-800/60 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active Workspace</p>
            <p className="mt-0.5 text-sm font-bold text-white truncate">Active Store Catalogue</p>
            <p className="text-xs text-slate-400 mt-0.5">{data.products.length} SKUs synced</p>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="mt-6 flex-1 space-y-1 px-3">
          {[
            { id: "OVERVIEW", label: "Executive Overview", icon: LayoutDashboard },
            {
              id: "PRIORITY",
              label: "Action Queue",
              icon: AlertTriangle,
              badge: (data.kpis?.overpriced_count || 0) + (data.kpis?.underpriced_count || 0),
            },
            { id: "CATALOGUE", label: "Full SKU Catalogue", icon: Package, badge: data.products.length },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveNav(item.id);
                  setStatusFilter("ALL");
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-400 hover:bg-slate-800/70 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.badge > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      active ? "bg-indigo-500 text-white" : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Guardrail Status */}
        <div className="border-t border-slate-800 p-4">
          <div className="flex items-center gap-2.5 rounded-xl bg-emerald-950/50 border border-emerald-800/50 p-3">
            <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0" />
            <div>
              <p className="text-xs font-bold text-emerald-300">Margin Guardrails Active</p>
              <p className="text-[11px] text-emerald-400/80">100% floor protection</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Command Header */}
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-3.5">
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              {activeNav === "OVERVIEW"
                ? "Pricing Intelligence Overview"
                : activeNav === "PRIORITY"
                ? "Priority Action Queue"
                : "Full SKU Catalogue"}
            </h1>
            <p className="text-xs text-slate-500">
              Unit-normalized competitor benchmarking & margin-guarded recommendations
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setShowUpload(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-slate-600" />
              Import Excel / CSV
            </button>

            <button
              onClick={handleLoadDemo}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              {loading ? "Analyzing SKUs..." : "Load GreenLeaf Demo"}
            </button>
          </div>
        </header>

        <main className="flex-1 px-6 py-6 max-w-[1440px] w-full mx-auto space-y-6">
          {data.kpis && data.kpis.total_products > 0 ? (
            <>
              {/* Top 4 Enterprise KPI Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">Overpriced SKUs</span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                      <TrendingDown className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-slate-900 tabular-nums">
                      {data.kpis.overpriced_count}
                    </span>
                    <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                      Needs Price Cut
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400">Above market median with falling sales</p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">Underpriced SKUs</span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                      <TrendingUp className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-slate-900 tabular-nums">
                      {data.kpis.underpriced_count}
                    </span>
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                      Margin Upside
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400">Below market median with strong demand</p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">Guardrail Compliance</span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      <ShieldCheck className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-emerald-600 tabular-nums">
                      {data.kpis.guardrail_compliance_pct}%
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      ({acceptedCount} accepted)
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400">Zero suggestions below min margin floor</p>
                </div>

                <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-600 to-indigo-700 p-5 text-white shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-indigo-100">Est. Monthly Profit Lift</span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white">
                      <Sparkles className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-3xl font-extrabold tabular-nums">
                      +₹{Math.max(0, Math.round(projectedMonthlyLift)).toLocaleString("en-IN")}
                    </span>
                    <ArrowUpRight className="h-5 w-5 text-indigo-200" />
                  </div>
                  <p className="mt-1.5 text-xs text-indigo-200">Simulated lift at current volume</p>
                </div>
              </div>

              {/* Recharts Analytics Row (Shown on Overview) */}
              {activeNav === "OVERVIEW" && benchmarkChartData.length > 0 && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                  {/* Grouped Bar Chart: Current vs Market Median vs AI Suggested */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-2">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          Price Benchmark: Current vs. Market Median vs. AI Suggested
                        </h3>
                        <p className="text-xs text-slate-500">
                          Pack-normalized price comparison (₹) for flagged SKUs
                        </p>
                      </div>
                    </div>
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={benchmarkChartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                          <XAxis dataKey="sku" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#0f172a",
                              border: "none",
                              borderRadius: "10px",
                              color: "#fff",
                              fontSize: "12px",
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                          <Bar dataKey="Current" name="Your Price (₹)" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="MarketMedian" name="Market Median (₹)" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="Suggested" name="AI Suggested (₹)" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Portfolio Health Breakdown Card */}
                  <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Catalogue Pricing Health</h3>
                      <p className="text-xs text-slate-500">Distribution across {data.products.length} total SKUs</p>

                      <div className="mt-5 space-y-4">
                        {[
                          {
                            label: "Optimal / Competitive",
                            count: optimalCount,
                            color: "bg-emerald-500",
                            bg: "bg-emerald-50",
                            text: "text-emerald-700",
                          },
                          {
                            label: "Overpriced (Risk of Churn)",
                            count: data.kpis.overpriced_count,
                            color: "bg-rose-500",
                            bg: "bg-rose-50",
                            text: "text-rose-700",
                          },
                          {
                            label: "Underpriced (Margin Leak)",
                            count: data.kpis.underpriced_count,
                            color: "bg-amber-500",
                            bg: "bg-amber-50",
                            text: "text-amber-700",
                          },
                        ].map((row, i) => {
                          const pct = Math.round((row.count / data.products.length) * 100);
                          return (
                            <div key={i}>
                              <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                                <span className="text-slate-700">{row.label}</span>
                                <span className={`rounded-md px-2 py-0.5 ${row.bg} ${row.text} tabular-nums`}>
                                  {row.count} ({pct}%)
                                </span>
                              </div>
                              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                <div className={`h-full rounded-full ${row.color}`} style={{ width: `${pct}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-6 rounded-xl bg-slate-50 p-3.5 border border-slate-200/80">
                      <p className="text-xs font-semibold text-slate-700">10-Minute Weekly Workflow</p>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                        Click any row below to open the <strong>What-If Simulator</strong>, inspect unit-matched competitor sources, and apply margin-safe prices.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Enterprise Data Table Section */}
              <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
                {/* Table Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/60 px-5 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      { id: "ALL", label: `All (${data.products.length})` },
                      { id: "OVERPRICED", label: `Overpriced (${data.kpis.overpriced_count})` },
                      { id: "UNDERPRICED", label: `Underpriced (${data.kpis.underpriced_count})` },
                      { id: "OPTIMAL", label: `Optimal (${optimalCount})` },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setStatusFilter(tab.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                          statusFilter === tab.id
                            ? "bg-slate-900 text-white shadow-2xs"
                            : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:outline-none"
                    >
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat === "ALL" ? "All Categories" : cat}
                        </option>
                      ))}
                    </select>

                    <div className="relative">
                      <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search SKU or product..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-52 rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Responsive Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3 pl-5 pr-3">Product / SKU</th>
                        <th className="px-3 py-3">Status</th>
                        <th className="px-3 py-3">3M Sales Trend</th>
                        <th className="px-3 py-3 text-right">Current</th>
                        <th className="px-3 py-3 text-right">Mkt Median</th>
                        <th className="px-3 py-3 text-right">AI Suggested</th>
                        <th className="px-3 py-3">Margin (Floor)</th>
                        <th className="py-3 pl-3 pr-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredProducts.map((p) => {
                        const isOver = p.status_flag === "OVERPRICED";
                        const isUnder = p.status_flag === "UNDERPRICED";
                        const mktMedianPackEq = p.market_median_unit_price
                          ? Math.round(Number(p.market_median_unit_price) * Number(p.pack_size_value))
                          : "-";
                        const sparkData = (p.sales_history || []).map((s) => ({
                          u: Number(s.units_sold),
                        }));

                        return (
                          <tr
                            key={p.product_id}
                            onClick={() => setSelectedProduct(p)}
                            className="group hover:bg-indigo-50/40 transition cursor-pointer"
                          >
                            {/* Product & AI Reason Preview */}
                            <td className="py-3.5 pl-5 pr-3 max-w-xs">
                              <div className="flex items-center gap-2">
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
                                  {p.product_id}
                                </span>
                                <span className="font-bold text-slate-900 group-hover:text-indigo-600 truncate">
                                  {p.name}
                                </span>
                              </div>
                              <p className="mt-1 text-[11px] text-slate-500 line-clamp-1">
                                {p.reason_text}
                              </p>
                            </td>

                            {/* Status + Owner Action Badge */}
                            <td className="px-3 py-3.5 whitespace-nowrap">
                              <div className="flex flex-col items-start gap-1">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                    isOver
                                      ? "bg-rose-50 text-rose-700 border border-rose-200/70"
                                      : isUnder
                                      ? "bg-amber-50 text-amber-800 border border-amber-200/70"
                                      : "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                                  }`}
                                >
                                  {p.status_flag}
                                </span>
                                {p.owner_action !== "PENDING" && (
                                  <span
                                    className={`inline-flex items-center gap-1 text-[10px] font-bold ${
                                      p.owner_action === "ACCEPTED" ? "text-indigo-600" : "text-slate-400"
                                    }`}
                                  >
                                    <CheckCircle2 className="h-3 w-3" /> {p.owner_action}
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Inline Recharts Sparkline */}
                            <td className="px-3 py-3.5">
                              {sparkData.length > 0 ? (
                                <div className="h-8 w-24">
                                  <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={sparkData}>
                                      <Area
                                        type="monotone"
                                        dataKey="u"
                                        stroke={isOver ? "#e11d48" : isUnder ? "#d97706" : "#10b981"}
                                        strokeWidth={2}
                                        fill={isOver ? "#ffe4e6" : isUnder ? "#fef3c7" : "#d1fae5"}
                                      />
                                    </AreaChart>
                                  </ResponsiveContainer>
                                </div>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>

                            {/* Current Price */}
                            <td className="px-3 py-3.5 text-right font-semibold text-slate-700 tabular-nums">
                              ₹{p.current_price}
                              <span className="block text-[10px] font-normal text-slate-400">
                                {p.pack_size_value}
                                {p.pack_size_unit}
                              </span>
                            </td>

                            {/* Market Median */}
                            <td className="px-3 py-3.5 text-right font-semibold text-slate-600 tabular-nums">
                              ₹{mktMedianPackEq}
                            </td>

                            {/* AI Suggested Price */}
                            <td className="px-3 py-3.5 text-right tabular-nums">
                              <span className="text-sm font-extrabold text-indigo-600">
                                ₹{p.recommended_price}
                              </span>
                            </td>

                            {/* Margin */}
                            <td className="px-3 py-3.5 whitespace-nowrap tabular-nums">
                              <span className="font-bold text-emerald-700">{p.expected_margin_pct}%</span>
                              <span className="block text-[10px] text-slate-400">
                                Min {p.min_margin_pct}%
                              </span>
                            </td>

                            {/* Quick Row Actions */}
                            <td
                              className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  onClick={() => setSelectedProduct(p)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                                  title="Open What-If Simulator"
                                >
                                  <Sliders className="h-3 w-3 text-indigo-600" /> Simulate
                                </button>
                                <button
                                  onClick={() => handleAction(p.product_id, "ACCEPTED")}
                                  className="rounded-lg bg-emerald-600 p-1.5 text-white hover:bg-emerald-700 cursor-pointer"
                                  title="Accept Price"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  onClick={() => handleAction(p.product_id, "REJECTED")}
                                  className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                                  title="Reject"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                                <ChevronRight
                                  onClick={() => setSelectedProduct(p)}
                                  className="h-4 w-4 text-slate-400 group-hover:text-indigo-600 ml-0.5"
                                />
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="mt-16 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <h2 className="text-lg font-bold text-slate-900">No Store Data Loaded Yet</h2>
              <p className="mt-1 text-sm text-slate-500">
                Click <strong>"Load GreenLeaf Demo"</strong> or <strong>"Import Excel / CSV"</strong> in the top bar to launch your pricing workspace.
              </p>
            </div>
          )}
        </main>
      </div>

      {/* Right Slide-Over What-If & AI Inspector Drawer */}
      <WhatIfModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onApplyPrice={handleAction}
      />

      {/* Excel / CSV Import Modal */}
      <CsvUploadModal
        isOpen={showUpload}
        onClose={() => setShowUpload(false)}
        onSuccess={fetchDashboard}
      />
    </div>
  );
}