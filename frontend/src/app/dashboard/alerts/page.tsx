"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import api from "@/lib/api";
import { 
  AlertTriangle, Check, Trash2, RefreshCw, Loader2, Mail, ShieldCheck, Info
} from "lucide-react";

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");

  const loadAlerts = async () => {
    try {
      setLoading(true);
      const res = await api.getAlerts();
      setAlerts(res || []);
      setError("");
    } catch (err: any) {
      setError(err.message || "Failed to load alerts feed.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  const handleMarkAsRead = async (alertId: number, isRead: boolean) => {
    try {
      setActionLoading(true);
      await api.updateAlertStatus(alertId, isRead);
      // Update local state without full reload
      setAlerts((prev) => 
        prev.map((a) => a.id === alertId ? { ...a, is_read: isRead } : a)
      );
    } catch (err: any) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteAlert = async (alertId: number) => {
    try {
      setActionLoading(true);
      await api.deleteAlert(alertId);
      setAlerts((prev) => prev.filter((a) => a.id !== alertId));
    } catch (err: any) {
      setError("Failed to delete alert notification.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      setActionLoading(true);
      const unreadAlerts = alerts.filter((a) => !a.is_read);
      await Promise.all(
        unreadAlerts.map((a) => api.updateAlertStatus(a.id, true))
      );
      // Reload alerts
      await loadAlerts();
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case "critical":
      case "high":
        return "text-accent-danger bg-accent-danger/5 border-accent-danger/20";
      case "medium":
        return "text-yellow-500 bg-yellow-500/5 border-yellow-500/20";
      default:
        return "text-primary bg-primary/5 border-primary/20";
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
              <AlertTriangle className="h-7 w-7 text-primary" /> Risk Notifications & Alerts
            </h1>
            <p className="text-slate-400 text-sm mt-1">Audit active warnings, market volatility spikes, and asset anomalies.</p>
          </div>
          
          <div className="flex gap-2">
            {alerts.some(a => !a.is_read) && (
              <button 
                onClick={handleMarkAllRead}
                disabled={actionLoading || loading}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-white/5 bg-slate-900/50 hover:bg-slate-800 text-slate-300 hover:text-white transition-all flex items-center gap-1.5"
              >
                <Check className="h-3.5 w-3.5" />
                Mark All Read
              </button>
            )}
            <button 
              onClick={loadAlerts}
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

        <div className="glass-panel p-6">
          {loading ? (
            <div className="py-24 flex justify-center"><Loader2 className="h-8 w-8 text-primary animate-spin" /></div>
          ) : alerts.length > 0 ? (
            <div className="space-y-4">
              {alerts.map((alert) => (
                <div 
                  key={alert.id} 
                  className={`p-4 rounded-xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden ${
                    alert.is_read 
                      ? "bg-slate-950/20 border-white/5 opacity-60" 
                      : "bg-slate-900/40 border-white/10"
                  }`}
                >
                  {/* Indicator Line */}
                  <div className={`absolute left-0 top-0 bottom-0 w-[3px] ${
                    alert.is_read ? "bg-slate-700" : "bg-primary shadow-glow-cyan"
                  }`} />
                  
                  <div className="flex items-start gap-4">
                    <div className={`p-2 rounded-lg border ${getSeverityColor(alert.severity)} shrink-0 mt-1`}>
                      <AlertTriangle className="h-4 w-4" />
                    </div>
                    <div>
                      <p className={`text-sm leading-relaxed ${alert.is_read ? "text-slate-400" : "text-white font-medium"}`}>
                        {alert.message}
                      </p>
                      <div className="flex items-center gap-3 text-[10px] text-slate-500 font-mono mt-2">
                        <span>Severity: {alert.severity.toUpperCase()}</span>
                        <span>•</span>
                        <span>{new Date(alert.created_at).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                    <button
                      onClick={() => handleMarkAsRead(alert.id, !alert.is_read)}
                      disabled={actionLoading}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1 ${
                        alert.is_read 
                          ? "bg-white/5 border border-white/5 text-slate-400 hover:text-white" 
                          : "bg-primary/10 border border-primary/20 text-primary hover:bg-primary hover:text-[#070b13]"
                      }`}
                    >
                      <Check className="h-3 w-3" />
                      {alert.is_read ? "Unread" : "Mark Read"}
                    </button>
                    
                    <button
                      onClick={() => handleDeleteAlert(alert.id)}
                      disabled={actionLoading}
                      className="p-2 text-slate-500 hover:text-accent-danger hover:bg-accent-danger/5 rounded-lg transition-all"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-24 border border-white/5 border-dashed rounded-xl flex flex-col items-center justify-center text-slate-500 gap-2">
              <ShieldCheck className="h-10 w-10 text-emerald-400" />
              <span>No notifications in your alerts feed. All assets secure.</span>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
