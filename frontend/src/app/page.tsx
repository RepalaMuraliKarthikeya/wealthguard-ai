"use client";

import Link from "next/link";
import { Shield, TrendingUp, Cpu, BarChart3, ArrowRight, Activity, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-[#070b13]">
      {/* Header */}
      <header className="px-6 lg:px-12 h-20 flex items-center justify-between border-b border-white/5 backdrop-blur-md sticky top-0 z-50 bg-[#070b13]/85">
        <Link className="flex items-center justify-center gap-2 group" href="#">
          <div className="p-2 bg-gradient-to-tr from-primary to-secondary rounded-lg shadow-glow-cyan">
            <Shield className="h-6 w-6 text-[#070b13]" />
          </div>
          <span className="font-extrabold text-2xl tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400 font-sans">
            WEALTH<span className="text-primary font-light">GUARD</span> <span className="text-xs px-2 py-0.5 bg-primary/10 text-primary border border-primary/20 rounded font-mono">AI</span>
          </span>
        </Link>
        <nav className="flex gap-6">
          <Link href="/auth" className="px-5 py-2 text-sm font-semibold rounded-lg border border-white/10 hover:border-primary/50 text-slate-300 hover:text-white transition-all bg-white/5">
            Log In
          </Link>
          <Link href="/auth?signup=true" className="px-5 py-2 text-sm font-semibold rounded-lg bg-gradient-to-r from-primary to-primary-dark hover:shadow-glow-cyan text-slate-900 transition-all font-sans font-bold">
            Get Started
          </Link>
        </nav>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="w-full py-16 lg:py-28 px-6 lg:px-12 relative overflow-hidden flex flex-col items-center text-center">
          {/* Ambient Glows */}
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-4xl flex flex-col items-center"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/20 bg-primary/5 text-primary text-xs font-mono mb-6 uppercase tracking-widest">
              <Activity className="h-3 w-3 animate-pulse" /> Real-time Portfolio Diagnostics Active
            </div>
            
            <h1 className="text-5xl lg:text-7xl font-extrabold tracking-tight mb-8 leading-tight font-sans">
              Real-Time Portfolio Risk & <br />
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary via-cyan-300 to-secondary">
                Market Anomaly Detection
              </span>
            </h1>
            
            <p className="max-w-2xl text-slate-400 text-lg lg:text-xl mb-10 leading-relaxed">
              Protect your capital with production-grade AI risk metrics. Monitor stock assets, detect temporal sequential outliers using LSTM networks, and interpret model decisions with explainable SHAP dashboards.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center w-full max-w-md">
              <Link 
                href="/auth?signup=true" 
                className="flex-1 py-4 px-6 rounded-xl font-bold bg-gradient-to-r from-primary to-primary-dark hover:shadow-glow-cyan text-[#070b13] flex items-center justify-center gap-2 group transition-all"
              >
                Launch Platform <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link 
                href="/auth" 
                className="flex-1 py-4 px-6 rounded-xl font-semibold border border-white/10 hover:border-slate-700 bg-white/5 text-slate-300 hover:text-white flex items-center justify-center transition-all"
              >
                Sign In
              </Link>
            </div>
          </motion.div>

          {/* Grid Preview (Mockup Design) */}
          <div className="mt-16 w-full max-w-6xl relative">
            <div className="absolute inset-0 bg-gradient-to-t from-[#070b13] via-transparent to-transparent z-10" />
            <div className="border border-white/10 rounded-2xl overflow-hidden shadow-2xl bg-slate-900/50 backdrop-blur-xl p-2 md:p-4">
              <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4 px-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-accent-danger/70" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500/70" />
                  <div className="w-3 h-3 rounded-full bg-[#10b981]/70" />
                </div>
                <div className="text-xs text-slate-500 font-mono">wealthguard-dashboard-v1.0.0</div>
                <div className="w-6" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-5 rounded-xl bg-slate-950/60 border border-white/5 flex flex-col items-start text-left">
                  <div className="p-3 bg-primary/10 rounded-lg text-primary mb-4"><BarChart3 className="h-6 w-6" /></div>
                  <h3 className="font-semibold text-lg text-white mb-2">Real-Time Risk Engine</h3>
                  <p className="text-slate-400 text-sm">Calculates Value at Risk (VaR 95% / 99%), annualized portfolio volatility, Sharpe ratios, and drawdowns on overlapping asset return periods.</p>
                </div>
                <div className="p-5 rounded-xl bg-slate-950/60 border border-white/5 flex flex-col items-start text-left">
                  <div className="p-3 bg-secondary/10 rounded-lg text-secondary mb-4"><Cpu className="h-6 w-6" /></div>
                  <h3 className="font-semibold text-lg text-white mb-2">Hybrid Anomaly Model</h3>
                  <p className="text-slate-400 text-sm">Combines scikit-learn Isolation Forests with deep-learning LSTM models to classify temporal market movements, targeting over 92% precision.</p>
                </div>
                <div className="p-5 rounded-xl bg-slate-950/60 border border-white/5 flex flex-col items-start text-left">
                  <div className="p-3 bg-accent/10 rounded-lg text-accent mb-4"><Shield className="h-6 w-6" /></div>
                  <h3 className="font-semibold text-lg text-white mb-2">Explainable AI (SHAP)</h3>
                  <p className="text-slate-400 text-sm">Translates black-box ML outputs into transparent bar charts, explaining exactly how indicators like volume spikes or RSI affect risk ratings.</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="py-8 px-6 lg:px-12 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between text-slate-500 text-sm gap-4 bg-slate-950/40">
        <div>© 2026 WealthGuard AI Inc. All rights reserved.</div>
        <div className="flex gap-6">
          <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
          <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
          <a href="#" className="hover:text-white transition-colors">GitHub Repository</a>
        </div>
      </footer>
    </div>
  );
}
