"use client";

/**
 * app/login/page.jsx
 *
 * Enterprise Sign-In Portal — UrbanGaon Assist (Light Mode).
 *
 * Security Architecture:
 * - Direct authentication via Firebase Auth SDK.
 * - Self-service public registration is strictly disabled.
 * - Accounts are strictly provisioned by IT Administration.
 * - Automatically logs successful logins to MongoDB audit logs.
 */

export const dynamic = "force-dynamic";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { Bot, LogIn, Loader2, ShieldCheck, Lock } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [email, setEmail]               = useState("");
  const [password, setPassword]         = useState("");
  const [error, setError]               = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace("/");
  }, [user, loading, router]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email.trim().toLowerCase(),
        password
      );

      // Save immutable login audit log in MongoDB
      if (userCredential?.user) {
        await fetch("/api/auth/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            uid: userCredential.user.uid,
            email: userCredential.user.email || email.trim().toLowerCase(),
            event: "login",
          }),
        }).catch((err) => console.error("MongoDB login sync notice:", err));
      }

      router.replace("/");
    } catch (err) {
      const friendly = {
        "auth/user-not-found": "No account found with that email address.",
        "auth/wrong-password": "Incorrect password. Please try again.",
        "auth/invalid-email": "Please enter a valid email address.",
        "auth/invalid-credential": "Incorrect email or password. Please try again.",
        "auth/too-many-requests": "Too many failed attempts. Account temporarily locked for security.",
      };
      setError(friendly[err.code] || "Authentication failed. Please verify credentials.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-slate-50 via-slate-100 to-slate-200">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-500 font-medium">Initializing portal...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-slate-50 via-slate-100 to-slate-200 px-4">
      <div className="w-full max-w-sm">

        {/* Logo & Header */}
        <div className="flex flex-col items-center mb-8 gap-3">
          <div className="bg-white px-5 py-3 rounded-2xl shadow-md border border-slate-200/80 flex items-center justify-center">
            <img
              src="/urbangaon-logo.png"
              alt="UrbanGaon"
              className="h-11 w-auto object-contain"
            />
          </div>
          <div className="text-center">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/80 text-[11px] text-blue-700 font-semibold mb-1">
              Assist Helpdesk
            </div>
            <p className="text-xs text-slate-500 flex items-center justify-center gap-1.5 font-medium">
              <ShieldCheck size={14} className="text-blue-600" />
              Internal Company Helpdesk · Enterprise Portal
            </p>
          </div>
        </div>

        {/* Sign In Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 shadow-xl shadow-slate-200/60">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-sm font-semibold text-slate-800">
              Sign In to Your Account
            </h2>
            <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200/80 text-[11px] text-indigo-700 font-medium">
              <Lock size={11} />
              Protected
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Company Email Address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 transition"
                placeholder="admin@urbangaon.com"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 transition"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5 leading-relaxed font-medium"
              >
                {error}
              </p>
            )}

            <button
              id="sign-in-btn"
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 disabled:cursor-not-allowed text-white text-sm font-semibold py-2.5 transition focus:outline-none focus:ring-2 focus:ring-indigo-500/50 shadow-md shadow-indigo-600/20 active:scale-[0.98]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={15} className="animate-spin" /> Signing in…
                </>
              ) : (
                <>
                  <LogIn size={15} /> Sign In
                </>
              )}
            </button>
          </form>
        </div>

        {/* Security Notice Footer */}
        <div className="text-center text-xs text-slate-500 mt-6 leading-relaxed">
          <p className="font-semibold text-slate-600">Enterprise Access Only</p>
          <p className="text-slate-400 mt-0.5 text-[11px]">
            Public registration is disabled. Contact IT Administration for credentials.
          </p>
        </div>
      </div>
    </div>
  );
}
