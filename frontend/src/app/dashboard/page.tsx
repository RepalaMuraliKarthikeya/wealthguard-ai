"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import api from "@/lib/api";
import { 
  Shield, TrendingUp, AlertTriangle, Activity, RefreshCw, DollarSign, Percent, BarChart3, ChevronRight 
} from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import Link from "next/link";

const COLORS = ["#00f2fe", "#10b981", "#8b5cf6", "#f59e0b", "#ec4899", "#3b82f6"];

export default function DashboardOverview() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const fetchSummary = async () => {
    try {
      setRefreshing(true);
      const res = await api.getDashboardSummary();
      setData(res);
      setError("");
    } catch (err: any) {
      setError(err.message || "Failed to load dashboard data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, []);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6 animate-pulse">
          <div className="h-10 w-48 bg-slate-800 rounded-lg" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 bg-slate-800 rounded-2xl" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 h-96 bg-slate-800 rounded-2xl" />
            <div className="h-96 bg-slate-800 rounded-2xl" />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Format allocation for PieChart
  const pieData = data?.portfolio?.allocations 
    ? Object.entries(data.portfolio.allocations).map(([name, value]) => ({ name, value }))
    : [];

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">Investment Dashboard</h1>
            <p className="text-slate-400 text-sm mt-1">Real-time risk metrics and AI anomaly scans.</p>
          </div>
          <button 
            onClick={fetchSummary}
            disabled={refreshing}
            className="px-4 py-2 text-sm font-semibold rounded-xl border border-white/5 bg-slate-900/50 hover:bg-slate-800 text-slate-300 hover:text-white transition-all flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            Refresh Feed
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-xl border border-accent-danger/20 bg-accent-danger/5 text-accent-danger flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* AI generated summary card */}
        {data?.ai_market_summary && (
          <div className="glass-panel p-6 border-primary/20 bg-primary/[0.02] shadow-glow-cyan relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
              <Shield className="h-28 w-28 text-primary" />
            </div>
            <div className="flex items-start gap-4">
              <div className="p-2 bg-primary/10 rounded-lg text-primary mt-1">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white mb-2">AI WealthGuard Market Report</h3>
                <p className="text-slate-300 text-sm leading-relaxed">{data.ai_market_summary}</p>
              </div>
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="glass-panel p-5">
            <div className="flex justify-between items-center text-slate-400 text-xs font-semibold mb-3 tracking-wider uppercase">
              <span>Portfolio Value</span>
              <DollarSign className="h-4 w-4 text-primary" />
            </div>
            <div className="text-2xl font-extrabold text-white">${(data?.portfolio?.total_value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <p className="text-slate-500 text-xs mt-2">Aggregated active stock assets</p>
          </div>

          <div className="glass-panel p-5">
            <div className="flex justify-between items-center text-slate-400 text-xs font-semibold mb-3 tracking-wider uppercase">
              <span>Annualized Volatility</span>
              <Percent className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-extrabold text-white">{((data?.risk?.volatility || 0) * 100).toFixed(1)}%</div>
            <p className="text-slate-500 text-xs mt-2">Correlation-adjusted risk index</p>
          </div>

          <div className="glass-panel p-5">
            <div className="flex justify-between items-center text-slate-400 text-xs font-semibold mb-3 tracking-wider uppercase">
              <span>Sharpe Ratio</span>
              <BarChart3 className="h-4 w-4 text-purple-400" />
            </div>
            <div className="text-2xl font-extrabold text-white">{(data?.risk?.sharpe_ratio || 0).toFixed(2)}</div>
            <p className="text-slate-500 text-xs mt-2">Expected return efficiency</p>
          </div>

          <div className="glass-panel p-5 border-accent-danger/20 hover:border-accent-danger/45 transition-colors">
            <div className="flex justify-between items-center text-slate-400 text-xs font-semibold mb-3 tracking-wider uppercase">
              <span>Value at Risk (95%)</span>
              <AlertTriangle className="h-4 w-4 text-accent-danger" />
            </div>
            <div className="text-2xl font-extrabold text-white">${(data?.risk?.var_95 || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
            <p className="text-slate-500 text-xs mt-2">Daily maximum expected loss</p>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Portfolio Growth Area Chart */}
          <div className="glass-panel p-6 lg:col-span-2 flex flex-col">
            <h3 className="text-lg font-bold text-white mb-4">Portfolio Growth</h3>
            <div className="h-80 w-full flex-1">
              {data?.risk?.history && data.risk.history.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.risk.history}>
                    <defs>
                      <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00f2fe" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#00f2fe" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" stroke="#475569" fontSize={10} tickLine={false} />
                    <YAxis 
                      stroke="#475569" 
                      fontSize={10} 
                      tickLine={false} 
                      tickFormatter={(val) => `$${(val/1000).toFixed(0)}k`} 
                      domain={['auto', 'auto']}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: "#0f172a", borderColor: "rgba(255,255,255,0.08)", borderRadius: "8px" }} 
                      labelStyle={{ color: "#94a3b8" }}
                    />
                    <Area type="monotone" dataKey="value" stroke="#00f2fe" strokeWidth={2} fillOpacity={1} fill="url(#colorValue)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-500 text-sm">No historical simulation history. Add holdings to calculate growth path.</div>
              )}
            </div>
          </div>

          {/* Allocation Pie Chart */}
          <div className="glass-panel p-6 flex flex-col">
            <h3 className="text-lg font-bold text-white mb-4">Sector Exposure</h3>
            <div className="h-80 w-full flex-1 flex items-center justify-center relative">
              {pieData.length > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={85}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: "#0f172a", borderColor: "rgba(255,255,255,0.08)", borderRadius: "8px" }}
                        formatter={(val) => `$${Number(val).toLocaleString()}`}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  
                  {/* Custom legend */}
                  <div className="absolute bottom-0 left-0 right-0 flex flex-wrap justify-center gap-x-4 gap-y-1 mt-4">
                    {pieData.map((entry, index) => (
                      <div key={entry.name} className="flex items-center gap-1.5 text-xs text-slate-400">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                        <span>{entry.name}</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-500 text-sm">No assets mapped.</div>
              )}
            </div>
          </div>
        </div>

        {/* Lower Grid: Active Anomalies & Recent Alerts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* AI Anomaly Alert Cards */}
          <div className="glass-panel p-6 flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary animate-pulse" /> Active AI Anomalies
              </h3>
              <Link href="/dashboard/insights" className="text-xs text-primary hover:underline flex items-center">
                Explain with SHAP <ChevronRight className="h-3 w-3" />
              </Link>
            </div>
            
            <div className="space-y-4 flex-1">
              {data?.anomalies && data.anomalies.length > 0 ? (
                data.anomalies.slice(0, 3).map((anom: any) => (
                  <div key={anom.id} className="p-4 rounded-xl border border-accent-danger/10 bg-accent-danger/[0.02] hover:bg-accent-danger/[0.04] transition-all flex flex-col gap-2 relative overflow-hidden">
                    <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-accent-danger" />
                    <div className="flex justify-between items-center">
                      <span className="font-extrabold text-white text-md tracking-wider">{anom.ticker}</span>
                      <span className="text-xs font-mono px-2 py-0.5 bg-accent-danger/10 text-accent-danger border border-accent-danger/20 rounded">
                        {anom.anomaly_type.toUpperCase()} • Score: {anom.score.toFixed(2)}
                      </span>
                    </div>
                    <p className="text-slate-300 text-xs leading-relaxed">{anom.description}</p>
                    <span className="text-[10px] text-slate-500 font-mono mt-1">Flagged on {new Date(anom.date).toLocaleDateString()}</span>
                  </div>
                ))
              ) : (
                <div className="h-48 border border-white/5 border-dashed rounded-xl flex flex-col items-center justify-center text-slate-500 text-sm gap-2">
                  <Shield className="h-8 w-8 text-slate-600" />
                  <span>No active anomaly flags. All assets trading within normal regimes.</span>
                </div>
              )}
            </div>
          </div>

          {/* Recent Alerts Feed */}
          <div className="glass-panel p-6 flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-purple-400" /> Risk Notifications
              </h3>
              <Link href="/dashboard/alerts" className="text-xs text-primary hover:underline flex items-center">
                View All <ChevronRight className="h-3 w-3" />
              </Link>
            </div>
            
            <div className="space-y-4 flex-1">
              {data?.alerts && data.alerts.length > 0 ? (
                data.alerts.slice(0, 3).map((alert: any) => (
                  <div key={alert.id} className="p-4 rounded-xl border border-white/5 bg-slate-950/40 hover:bg-slate-950/60 transition-all flex flex-col gap-1 relative">
                    <div className="flex justify-between items-center">
                      <span className={`text-[10px] font-bold uppercase tracking-wider ${
                        alert.severity === "high" || alert.severity === "critical" ? "text-accent-danger" : "text-yellow-500"
                      }`}>
                        {alert.severity} Risk
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">{new Date(alert.created_at).toLocaleDateString()}</span>
                    </div>
                    <p className="text-slate-300 text-xs leading-relaxed mt-1">{alert.message}</p>
                  </div>
                ))
              ) : (
                <div className="h-48 border border-white/5 border-dashed rounded-xl flex flex-col items-center justify-center text-slate-500 text-sm gap-2">
                  <AlertTriangle className="h-8 w-8 text-slate-600" />
                  <span>No risk notifications generated.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
