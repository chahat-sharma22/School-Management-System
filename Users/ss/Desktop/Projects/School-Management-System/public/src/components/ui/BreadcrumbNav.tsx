"use client";

import { useRouter, usePathname } from "next/navigation";
import { getCurrentBusiness, isViewMode, clearBusinessContext, getCurrentRole } from "@/lib/utils";
import { ChevronRightIcon, HomeIcon } from "@heroicons/react/24/outline";

export default function BreadcrumbNav() {
  const router = useRouter();
  const pathname = usePathname();
  const currentBusiness = getCurrentBusiness();
  const viewMode = isViewMode();

  const handleBackToBusinesses = () => {
    clearBusinessContext();
    router.push("/super-admin/business");
  };

  const handleBackToSuperAdmin = () => {
    clearBusinessContext();
    router.push("/super-admin/dashboard");
  };

  // Don't show breadcrumbs for main super admin pages
  if (pathname === "/super-admin/business" || pathname === "/super-admin/dashboard") {
    return null;
  }

  // Show breadcrumbs for business view pages
  if (pathname.startsWith("/super-admin/business/") && currentBusiness) {
    const pathSegments = pathname.split("/").filter(Boolean);
    // const businessSlug = pathSegments[3]; // /super-admin/business/[business]/...
    const moduleName = pathSegments[4] as string || "dashboard";
    
    return (
      <nav className="flex items-center space-x-2 text-sm text-gray-600 mb-4">
        <button
          onClick={handleBackToSuperAdmin}
          className="flex items-center hover:text-blue-800 transition-colors"
        >
          <HomeIcon className="w-4 h-4 mr-1" />
          Super Admin
        </button>
        
        <ChevronRightIcon className="w-4 h-4" />
        
        <button
          onClick={handleBackToBusinesses}
          className="hover:text-blue-800 transition-colors"
        >
          Businesses
        </button>
        
        <ChevronRightIcon className="w-4 h-4" />
        
        <span className="text-blue-800 font-medium">
          {currentBusiness}
        </span>
        
        {moduleName !== "dashboard" && (
          <>
            <ChevronRightIcon className="w-4 h-4" />
            <span className="text-gray-900 capitalize">
              {moduleName.replace(/-/g, ' ')}
            </span>
          </>
        )}
        
        {viewMode && getCurrentRole() === "super_admin" && (
          <div className="ml-auto">
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
              View Mode
            </span>
          </div>
        )}
      </nav>
    );
  }

  // Show breadcrumbs for regular school admin pages
  if (pathname.startsWith("/school-admin/")) {
    const pathSegments = pathname.split("/").filter(Boolean);
    const moduleName = pathSegments[1] || "dashboard";
  
    return (
      <nav className="flex items-center space-x-2 text-sm text-gray-600 mb-4">
        <button
          onClick={() => router.push("/school-admin/dashboard")}
          className="flex items-center hover:text-blue-800 transition-colors"
        >
          <HomeIcon className="w-4 h-4 mr-1" />
          Dashboard
        </button>
        
        {moduleName !== "dashboard" && (
          <>
            <ChevronRightIcon className="w-4 h-4" />
            <span className="text-gray-900 capitalize">
              {moduleName.replace(/-/g, ' ')}
            </span>
          </>
        )}
      </nav>
    );
  }

  return null;
} 