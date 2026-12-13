"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";

import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/sidebar/Sidebar";

export default function AppShell({ children }: { children: ReactNode }): ReactNode {
  const router = useRouter();
  const pathname = usePathname();

  const [isAuthChecked, setIsAuthChecked] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);

  // Sidebar state (shared between Header & Sidebar)
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const toggleSidebar = () => setIsSidebarOpen((prev) => !prev);

  useEffect(() => {
    const token = localStorage.getItem("authToken");

    const publicRoutes = ["/login", "/forget-password",pathname.startsWith("/FrontSite") ? pathname : "/FrontSite", pathname.startsWith("/share")];

    if (!token) {
      if (!publicRoutes.includes(pathname)) {
        router.replace("/login");
      }
      setIsAuthorized(false);
    } else {
      if (pathname === "/login" || pathname === "/forget-password") {
        router.replace("/super-admin/dashboard");
      }
      setIsAuthorized(true);
    }

    setIsAuthChecked(true);
  }, [pathname, router]);

  // Hide layout for login, forget-password, or share pages
  const hideLayout =
    pathname === "/login" ||
    pathname === "/forget-password" ||
    pathname === "/FrontSite" ||
    pathname.startsWith("/FrontSite") ||
    pathname.startsWith("/share");
  if (!isAuthChecked) {
    return null;
  }

  if (!isAuthorized && pathname !== "/login" && pathname !== "/forget-password" && pathname !== "/FrontSite" && !pathname.startsWith("/FrontSite")) {
    return null;
  }

  return (
    <div className="flex h-screen bg-[#f7f9fb]">
      {!hideLayout && <Sidebar isOpen={isSidebarOpen} toggleSidebar={toggleSidebar} />}
      <div
        style={{
          width: hideLayout
            ? "100%"
            : isSidebarOpen
            ? "calc(100% - 256px)"
            : "calc(100% - 64px)",
        }}
        className="flex-1 flex flex-col transition-all duration-300"
      >
        {!hideLayout && (
          <Header isSidebarOpen={isSidebarOpen} toggleSidebar={toggleSidebar} />
        )}
        <main className={`${hideLayout ? "flex-1 overflow-auto" : "flex-1 overflow-auto p-4"}`}>{children}</main>
      </div>
    </div>
  );
}
