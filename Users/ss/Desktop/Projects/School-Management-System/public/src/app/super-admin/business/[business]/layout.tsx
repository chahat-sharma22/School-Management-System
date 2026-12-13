"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";

interface BusinessLayoutProps {
  children: React.ReactNode;
}

export default function BusinessLayout({ children }: BusinessLayoutProps) {
  const params = useParams();
  const [businessName, setBusinessName] = useState<string>("");

  useEffect(() => {
    if (params.business) {
      // Convert slug back to readable business name
      const name = String(params.business).replace(/-/g, ' ');
      setBusinessName(name);
      
      // Store business context for sidebar and other components
      localStorage.setItem("currentBusiness", name);
      localStorage.setItem("isViewMode", "true");
      localStorage.setItem("viewRole", "school_admin");
      localStorage.setItem("role", "school_admin"); // Set role as school_admin for this session
    }
  }, [params.business]);

  return (
    <DashboardLayout 
      role="school_admin" 
      isViewMode={false}
      businessName={businessName}
    >
      {children}
    </DashboardLayout>
  );
}
