"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sessionId = localStorage.getItem("sessionId");
      const role = localStorage.getItem("productRole");
      if (sessionId) {
        if (role === "Product Super Admin" || role === "Product Admin") {
          router.replace("/super-admin/dashboard");
        } else if(role === "Super Admin") {
          router.replace("/school-admin/dashboard");
        } else {
          router.replace("/login");
        }
      } else {
        router.replace("/login");
      }
    }
  }, [router]);

  return null;
}