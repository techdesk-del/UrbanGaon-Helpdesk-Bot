/**
 * lib/firebase.js
 *
 * Initialises the Firebase app (client-side only) and exports the auth instance.
 * All config values come from NEXT_PUBLIC_ env vars — safe to include in client bundles.
 *
 * Firebase accounts are provisioned manually in the Firebase Console.
 * No self-service registration is enabled.
 *
 * Initialisation is guarded so this module can be safely imported in the
 * Next.js module graph without throwing during server-side builds when
 * NEXT_PUBLIC_FIREBASE_API_KEY has not yet been set.
 */

import { initializeApp, getApps } from "firebase/app";
import {
  initializeAuth,
  getAuth,
  browserLocalPersistence,
  browserSessionPersistence,
  indexedDBLocalPersistence,
  inMemoryPersistence,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Only initialise when we have a valid API key.
// During `next build` without env vars the module resolves to a no-op so the
// build succeeds; at runtime the real key is present and everything works.
let app = null;
let auth = null;

if (firebaseConfig.apiKey) {
  // Prevent re-initialisation on hot reloads.
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
  try {
    const persistenceList = [];
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        persistenceList.push(browserLocalPersistence);
      }
    } catch {
      // localStorage restricted/blocked in iframe
    }
    try {
      if (typeof window !== "undefined" && window.sessionStorage) {
        persistenceList.push(browserSessionPersistence);
      }
    } catch {
      // sessionStorage restricted/blocked in iframe
    }
    try {
      if (typeof window !== "undefined" && window.indexedDB) {
        persistenceList.push(indexedDBLocalPersistence);
      }
    } catch {
      // indexedDB restricted/blocked in iframe
    }
    persistenceList.push(inMemoryPersistence);

    auth = initializeAuth(app, {
      persistence: persistenceList,
    });
  } catch {
    auth = getAuth(app);
  }
}

export { auth };
