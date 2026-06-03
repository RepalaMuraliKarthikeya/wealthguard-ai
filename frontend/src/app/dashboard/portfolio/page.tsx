"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import api from "@/lib/api";
import { 
  Plus, Trash2, Wallet, RefreshCw, Loader2, AlertCircle, TrendingUp, TrendingDown, DollarSign
} from "lucide-react";

const SUPPORTED_TICKERS = ["AAPL", "TSLA", "NVDA", "MSFT", "AMZN", "RELIANCE.NS", "TCS.NS", "INFY.NS"];

export default function PortfolioPage() {
  const [holdings, setHoldings] = useState<any[]>([]);
  const [livePrices, setLivePrices] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  
  // Form fields
  const [ticker, setTicker] = useState("AAPL");
  const [quantity, setQuantity] = useState("");
  const [buyPrice, setBuyPrice] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      const portfolio = await api.getPortfolio();
      setHoldings(portfolio.holdings || []);
      
      const prices = await api.getLivePrices();
      setLivePrices(prices || {});
      setError("");
    } catch (err: any) {
      setError(err.message || "Failed to load portfolio holdings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddHolding = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    
    const qty = parseFloat(quantity);
    const price = parseFloat(buyPrice);
    
    if (isNaN(qty) || qty <= 0) {
      setError("Please enter a valid quantity greater than zero.");
      return;
    }
    if (isNaN(price) || price <= 0) {
      setError("Please enter a valid buy price greater than zero.");
      return;
    }

    try {
      setActionLoading(true);
      await api.addHolding(ticker, qty, price);
      setQuantity("");
      setBuyPrice("");
      
      // Reload holding list
      const portfolio = await api.getPortfolio();
      setHoldings(portfolio.holdings || []);
      const prices = await api.getLivePrices();
      setLivePrices(prices || {});
    } catch (err: any) {
      setError(err.message || "Failed to add position.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteHolding = async (holdingId: number) => {
    if (!confirm("Are you sure you want to remove this position?")) return;
    
    setError("");
    try {
      setActionLoading(true);
      await api.deleteHolding(holdingId);
      
      // Reload holding list
      const portfolio = await api.getPortfolio();
      setHoldings(portfolio.holdings || []);
    } catch (err: any) {
      setError(err.message || "Failed to delete position.");
    } finally {
      setActionLoading(false);
    }
  };

  // Compute portfolio aggregation metrics
  let totalCostValue = 0.0;
  let totalCurrentValue = 0.0;
  
  const holdingsWithMetrics = holdings.map((h) => {
    const liveData = livePrices[h.ticker];
    const currentPrice = liveData ? liveData.price : h.buy_price;
    const costValue = h.buy_price * h.quantity;
    const currentValue = currentPrice * h.quantity;
    const profitLoss = currentValue - costValue;
    const profitLossPct = costValue > 0 ? (profitLoss / costValue) * 100 : 0.0;
    
    totalCostValue += costValue;
    totalCurrentValue += currentValue;
    
    return {
      ...h,
      currentPrice,
      costValue,
      currentValue,
      profitLoss,
      profitLossPct
    };
  });
  
  const totalPL = totalCurrentValue - totalCostValue;
  const totalPLPct = totalCostValue > 0 ? (totalPL / totalCostValue) * 100 : 0.0;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
              <Wallet className="h-7 w-7 text-primary" /> Portfolio Asset Manager
            </h1>
            <p className="text-slate-400 text-sm mt-1">Configure and manage active asset positions for tracking risk.</p>
          </div>
          <button 
            onClick={loadData}
            disabled={loading}
            className="p-2 border border-white/5 bg-slate-900/50 text-slate-300 hover:text-white rounded-xl transition-all"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-xl border border-accent-danger/20 bg-accent-danger/5 text-accent-danger flex items-center gap-3">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Active Holdings Table */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-panel p-6 overflow-hidden">
              <h3 className="text-lg font-bold text-white mb-4">Active Assets</h3>
              
              {loading ? (
                <div className="py-20 flex justify-center"><Loader2 className="h-8 w-8 text-primary animate-spin" /></div>
              ) : holdingsWithMetrics.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-white/5 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                        <th className="pb-3">Asset</th>
                        <th className="pb-3 text-right">Qty</th>
                        <th className="pb-3 text-right">Avg Price</th>
                        <th className="pb-3 text-right">Current Price</th>
                        <th className="pb-3 text-right">Current Value</th>
                        <th className="pb-3 text-right">P&L</th>
                        <th className="pb-3 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-slate-300 text-sm">
                      {holdingsWithMetrics.map((h) => (
                        <tr key={h.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-4">
                            <div className="font-extrabold text-white">{h.ticker}</div>
                            <div className="text-[10px] text-slate-500 uppercase tracking-widest">{h.sector}</div>
                          </td>
                          <td className="py-4 text-right font-mono">{h.quantity}</td>
                          <td className="py-4 text-right font-mono">${h.buy_price.toFixed(2)}</td>
                          <td className="py-4 text-right font-mono">${h.currentPrice.toFixed(2)}</td>
                          <td className="py-4 text-right font-mono font-bold">${h.currentValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td className={`py-4 text-right font-mono font-semibold ${h.profitLoss >= 0 ? "text-[#10b981]" : "text-accent-danger"}`}>
                            <div className="flex items-center justify-end gap-1">
                              {h.profitLoss >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                              <span>{h.profitLoss >= 0 ? "+" : ""}{h.profitLoss.toFixed(2)}</span>
                            </div>
                            <div className="text-[10px]">{h.profitLossPct.toFixed(1)}%</div>
                          </td>
                          <td className="py-4 text-center">
                            <button
                              onClick={() => handleDeleteHolding(h.id)}
                              disabled={actionLoading}
                              className="p-1.5 text-slate-500 hover:text-accent-danger hover:bg-accent-danger/5 rounded-lg transition-colors"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-20 border border-white/5 border-dashed rounded-xl flex flex-col items-center justify-center text-slate-500 gap-2">
                  <Wallet className="h-8 w-8 text-slate-600" />
                  <span>No holdings logged yet. Populate using the form.</span>
                </div>
              )}
            </div>

            {/* Overall portfolio stats banner */}
            {holdings.length > 0 && (
              <div className="glass-panel p-6 bg-slate-900/40 grid grid-cols-3 gap-4">
                <div>
                  <span className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1">Total Cost Basis</span>
                  <span className="text-lg font-bold text-white font-mono">${totalCostValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div>
                  <span className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1">Current Value</span>
                  <span className="text-lg font-bold text-white font-mono">${totalCurrentValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div>
                  <span className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1">Total Returns</span>
                  <span className={`text-lg font-extrabold font-mono flex items-center gap-1 ${totalPL >= 0 ? "text-[#10b981]" : "text-accent-danger"}`}>
                    {totalPL >= 0 ? "+" : ""}{totalPLPct.toFixed(1)}%
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Add Position Form */}
          <div className="glass-panel p-6 h-fit bg-slate-900/60 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-primary to-secondary" />
            <h3 className="text-lg font-bold text-white mb-6">Add Position</h3>
            
            <form onSubmit={handleAddHolding} className="space-y-5">
              <div>
                <label className="block text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">Select Asset Ticker</label>
                <select
                  value={ticker}
                  onChange={(e) => setTicker(e.target.value)}
                  className="w-full py-3 px-4 bg-slate-950/60 border border-white/10 rounded-xl outline-none text-white text-sm focus:border-primary"
                >
                  {SUPPORTED_TICKERS.map((t) => (
                    <option key={t} value={t} className="bg-[#0b111e] text-white">{t}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">Buy Quantity</label>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="e.g. 10"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full py-3 px-4 bg-slate-950/60 border border-white/10 rounded-xl outline-none text-white text-sm focus:border-primary font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">Buy Price (USD / INR)</label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    type="number"
                    step="any"
                    required
                    placeholder="e.g. 175.20"
                    value={buyPrice}
                    onChange={(e) => setBuyPrice(e.target.value)}
                    className="w-full pl-9 pr-4 py-3 bg-slate-950/60 border border-white/10 rounded-xl outline-none text-white text-sm focus:border-primary font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={actionLoading}
                className="w-full py-3 px-4 rounded-xl font-bold bg-gradient-to-r from-primary to-primary-dark text-slate-900 transition-all flex items-center justify-center gap-2 hover:shadow-glow-cyan"
              >
                {actionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Add Asset
              </button>
            </form>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
