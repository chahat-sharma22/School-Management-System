import type { ReactNode } from "react";

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Provider from "./provider";
import AppShell from "@/components/layout/AppShell";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "@/lib/context/AuthContext";
import Script from "next/script";
import i18n from "../i18n/index";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "School Management System",
  description: "A comprehensive school management system"
};

export default function RootLayout({ children }: { children: ReactNode }): ReactNode {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Script src="https://cdn.ckeditor.com/4.22.1/full-all/ckeditor.js" strategy="beforeInteractive" />
        <Provider>{children}</Provider>
        {/* <Script
          src="https://cdn.ckeditor.com/4.25.1/full-all/ckeditor.js"
          strategy="beforeInteractive"
        /> */}

        {/* <AuthProvider>
          <Toaster position="top-center" />
          <AppShell>{children}</AppShell>
        </AuthProvider> */}
      </body>
    </html>
  );
}
