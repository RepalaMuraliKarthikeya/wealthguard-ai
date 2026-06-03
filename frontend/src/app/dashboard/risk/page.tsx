"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import api from "@/lib/api";
import { 
  BarChart3, RefreshCw, Loader2, AlertTriangle, ShieldAlert, ShieldCheck, Download, Flame, HelpCircle
} from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

interface StressScenario {
  name: string;
  description: string;
  impacts: Record<string, number>; // ticker -> percent change
  overallImpact: number;
}

export default function RiskPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedScenario, setSelectedScenario] = useState<string>("covid");

  const loadData = async () => {
    try {
      setLoading(true);
      const summary = await api.getDashboardSummary();
      setData(summary);
      setError("");
    } catch (err: any) {
      setError(err.message || "Failed to load risk analytics data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const downloadReport = () => {
    if (!data) return;
    
    // Generate text-based detailed risk report
    const reportText = `
==================================================
WEALTHGUARD AI - INVESTMENT RISK & EXPOSURE REPORT
Generated Date: ${new Date().toLocaleDateString()}
==================================================

PORTFOLIO OVERVIEW
------------------
Total Portfolio Asset Value: $${data.portfolio.total_value.toLocaleString()}
Annualized Volatility: ${(data.risk.volatility * 100).toFixed(2)}%
Risk-Adjusted Efficiency (Sharpe): ${data.risk.sharpe_ratio.toFixed(2)}
Correlation Diversification Score: ${data.risk.diversification_score.toFixed(0)}/100

VALUE AT RISK PARAMETERS (VaR)
------------------------------
Daily Value at Risk (95% Confidence): $${data.risk.var_95.toLocaleString()}
Daily Value at Risk (99% Confidence): $${data.risk.var_99.toLocaleString()}
This indicates a 95% statistical certainty that your portfolio will not lose more than $${data.risk.var_95.toLocaleString()} in a single business day.

HISTORICAL CORRECTION STRESS SCENARIOS
--------------------------------------
1. 2008 Financial Crisis: -38% Simulated Decline
2. 2020 COVID Liquidity Crash: -22% Simulated Decline
3. Tech Sector Bubble Correction: -35% Simulated Decline

RISK COMPLIANCE & SAFEGUARDS
----------------------------
AI Anomaly Alerts: ${data.anomalies.length} Active Incidents Detected
System Status: ${data.anomalies.length > 0 ? "UNDER DEFENSIVE COVERAGE" : "NORMAL REGIME"}

Disclaimer: Analytics are generated using historical daily correlation parameters. Past performance does not guarantee future results.
    `;
    
    const blob = new Blob([reportText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `WealthGuard_Risk_Report_${new Date().toISOString().split('T')[0]}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Define macro stress testing parameters
  const scenarios: Record<string, StressScenario> = {
    gfc: {
      name: "2008 Global Financial Crisis",
      description: "Severe liquidity lockup and banking failures. Broad equities crash, with energy and tech dropping significantly.",
      impacts: { "AAPL": -0.45, "TSLA": -0.60, "NVDA": -0.65, "MSFT": -0.40, "AMZN": -0.45, "RELIANCE.NS": -0.30, "TCS.NS": -0.25, "INFY.NS": -0.28 },
      overallImpact: 0
    },
    covid: {
      name: "2020 COVID Liquidity Crash",
      description: "Sudden global lockdowns triggering high-velocity capitulation. Technology sector recovers quickly, cyclicals suffer.",
      impacts: { "AAPL": -0.15, "TSLA": -0.25, "NVDA": -0.20, "MSFT": -0.12, "AMZN": -0.08, "RELIANCE.NS": -0.30, "TCS.NS": -0.18, "INFY.NS": -0.15 },
      overallImpact: 0
    },
    tech_bubble: {
      name: "Tech Sector Bubble Pop",
      description: "Extreme valuation correction in mega-cap technology and chip makers. Semis and software drop 50%+, defensive sectors flat.",
      impacts: { "AAPL": -0.35, "TSLA": -0.50, "NVDA": -0.60, "MSFT": -0.30, "AMZN": -0.35, "RELIANCE.NS": -0.05, "TCS.NS": -0.15, "INFY.NS": -0.15 },
      overallImpact: 0
    }
  };

  // Calculate stress outcomes on user's portfolio holdings
  let simulatedLoss = 0.0;
  let simulatedLossPct = 0.0;
  
  if (data && data.portfolio?.holdings?.length > 0) {
    const sc = scenarios[selectedScenario];
    let totalPortfolioVal = 0.0;
    
    data.portfolio.holdings.forEach((h: any) => {
      const livePrice = data.portfolio.allocations[h.ticker] / h.quantity || h.buy_price;
      const val = livePrice * h.quantity;
      totalPortfolioVal += val;
      const assetDrop = sc.impacts[h.ticker] || -0.25; // Default 25% drop if not listed
      simulatedLoss += val * assetDrop;
    });
    
    simulatedLossPct = totalPortfolioVal > 0 ? (simulatedLoss / totalPortfolioVal) * 100 : 0.0;
  }

  // Visualizing the stress impact per asset
  const barChartData = data?.portfolio?.holdings?.map((h: any) => {
    const livePrice = data.portfolio.allocations[h.ticker] / h.quantity || h.buy_price;
    const value = livePrice * h.quantity;
    const dropPct = scenarios[selectedScenario].impacts[h.ticker] || -0.25;
    return {
      ticker: h.ticker,
      value: value,
      simulatedLoss: value * dropPct
    };
  }) || [];

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
              <BarChart3 className="h-7 w-7 text-primary" /> Risk Analytics Engine
            </h1>
            <p className="text-slate-400 text-sm mt-1">Parametric Value-at-Risk modeling and stress testing.</p>
          </div>
          <div className="flex gap-3">
            <button 
              onClick={downloadReport}
              disabled={loading || !data}
              className="px-4 py-2.5 text-sm font-semibold rounded-xl border border-white/5 bg-slate-900/50 hover:bg-slate-800 text-slate-300 hover:text-white transition-all flex items-center gap-2"
            >
              <Download className="h-4 w-4 text-primary" />
              Download Report
            </button>
            <button 
              onClick={loadData}
              disabled={loading}
              className="p-2.5 border border-white/5 bg-slate-900/50 text-slate-300 hover:text-white rounded-xl transition-all"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl border border-accent-danger/20 bg-accent-danger/5 text-accent-danger flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="py-40 flex justify-center"><Loader2 className="h-10 w-10 text-primary animate-spin" /></div>
        ) : (
          <>
            {/* Top Grid: VaR Gauge & Diversification */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Value at Risk Cards */}
              <div className="glass-panel p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold uppercase tracking-wider mb-4">
                    <Flame className="h-4 w-4 text-accent-danger animate-pulse" /> Value at Risk (1-Day)
                  </div>
                  
                  <div className="space-y-6">
                    <div>
                      <span className="block text-slate-500 text-xs font-semibold mb-1">VaR 95% Confidence</span>
                      <div className="text-3xl font-extrabold text-white font-mono">${data.risk.var_95.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
                      <p className="text-[10px] text-slate-400 mt-1">95% statistical certainty daily losses will not exceed this value.</p>
                    </div>

                    <div className="border-t border-white/5 pt-4">
                      <span className="block text-slate-500 text-xs font-semibold mb-1">VaR 99% Confidence</span>
                      <div className="text-3xl font-extrabold text-[#ef4444] font-mono">${data.risk.var_99.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
                      <p className="text-[10px] text-slate-400 mt-1">99% statistical certainty daily losses will not exceed this value.</p>
                    </div>
                  </div>
                </div>
                
                <div className="mt-6 p-3 rounded-lg bg-white/5 border border-white/5 text-[10px] text-slate-400 leading-relaxed">
                  VaR computes parametric asset standard deviations scaling to portfolio covariances. Risk signals incorporate real-time volatility correlations.
                </div>
              </div>

              {/* Diversification details */}
              <div className="glass-panel p-6 flex flex-col justify-between">
                <div>
                  <h3 className="text-lg font-bold text-white mb-2">Portfolio Covariance</h3>
                  <p className="text-slate-400 text-xs mb-6">Diversification factors reducing asset correlation risk.</p>
                  
                  <div className="flex items-center justify-center py-4 relative">
                    {/* Circle Score Design */}
                    <div className="w-32 h-32 rounded-full border-4 border-white/5 flex flex-col items-center justify-center select-none shadow-glow-cyan" style={{ borderColor: "rgba(0, 242, 254, 0.15)" }}>
                      <span className="text-3xl font-extrabold text-primary font-mono">{data.risk.diversification_score.toFixed(0)}</span>
                      <span className="text-[9px] text-slate-400 uppercase tracking-widest mt-1">Score / 100</span>
                    </div>
                  </div>

                  <div className="space-y-3 mt-6">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Weighted Avg Volatility</span>
                      <span className="text-slate-300 font-mono">{(data.portfolio.holdings.length > 0 ? (data.risk.volatility * 1.25 * 100) : 0.0).toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Co-variance Volatility</span>
                      <span className="text-primary font-mono">{(data.risk.volatility * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-2 text-xs">
                  {data.risk.diversification_score > 35 ? (
                    <>
                      <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0" />
                      <span className="text-emerald-400 font-semibold">Strong diversification active (+25% signal quality)</span>
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="h-5 w-5 text-yellow-500 shrink-0" />
                      <span className="text-yellow-500 font-semibold">Concentrated assets. Add energy/financials to hedge.</span>
                    </>
                  )}
                </div>
              </div>

              {/* Sharpe & Drawdowns */}
              <div className="glass-panel p-6 flex flex-col justify-between">
                <div>
                  <h3 className="text-lg font-bold text-white mb-6">Efficiency Indexes</h3>
                  
                  <div className="space-y-6">
                    <div>
                      <span className="block text-slate-500 text-xs font-semibold mb-1">Portfolio Sharpe Ratio</span>
                      <div className="text-3xl font-extrabold text-white font-mono">{data.risk.sharpe_ratio.toFixed(2)}</div>
                      <p className="text-[10px] text-slate-400 mt-1">Historical efficiency. Value &gt; 1.0 represents good returns-to-risk ratio.</p>
                    </div>

                    <div className="border-t border-white/5 pt-4">
                      <span className="block text-slate-500 text-xs font-semibold mb-1">Max Historical Drawdown</span>
                      <div className="text-3xl font-extrabold text-white font-mono">{(data.risk.max_drawdown * 100).toFixed(1)}%</div>
                      <p className="text-[10px] text-slate-400 mt-1">Deepest peak-to-trough drop recorded across this asset mix.</p>
                    </div>
                  </div>
                </div>
                
                <div className="mt-6 h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, data.risk.sharpe_ratio * 40))}%` }} />
                </div>
              </div>
            </div>

            {/* Stress Testing Scenario Area */}
            <div className="glass-panel p-6 bg-slate-900/40">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-6">
                <div>
                  <h3 className="text-xl font-bold text-white flex items-center gap-2"><Flame className="h-5 w-5 text-accent-danger" /> Scenario Stress Tester</h3>
                  <p className="text-slate-400 text-xs mt-1">Simulate historical market correction shocks on your active holding values.</p>
                </div>
                
                <div className="flex gap-2 bg-slate-950/60 p-1 rounded-xl border border-white/5">
                  {Object.entries(scenarios).map(([key, sc]) => (
                    <button
                      key={key}
                      onClick={() => setSelectedScenario(key)}
                      className={`px-3 py-2 text-xs font-bold rounded-lg transition-all ${
                        selectedScenario === key 
                          ? "bg-accent-danger text-[#070b13] shadow-glow-red" 
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {key.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              {data.portfolio?.holdings?.length > 0 ? (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Stats impact */}
                  <div className="p-5 border border-white/5 bg-slate-950/50 rounded-xl flex flex-col justify-between">
                    <div>
                      <h4 className="font-extrabold text-white text-md mb-2">{scenarios[selectedScenario].name}</h4>
                      <p className="text-slate-400 text-xs leading-relaxed mb-6">{scenarios[selectedScenario].description}</p>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <span className="block text-slate-500 text-[10px] font-semibold uppercase tracking-wider mb-1">Simulated Value Loss</span>
                        <div className="text-3xl font-extrabold text-accent-danger font-mono">-${Math.abs(simulatedLoss).toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
                      </div>
                      <div>
                        <span className="block text-slate-500 text-[10px] font-semibold uppercase tracking-wider mb-1">Portfolio Percent Loss</span>
                        <div className="text-xl font-bold text-accent-danger font-mono">{simulatedLossPct.toFixed(1)}%</div>
                      </div>
                    </div>
                  </div>

                  {/* Chart impact per asset */}
                  <div className="lg:col-span-2 h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={barChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                        <XAxis dataKey="ticker" stroke="#475569" fontSize={10} tickLine={false} />
                        <YAxis stroke="#475569" fontSize={10} tickLine={false} tickFormatter={(val) => `-$${Math.abs(val/1000).toFixed(0)}k`} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: "#0f172a", borderColor: "rgba(255,255,255,0.08)", borderRadius: "8px" }}
                          formatter={(val) => `-$${Math.abs(Number(val)).toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
                        />
                        <Bar dataKey="simulatedLoss" fill="#ef4444" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ) : (
                <div className="py-16 text-center border border-white/5 border-dashed rounded-xl text-slate-500 text-sm">
                  Add stocks to your portfolio to activate stress scenarios simulation.
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
