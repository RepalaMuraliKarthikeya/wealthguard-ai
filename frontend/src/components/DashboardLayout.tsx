"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { 
  Shield, LayoutDashboard, Wallet, BarChart3, Cpu, AlertTriangle, Settings, LogOut, Menu, X, Bell 
} from "lucide-react";
import api from "@/lib/api";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  
  const [loading, setLoading] = useState(true);
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    // 1. Auth Guard
    if (!api.isAuthenticated()) {
      router.push("/auth");
      return;
    }
    
    // 2. Fetch alert counts
    const fetchSummary = async () => {
      try {
        const data = await api.getDashboardSummary();
        setUnreadAlerts(data.unread_alerts_count || 0);
      } catch (err) {
        console.error("Error loading layout summary info:", err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchSummary();
    
    // Refresh alerts count every 60 seconds
    const interval = setInterval(fetchSummary, 60000);
    return () => clearInterval(interval);
  }, [router]);

  const handleLogout = () => {
    api.logout();
    router.push("/");
  };

  const navItems = [
    { name: "Overview", href: "/dashboard", icon: LayoutDashboard },
    { name: "Portfolio", href: "/dashboard/portfolio", icon: Wallet },
    { name: "Risk Analytics", href: "/dashboard/risk", icon: BarChart3 },
    { name: "AI Insights", href: "/dashboard/insights", icon: Cpu },
    { name: "Alerts Feed", href: "/dashboard/alerts", icon: AlertTriangle, badge: unreadAlerts },
    { name: "Settings", href: "/dashboard/settings", icon: Settings },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070b13] flex flex-col items-center justify-center gap-4">
        <Shield className="h-10 w-10 text-primary animate-pulse shadow-glow-cyan rounded-lg" />
        <p className="text-slate-400 text-sm font-mono tracking-wider">SECURE CONNECTION STARTING...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070b13] flex flex-col lg:flex-row">
      {/* Mobile Top Bar */}
      <header className="lg:hidden h-16 border-b border-white/5 bg-[#070b13]/90 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-40">
        <Link href="/dashboard" className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-primary" />
          <span className="font-extrabold text-white tracking-wider text-md">WEALTHGUARD</span>
        </Link>
        <div className="flex items-center gap-4">
          {unreadAlerts > 0 && (
            <Link href="/dashboard/alerts" className="relative p-1.5 text-slate-400 hover:text-white transition-colors">
              <Bell className="h-5 w-5 text-primary" />
              <span className="absolute -top-1 -right-1 bg-accent-danger text-[#070b13] text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                {unreadAlerts}
              </span>
            </Link>
          )}
          <button 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)} 
            className="p-1.5 border border-white/10 rounded-lg text-slate-400 hover:text-white"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 border-r border-white/5 bg-[#080d19]/80 backdrop-blur-md h-screen sticky top-0 shrink-0">
        <div className="h-20 px-6 flex items-center border-b border-white/5 gap-2">
          <div className="p-1.5 bg-gradient-to-tr from-primary to-secondary rounded-lg shadow-glow-cyan">
            <Shield className="h-5 w-5 text-[#070b13]" />
          </div>
          <span className="font-extrabold text-lg tracking-wider text-white">
            WEALTH<span className="text-primary font-light">GUARD</span>
          </span>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition-all group ${
                  isActive 
                    ? "bg-primary/10 text-primary border border-primary/20 shadow-glow-cyan" 
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <Icon className={`h-4 w-4 ${isActive ? "text-primary" : "text-slate-500 group-hover:text-slate-300"}`} />
                  <span>{item.name}</span>
                </div>
                {item.badge ? (
                  <span className="bg-accent-danger text-[#070b13] text-xs font-extrabold rounded-full px-2 py-0.5 min-w-5 text-center shadow-glow-red">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/5">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3.5 w-full px-4 py-3 text-sm font-semibold text-slate-500 hover:text-accent-danger hover:bg-accent-danger/5 rounded-xl transition-all"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-30 bg-[#070b13]/95 backdrop-blur-xl flex flex-col pt-20 px-6">
          <nav className="space-y-4">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-4 py-4 rounded-xl text-md font-bold transition-all ${
                    isActive 
                      ? "bg-primary/10 text-primary border border-primary/20" 
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <Icon className="h-5 w-5" />
                    <span>{item.name}</span>
                  </div>
                  {item.badge ? (
                    <span className="bg-accent-danger text-[#070b13] text-xs font-bold rounded-full px-2.5 py-0.5">
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                handleLogout();
              }}
              className="flex items-center gap-4 w-full px-4 py-4 text-md font-bold text-slate-500 hover:text-accent-danger"
            >
              <LogOut className="h-5 w-5" />
              <span>Sign Out</span>
            </button>
          </nav>
        </div>
      )}

      {/* Main Page Area */}
      <main className="flex-1 p-6 lg:p-10 max-w-7xl mx-auto w-full overflow-hidden">
        {children}
      </main>
    </div>
  );
}
