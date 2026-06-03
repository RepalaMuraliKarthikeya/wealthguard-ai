"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Shield, Mail, Lock, User, Loader2, AlertCircle } from "lucide-react";
import api from "@/lib/api";

function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    // Read query param to set mode
    if (searchParams.get("signup") === "true") {
      setIsSignUp(true);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      if (isSignUp) {
        await api.register(email, password, fullName);
        setSuccess("Account created successfully! Please sign in below.");
        setIsSignUp(false);
        setPassword("");
      } else {
        await api.login(email, password);
        router.push("/dashboard");
      }
    } catch (err: any) {
      setError(err.message || "An authentication error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md p-8 glass-panel border border-white/10 shadow-glow-cyan bg-slate-900/60 backdrop-blur-xl relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-primary to-secondary" />
      
      <div className="flex flex-col items-center justify-center mb-8">
        <div className="p-3 bg-gradient-to-tr from-primary to-secondary rounded-xl mb-3 shadow-glow-cyan">
          <Shield className="h-7 w-7 text-slate-900" />
        </div>
        <h2 className="text-2xl font-bold text-white tracking-wide">
          {isSignUp ? "Create Your Account" : "Access WealthGuard AI"}
        </h2>
        <p className="text-slate-400 text-sm mt-1">
          {isSignUp ? "Enter details to register" : "Enter credentials to sign in"}
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg border border-accent-danger/20 bg-accent-danger/5 text-accent-danger text-sm flex items-center gap-2 mb-6">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3 rounded-lg border border-secondary/20 bg-secondary/5 text-secondary text-sm flex items-center gap-2 mb-6">
          <Shield className="h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {isSignUp && (
          <div>
            <label className="block text-slate-300 text-sm font-semibold mb-2">Full Name</label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <input
                type="text"
                required
                placeholder="John Doe"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-slate-950/60 border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl outline-none text-white text-sm transition-colors"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-slate-300 text-sm font-semibold mb-2">Email Address</label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              type="email"
              required
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-950/60 border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl outline-none text-white text-sm transition-colors"
            />
          </div>
        </div>

        <div>
          <label className="block text-slate-300 text-sm font-semibold mb-2">Password</label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-950/60 border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl outline-none text-white text-sm transition-colors"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 px-4 rounded-xl font-bold bg-gradient-to-r from-primary to-primary-dark hover:shadow-glow-cyan text-slate-900 transition-all flex items-center justify-center gap-2"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isSignUp ? (
            "Create Account"
          ) : (
            "Sign In"
          )}
        </button>
      </form>

      <div className="text-center mt-6 text-sm text-slate-400">
        {isSignUp ? (
          <>
            Already have an account?{" "}
            <button
              onClick={() => {
                setIsSignUp(false);
                setError("");
              }}
              className="text-primary hover:underline font-semibold"
            >
              Sign In
            </button>
          </>
        ) : (
          <>
            Don&apos;t have an account?{" "}
            <button
              onClick={() => {
                setIsSignUp(true);
                setError("");
              }}
              className="text-primary hover:underline font-semibold"
            >
              Sign Up
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <div className="min-h-screen bg-[#070b13] flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background glow effects */}
      <div className="absolute top-1/4 left-1/4 w-[300px] h-[300px] bg-primary/10 rounded-full blur-[80px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[300px] h-[300px] bg-secondary/5 rounded-full blur-[80px] pointer-events-none" />
      
      <Link href="/" className="flex items-center gap-2 mb-8 group">
        <Shield className="h-6 w-6 text-primary group-hover:scale-110 transition-transform" />
        <span className="font-extrabold text-xl tracking-wider text-white">
          WEALTH<span className="text-primary font-light">GUARD</span>
        </span>
      </Link>

      <Suspense fallback={
        <div className="flex items-center justify-center p-8 glass-panel w-full max-w-md h-[400px]">
          <Loader2 className="h-8 w-8 text-primary animate-spin" />
        </div>
      }>
        <AuthForm />
      </Suspense>
    </div>
  );
}
