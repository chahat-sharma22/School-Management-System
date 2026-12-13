"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/context/AuthContext";
import DashboardAPI, { DashboardData, TeacherDashboardData, ReceptionistDashboardData, LibrarianDashboardData } from "@/lib/api/dashboard";

export function useStaffDashboard() {
  const { user } = useAuth();
  const productRole = typeof window !== "undefined" ? (localStorage.getItem("productRole") || "") : "";
  const roleName = (user?.["role."]?.name || productRole || "").toLowerCase();
  const userType = user?.user_type as string | undefined;

 

  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState<DashboardData | TeacherDashboardData | ReceptionistDashboardData | LibrarianDashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Determine user role for API and rendering
  const userRole = useMemo(() => {
    let computedRole;
    if (roleName === "teacher") {
      computedRole = "teacher";
    } else if (roleName === "accountant") {
      computedRole = "accountant";
    } else if (roleName === "librarian") {
      computedRole = "librarian";
    } else if (roleName === "receptionist") {
      computedRole = "receptionist";
    } else {
      computedRole = "accountant"; 
    }
    
  
    
    return computedRole;
  }, [userType, roleName]);

  useEffect(() => {
    let isMounted = true;

    async function loadDashboardData() {
      try {
        setLoading(true);
        setError(null);

        // Use appropriate API method based on role and user_type
        let data;
        if (roleName === "teacher") {
          data = await DashboardAPI.getTeacherOverview();
        } else if (roleName === "accountant") {
          data = await DashboardAPI.getAccountantOverview();
        } else if (roleName === "librarian") {
          data = await DashboardAPI.getLibrarianOverview();
        } else if (roleName === "receptionist") {
          data = await DashboardAPI.getReceptionistOverview();
        } else {
          // Fallback to school admin overview for unknown roles
          data = await DashboardAPI.getSchoolAdminOverview();
        }

        if (!isMounted) return;
        setDashboardData(data);
      } catch (err) {
        if (!isMounted) return;
        setError(err instanceof Error ? err.message : 'Failed to fetch dashboard data');
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadDashboardData();

    return () => {
      isMounted = false;
    };
  }, [userType, roleName]);

  return {
    loading,
    error,
    dashboardData,
    userRole,
    roleName,
    userType,
  } as const;
}
