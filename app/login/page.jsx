"use client";

/**
 * app/login/page.jsx
 *
 * Login screen — email + password via Firebase Auth.
 * Accounts are provisioned manually in the Firebase Console.
 * No self-service sign-up link — users are directed to /register or IT admin.
 */

export const dynamic = "force-dynamic";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { Bot, LogIn, Loader2 } from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [email, setEmail]           = useState("");
  const [password, setPassword]     = useState("");
  const [error, setError]           = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace("/");
  }, [user, loading, router]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
      
      // Save login audit to MongoDB
      if (userCredential?.user) {
        await fetch("/api/auth/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            uid: userCredential.user.uid,
            email: userCredential.user.email || email.trim(),
            event: "login",
          }),
        }).catch((err) => console.error("MongoDB login sync failed:", err));
      }

      router.replace("/");
    } catch (err) {
      const friendly = {
        "auth/user-not-found":    "No account found with that email address.",
        "auth/wrong-password":    "Incorrect password. Please try again.",
        "auth/invalid-email":     "Please enter a valid email address.",
        "auth/invalid-credential":"Incorrect email or password. Please try again.",
        "auth/too-many-requests": "Too many failed attempts. Please wait and try again.",
      };
      setError(friendly[err.code] || "Sign-in failed. Please check your credentials.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (loading) return null;

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#111111] px-4">
      <div className="w-full max-w-sm">

        {/* Logo */}
        <div className="flex flex-col items-center mb-8 gap-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-900/40">
            <Bot size={24} className="text-white" />
          </div>
          <div className="text-center">
            <h1 className="text-xl font-semibold text-gray-100">UrbanGaon Assist</h1>
            <p className="text-xs text-gray-500 mt-1">HR & IT Helpdesk · Internal</p>
          </div>
        </div>

        {/* Card */}
        <div className="bg-[#1a1a1a] rounded-2xl border border-white/[0.08] p-8 shadow-xl">
          <h2 className="text-sm font-medium text-gray-300 mb-6">Sign in to your account</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-xs font-medium text-gray-400 mb-1.5">
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl bg-[#242424] border border-white/[0.08] px-3 py-2.5 text-sm text-gray-100 placeholder-gray-600 focus:outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30 transition"
                placeholder="you@urbangaon.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-medium text-gray-400 mb-1.5">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl bg-[#242424] border border-white/[0.08] px-3 py-2.5 text-sm text-gray-100 placeholder-gray-600 focus:outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30 transition"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2.5">
                {error}
              </p>
            )}

            <button
              id="sign-in-btn"
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 disabled:cursor-not-allowed text-white text-sm font-medium py-2.5 transition focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:ring-offset-2 focus:ring-offset-[#1a1a1a]"
            >
              {isSubmitting
                ? <><Loader2 size={15} className="animate-spin" /> Signing in…</>
                : <><LogIn size={15} /> Sign in</>
              }
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-gray-600 mt-5">
          No account?{" "}
          <Link href="/register" className="text-indigo-400 hover:text-indigo-300 transition">
            Create one
          </Link>
          {" "}· or contact your IT admin.
        </p>
      </div>
    </div>
  );
}
