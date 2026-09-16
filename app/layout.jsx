/**
 * app/layout.jsx
 *
 * Root layout — shared by every page.
 * Sets up: font, Tailwind globals, and the Firebase Auth context provider.
 */

import { Geist } from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import "./globals.css";

const geist = Geist({ subsets: ["latin"] });

export const metadata = {
  title: "UrbanGaon Assist",
  description: "Internal HR & IT helpdesk assistant for UrbanGaon employees.",
  icons: {
    icon: "/urbangaon-icon.png",
    shortcut: "/urbangaon-icon.png",
    apple: "/urbangaon-icon.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${geist.className} antialiased bg-slate-50 text-slate-900`}>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
