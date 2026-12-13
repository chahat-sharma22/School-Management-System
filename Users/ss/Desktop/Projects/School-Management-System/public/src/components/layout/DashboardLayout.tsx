"use client";

import { ReactNode, useState } from 'react';
import Sidebar from './sidebar/Sidebar';
import Header from './Header';
import BreadcrumbNav from '../ui/BreadcrumbNav';

interface DashboardLayoutProps {
  children: ReactNode;
  role?: string;
  isViewMode?: boolean;
  businessName?: string;
}

const DashboardLayout = ({ 
  children, 
  role = "school_admin", 
  isViewMode = false,
  businessName = ""
}: DashboardLayoutProps) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const toggleSidebar = () => setIsSidebarOpen((prev) => !prev);

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar isViewMode={isViewMode} isOpen={isSidebarOpen} toggleSidebar={toggleSidebar} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header 
          isViewMode={isViewMode} 
          businessName={businessName}
          isSidebarOpen={isSidebarOpen}
          toggleSidebar={toggleSidebar}
        />
        <main className="flex-1 overflow-y-auto p-4">
          <BreadcrumbNav />
          {isViewMode && role === "super_admin" && (
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center gap-2">
                <span className="text-blue-800 font-medium">View Mode:</span>
                <span className="text-blue-800">
                  Viewing {businessName} as Super Admin (Read Only)
                </span>
              </div>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;