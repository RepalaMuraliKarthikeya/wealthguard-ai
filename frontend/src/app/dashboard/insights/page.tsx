"use client";

import { useState, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import api from "@/lib/api";
import { 
  Cpu, Scan, Search, Loader2, AlertTriangle, ShieldCheck, Activity, BarChart3, HelpCircle 
} from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, ReferenceLine } from "recharts";

const SUPPORTED_TICKERS = ["AAPL", "TSLA", "NVDA", "MSFT", "AMZN", "RELIANCE.NS", "TCS.NS", "INFY.NS"];

const FEATURE_LABELS: Record<string, string> = {
  "daily_return": "Daily Return %",
  "rolling_volatility": "Rolling Volatility",
  "sma_20": "Simple MA (20-day)",
  "sma_50": "Simple MA (50-day)",
  "momentum": "10-day Momentum",
  "volume_spike": "Volume Spike Ratio",
  "rsi": "Relative Strength Index (RSI)",
  "macd_line": "MACD Line",
  "macd_signal": "MACD Signal",
  "bb_width": "Bollinger Bands Width"
};

export default function AIInsightsPage() {
  const [selectedTicker, setSelectedTicker] = useState("AAPL");
  const [scanning, setScanning] = useState(false);
  const [anomalies, setAnomalies] = useState<any[]>([]);
  const [error, setError] = useState("");
  
  // Selected Anomaly to explain
  const [selectedAnomaly, setSelectedAnomaly] = useState<any>(null);
  const [shapData, setShapData] = useState<any[]>([]);
  const [shapLoading, setShapLoading] = useState(false);

  const handleScan = async () => {
    setError("");
    setScanning(true);
    setSelectedAnomaly(null);
    setShapData([]);
    
    try {
      const results = await api.scanAnomalies(selectedTicker, 180); // scan last 180 days
      setAnomalies(results || []);
      
      // Auto-select first anomaly if found to show explanation immediately
      if (results && results.length > 0) {
        handleSelectAnomaly(results[0]);
      }
    } catch (err: any) {
      setError(err.message || "Failed to scan ticker for anomalies.");
    } finally {
      setScanning(false);
    }
  };

  useEffect(() => {
    handleScan();
  }, [selectedTicker]);

  const handleSelectAnomaly = async (anom: any) => {
    setSelectedAnomaly(anom);
    setShapLoading(true);
    setShapData([]);
    
    try {
      // Parse features JSON from database
      const features = typeof anom.features_json === "string" 
        ? JSON.parse(anom.features_json) 
        : anom.features_json;
        
      if (!features) {
        throw new Error("No feature metadata attached to this anomaly.");
      }
      
      // Call SHAP endpoint
      const response = await api.getShapExplanation(features);
      
      // Format SHAP response dict for Recharts: { feature_name: shap_value }
      const formatted = Object.entries(response).map(([name, value]) => ({
        name: FEATURE_LABELS[name] || name,
        rawName: name,
        value: value,
        actualValue: features[name]
      })).sort((a, b) => Math.abs(b.value) - Math.abs(a.value)); // Sort by absolute impact
      
      setShapData(formatted);
    } catch (err: any) {
      console.error(err);
    } finally {
      setShapLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
              <Cpu className="h-7 w-7 text-primary animate-pulse" /> Explainable AI Insights (SHAP)
            </h1>
            <p className="text-slate-400 text-sm mt-1">Audit black-box model decisions using game-theory feature explanations.</p>
          </div>

          <div className="flex items-center gap-3 bg-slate-950/60 p-1.5 rounded-xl border border-white/5 shrink-0">
            <Search className="h-4 w-4 text-slate-500 ml-2" />
            <select
              value={selectedTicker}
              onChange={(e) => setSelectedTicker(e.target.value)}
              className="bg-transparent border-none py-1.5 pr-8 pl-1 text-sm font-semibold outline-none text-white focus:ring-0"
            >
              {SUPPORTED_TICKERS.map((t) => (
                <option key={t} value={t} className="bg-[#0b111e] text-white">{t}</option>
              ))}
            </select>
            <button
              onClick={handleScan}
              disabled={scanning}
              className="px-4 py-1.5 text-xs font-bold rounded-lg bg-primary text-slate-900 transition-all hover:shadow-glow-cyan"
            >
              {scanning ? "Scanning..." : "Scan Ticker"}
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl border border-accent-danger/20 bg-accent-danger/5 text-accent-danger flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Anomaly Timeline Selector */}
          <div className="glass-panel p-6 flex flex-col h-[650px] overflow-hidden">
            <h3 className="text-lg font-bold text-white mb-4">Anomaly Logs ({anomalies.length})</h3>
            
            <div className="space-y-3 flex-1 overflow-y-auto pr-2">
              {scanning ? (
                <div className="h-full flex items-center justify-center"><Loader2 className="h-8 w-8 text-primary animate-spin" /></div>
              ) : anomalies.length > 0 ? (
                anomalies.map((anom) => {
                  const isSelected = selectedAnomaly?.id === anom.id;
                  return (
                    <button
                      key={anom.id}
                      onClick={() => handleSelectAnomaly(anom)}
                      className={`w-full text-left p-4 rounded-xl border transition-all flex flex-col gap-1.5 relative overflow-hidden ${
                        isSelected 
                          ? "bg-primary/10 border-primary/40 shadow-glow-cyan" 
                          : "bg-slate-950/40 border-white/5 hover:bg-slate-950/70"
                      }`}
                    >
                      <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-accent-danger" />
                      <div className="flex justify-between items-center w-full">
                        <span className="font-extrabold text-white text-sm">{anom.ticker}</span>
                        <span className="text-[9px] font-mono px-2 py-0.5 bg-accent-danger/10 text-accent-danger rounded uppercase">
                          {anom.anomaly_type}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 line-clamp-2 leading-relaxed">{anom.description}</p>
                      <div className="flex justify-between items-center text-[9px] text-slate-500 font-mono mt-1.5">
                        <span>{new Date(anom.date).toLocaleDateString()}</span>
                        <span>Score: {anom.score.toFixed(2)}</span>
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="h-full border border-white/5 border-dashed rounded-xl flex flex-col items-center justify-center text-slate-500 text-sm gap-2">
                  <ShieldCheck className="h-8 w-8 text-emerald-400" />
                  <span>No anomaly flags detected for {selectedTicker} in this window.</span>
                </div>
              )}
            </div>
          </div>

          {/* SHAP Explanation View */}
          <div className="lg:col-span-2 glass-panel p-6 flex flex-col h-[650px] overflow-hidden relative">
            {selectedAnomaly ? (
              <>
                <div className="flex justify-between items-start border-b border-white/5 pb-4 mb-6">
                  <div>
                    <h3 className="text-xl font-bold text-white">AI Decision Explanation: {selectedAnomaly.ticker}</h3>
                    <p className="text-slate-400 text-xs mt-1">Explaining event from {new Date(selectedAnomaly.date).toLocaleDateString()} (Risk Probability: {selectedAnomaly.score.toFixed(2)})</p>
                  </div>
                  <span className="px-3 py-1 bg-accent-danger/10 text-accent-danger text-xs font-mono font-bold rounded-lg border border-accent-danger/20 uppercase">
                    {selectedAnomaly.anomaly_type} Anomaly
                  </span>
                </div>

                <div className="flex-1 flex flex-col overflow-y-auto space-y-6 pr-2">
                  {/* Detailed Description */}
                  <div className="p-4 rounded-xl border border-white/5 bg-slate-950/40 text-sm text-slate-300 leading-relaxed">
                    <strong>Report:</strong> {selectedAnomaly.description}
                  </div>

                  {/* SHAP Bar Chart */}
                  <div className="space-y-2">
                    <h4 className="text-sm font-bold text-white flex items-center gap-1.5"><BarChart3 className="h-4 w-4 text-primary" /> SHAP Feature Impact Chart</h4>
                    <p className="text-[10px] text-slate-500">Positive values (right red) push the model towards flagging an anomaly. Negative values (left blue) drag it towards normal behavior.</p>
                    
                    <div className="h-72 w-full pt-4">
                      {shapLoading ? (
                        <div className="h-full flex items-center justify-center"><Loader2 className="h-8 w-8 text-primary animate-spin" /></div>
                      ) : shapData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={shapData}
                            layout="vertical"
                            margin={{ top: 5, right: 30, left: 10, bottom: 5 }}
                          >
                            <XAxis type="number" stroke="#475569" fontSize={9} />
                            <YAxis dataKey="name" type="category" stroke="#475569" fontSize={9} width={130} tickLine={false} />
                            <Tooltip 
                              contentStyle={{ backgroundColor: "#0f172a", borderColor: "rgba(255,255,255,0.08)", borderRadius: "8px" }}
                              formatter={(val) => [`SHAP: ${Number(val).toFixed(4)}`]}
                            />
                            <ReferenceLine x={0} stroke="#475569" strokeWidth={1} />
                            <Bar dataKey="value" fill="#8884d8" radius={[0, 4, 4, 0]}>
                              {shapData.map((entry, index) => {
                                const isPositive = entry.value >= 0;
                                return <Cell key={`cell-${index}`} fill={isPositive ? "#ef4444" : "#4facfe"} />;
                              })}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex items-center justify-center text-slate-500 text-sm">Failed to generate SHAP values.</div>
                      )}
                    </div>
                  </div>

                  {/* Feature metrics */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold text-white">Calculated Feature Inputs</h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {shapData.map((f) => {
                        const isRet = f.rawName === 'daily_return' || f.rawName === 'momentum';
                        const isVol = f.rawName === 'rolling_volatility';
                        let valStr = String(f.actualValue);
                        if (isRet) valStr = `${(f.actualValue * 100).toFixed(2)}%`;
                        else if (isVol) valStr = `${(f.actualValue * 100).toFixed(2)}%`;
                        else valStr = f.actualValue.toFixed(2);
                        
                        return (
                          <div key={f.rawName} className="p-3 border border-white/5 bg-slate-950/30 rounded-lg">
                            <span className="block text-[9px] text-slate-500 uppercase font-semibold truncate">{f.name}</span>
                            <span className="text-xs font-bold text-white font-mono">{valStr}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="h-full border border-white/5 border-dashed rounded-xl flex flex-col items-center justify-center text-slate-500 text-sm gap-2">
                <Cpu className="h-10 w-10 text-slate-700" />
                <span>Select an anomaly event from the timeline to audit feature contributions.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
