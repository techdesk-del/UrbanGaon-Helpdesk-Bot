/**
 * context/AuthContext.jsx
 *
 * Provides the authenticated Firebase user to the entire component tree.
 * Listens to onAuthStateChanged so all components react instantly to
 * login / logout events without manual state threading.
 *
 * Usage:
 *   const { user, loading } = useAuth();
 */

"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";

const AuthContext = createContext({ user: null, loading: true });

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // auth is null when Firebase env vars haven't been configured yet.
    // In that case, immediately resolve to "unauthenticated" so the app
    // redirects to /login rather than crashing.
    if (!auth) {
      setUser(null);
      setLoading(false);
      return;
    }

    // Subscribe to Firebase auth state changes.
    // onAuthStateChanged returns an unsubscribe function — call it on cleanup.
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
