"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function DashboardRedirect() {
  const router = useRouter();

  useEffect(() => {
    try {
      
      
      const sessionId = localStorage.getItem("sessionId");
      if (!sessionId) {
        router.replace("/login");
        return;
      }

      const userRaw = localStorage.getItem("user");
      const productRole = localStorage.getItem("productRole");
    

      // Product roles go to super-admin dashboard
      if (productRole === "Product Super Admin" || productRole === "Product Admin") {
        router.replace("/super-admin/dashboard");
        return;
      }

      // Default for school tenants: route by user_type and role
      const user = userRaw ? JSON.parse(userRaw) : null;
      const userType = user?.user_type as string | undefined;
      const roleName = (user?.role?.name || productRole || "").toLowerCase();
      
      // DEBUG: Log user analysis
     
      
      if (userType === "SCHOOL_STUDENT" || userType === "SCHOOL_PARENT") {
        router.replace("/school-admin/dashboard/Student");
      } else if (userType === "SCHOOL_TEACHER" || ["accountant", "teacher", "receptionist", "librarian"].includes(roleName)) {
        router.replace("/school-admin/dashboard/Staff");
      } else {
        router.replace("/school-admin/dashboard/Admin");
      }
    } catch (error) {
      router.replace("/school-admin/dashboard/Admin");
    }
  }, [router]);

  return null;
} 


