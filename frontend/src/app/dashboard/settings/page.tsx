"use client";

import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Settings, Shield, Bell, User, Server, Mail, Check } from "lucide-react";

export default function SettingsPage() {
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [websocketAlerts, setWebsocketAlerts] = useState(true);
  const [riskThreshold, setRiskThreshold] = useState("high");
  const [success, setSuccess] = useState("");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess("Settings updated successfully!");
    setTimeout(() => setSuccess(""), 3000);
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
            <Settings className="h-7 w-7 text-primary" /> System Settings
          </h1>
          <p className="text-slate-400 text-sm mt-1">Configure profile thresholds, alerts routes, and check node status.</p>
        </div>

        {success && (
          <div className="p-4 rounded-xl border border-secondary/20 bg-secondary/5 text-secondary flex items-center gap-2 text-sm font-semibold">
            <Check className="h-4 w-4" />
            <span>{success}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main settings form */}
          <div className="lg:col-span-2 space-y-6">
            <form onSubmit={handleSave} className="glass-panel p-6 space-y-6 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-primary to-secondary" />
              
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Bell className="h-4.5 w-4.5 text-primary" /> Alert Routing Preferences
              </h3>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-slate-950/40 rounded-xl border border-white/5">
                  <div>
                    <span className="block text-sm font-semibold text-white">Email Notifications</span>
                    <span className="block text-xs text-slate-500 mt-0.5">Route AI anomaly reports and VaR breach alerts to your email.</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={emailAlerts}
                    onChange={(e) => setEmailAlerts(e.target.checked)}
                    className="w-10 h-5 rounded-full border border-slate-800 bg-slate-900 accent-primary cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-4 bg-slate-950/40 rounded-xl border border-white/5">
                  <div>
                    <span className="block text-sm font-semibold text-white">WebSocket Live Feed</span>
                    <span className="block text-xs text-slate-500 mt-0.5">Enable sub-second push notifications in the active dashboard header.</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={websocketAlerts}
                    onChange={(e) => setWebsocketAlerts(e.target.checked)}
                    className="w-10 h-5 rounded-full border border-slate-800 bg-slate-900 accent-primary cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">Minimum Anomaly Score Severity</label>
                  <select
                    value={riskThreshold}
                    onChange={(e) => setRiskThreshold(e.target.value)}
                    className="w-full py-3 px-4 bg-slate-950/60 border border-white/10 rounded-xl outline-none text-white text-sm focus:border-primary"
                  >
                    <option value="low" className="bg-[#0b111e]">Low (Trigger on all outliers &gt; 0.50 score)</option>
                    <option value="high" className="bg-[#0b111e]">High (Trigger on strong anomalies &gt; 0.80 score)</option>
                    <option value="critical" className="bg-[#0b111e]">Critical (Trigger on severe price crashes &gt; 0.90 score)</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="px-5 py-3 rounded-xl font-bold bg-gradient-to-r from-primary to-primary-dark text-slate-900 hover:shadow-glow-cyan transition-all"
              >
                Save Preferences
              </button>
            </form>

            {/* Profile info cards */}
            <div className="glass-panel p-6 space-y-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <User className="h-4.5 w-4.5 text-primary" /> Active Session Details
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-slate-300">
                <div className="p-3 border border-white/5 bg-slate-950/20 rounded-lg">
                  <span className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">API Node Role</span>
                  <span className="font-mono text-white">PROD_INVESTMENT_DESK</span>
                </div>
                <div className="p-3 border border-white/5 bg-slate-950/20 rounded-lg">
                  <span className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Encryption Mode</span>
                  <span className="font-mono text-white">AES_256_JWT_SIGNED</span>
                </div>
              </div>
            </div>
          </div>

          {/* Side: Node Status info */}
          <div className="space-y-6">
            <div className="glass-panel p-6">
              <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                <Server className="h-4.5 w-4.5 text-primary" /> Connection Status
              </h3>

              <div className="space-y-4 text-xs">
                <div className="flex justify-between items-center pb-3 border-b border-white/5">
                  <span className="text-slate-400">FastAPI API Status</span>
                  <span className="flex items-center gap-1 text-emerald-400 font-bold">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> ONLINE
                  </span>
                </div>
                <div className="flex justify-between items-center pb-3 border-b border-white/5">
                  <span className="text-slate-400">Postgres Database</span>
                  <span className="flex items-center gap-1 text-emerald-400 font-bold">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> CONNECTED
                  </span>
                </div>
                <div className="flex justify-between items-center pb-3 border-b border-white/5">
                  <span className="text-slate-400">Redis Cache Node</span>
                  <span className="flex items-center gap-1 text-slate-500 font-semibold">
                    OFFLINE (BYPASS)
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Model Engine Type</span>
                  <span className="text-primary font-mono font-bold">IF + LSTM ENSEMBLE</span>
                </div>
              </div>
            </div>

            <div className="glass-panel p-6 bg-slate-900/10 border-primary/10">
              <h4 className="text-sm font-bold text-white mb-2">Developer Note</h4>
              <p className="text-slate-400 text-xs leading-relaxed">
                To switch the model inference from High-Fidelity Simulator to actual neural network models, make sure to execute the Kaggle training notebook and download the outputs. Place the serialized `.pkl` and `.h5` files under the `models/` directory in your workspace root.
              </p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
