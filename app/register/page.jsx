"use client";

/**
 * app/register/page.jsx
 *
 * Registration screen — creates a new Firebase Auth account.
 * After creation, redirects user to /login to sign in normally.
 */

export const dynamic = "force-dynamic";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { Bot, UserPlus, Loader2, CheckCircle } from "lucide-react";
import Link from "next/link";

export default function RegisterPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [email, setEmail]               = useState("");
  const [password, setPassword]         = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError]               = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess]           = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace("/");
  }, [user, loading, router]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      
      // Save registration data to MongoDB
      if (userCredential?.user) {
        await fetch("/api/auth/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            uid: userCredential.user.uid,
            email: userCredential.user.email || email.trim(),
            event: "register",
          }),
        }).catch((err) => console.error("MongoDB register sync failed:", err));
      }

      setSuccess(true);
    } catch (err) {
      const friendly = {
        "auth/email-already-in-use":  "An account with this email already exists.",
        "auth/invalid-email":         "Please enter a valid email address.",
        "auth/weak-password":         "Password is too weak. Use at least 8 characters.",
        "auth/operation-not-allowed": "Email/password sign-in is not enabled. Contact your IT admin.",
      };
      setError(friendly[err.code] || "Registration failed. Please try again.");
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
          {success ? (
            <div className="flex flex-col items-center text-center gap-4 py-2">
              <div className="w-12 h-12 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center">
                <CheckCircle size={22} className="text-green-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-200">Account created!</p>
                <p className="text-xs text-gray-500 mt-1">You can now sign in with your credentials.</p>
              </div>
              <Link
                href="/login"
                className="w-full flex items-center justify-center rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium py-2.5 transition"
              >
                Go to sign in
              </Link>
            </div>
          ) : (
            <>
              <h2 className="text-sm font-medium text-gray-300 mb-6">Create your account</h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="reg-email" className="block text-xs font-medium text-gray-400 mb-1.5">
                    Email address
                  </label>
                  <input
                    id="reg-email"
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
                  <label htmlFor="reg-password" className="block text-xs font-medium text-gray-400 mb-1.5">
                    Password
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl bg-[#242424] border border-white/[0.08] px-3 py-2.5 text-sm text-gray-100 placeholder-gray-600 focus:outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30 transition"
                    placeholder="Minimum 8 characters"
                  />
                </div>

                <div>
                  <label htmlFor="confirm-password" className="block text-xs font-medium text-gray-400 mb-1.5">
                    Confirm password
                  </label>
                  <input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full rounded-xl bg-[#242424] border border-white/[0.08] px-3 py-2.5 text-sm text-gray-100 placeholder-gray-600 focus:outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30 transition"
                    placeholder="Re-enter your password"
                  />
                </div>

                {error && (
                  <p role="alert" className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2.5">
                    {error}
                  </p>
                )}

                <button
                  id="register-btn"
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 disabled:cursor-not-allowed text-white text-sm font-medium py-2.5 transition focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:ring-offset-2 focus:ring-offset-[#1a1a1a]"
                >
                  {isSubmitting
                    ? <><Loader2 size={15} className="animate-spin" /> Creating account…</>
                    : <><UserPlus size={15} /> Create account</>
                  }
                </button>
              </form>
            </>
          )}
        </div>

        <p className="text-center text-xs text-gray-600 mt-5">
          Already have an account?{" "}
          <Link href="/login" className="text-indigo-400 hover:text-indigo-300 transition">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
