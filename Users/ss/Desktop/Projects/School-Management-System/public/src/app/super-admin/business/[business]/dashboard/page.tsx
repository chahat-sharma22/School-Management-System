"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Card from "@/components/ui/Card";

export default function BusinessDashboardPage() {
  const params = useParams();
  const [businessName, setBusinessName] = useState<string>("");
  const [dashboardData, setDashboardData] = useState({
    totalStudents: 0,
    totalTeachers: 0,
    totalClasses: 0,
    totalRevenue: 0,
  });

  useEffect(() => {
    if (params.business) {
      const name = String(params.business).replace(/-/g, ' ');
      setBusinessName(name);
      
      // Mock dashboard data - in real app, fetch from API
      setDashboardData({
        totalStudents: 1250,
        totalTeachers: 85,
        totalClasses: 45,
        totalRevenue: 2500000,
      });
    }
  }, [params.business]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">
          {businessName} Dashboard
        </h1>
        <div className="text-sm text-gray-500">
          View Mode - Read Only Access
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card title="Total Students" className="p-6">
          <div className="flex items-center">
            <div className="p-2 bg-[#4E99AD]/10 rounded-lg">
              <svg className="w-6 h-6 text-[#4E99AD]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Students</p>
              <p className="text-2xl font-semibold text-gray-900">{dashboardData.totalStudents}</p>
            </div>
          </div>
        </Card>

        <Card title="Total Teachers" className="p-6">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Teachers</p>
              <p className="text-2xl font-semibold text-gray-900">{dashboardData.totalTeachers}</p>
            </div>
          </div>
        </Card>

        <Card title="Total Classes" className="p-6">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Classes</p>
              <p className="text-2xl font-semibold text-gray-900">{dashboardData.totalClasses}</p>
            </div>
          </div>
        </Card>

        <Card title="Total Revenue" className="p-6">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Revenue</p>
              <p className="text-2xl font-semibold text-gray-900">
                ${dashboardData.totalRevenue.toLocaleString()}
              </p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Recent Activities" className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activities</h3>
          <div className="space-y-3">
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-[#4E99AD] rounded-full"></div>
              <span className="text-sm text-gray-600">New student registration</span>
              <span className="text-xs text-gray-400">2 hours ago</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-sm text-gray-600">Fee payment received</span>
              <span className="text-xs text-gray-400">4 hours ago</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
              <span className="text-sm text-gray-600">New teacher assigned</span>
              <span className="text-xs text-gray-400">6 hours ago</span>
            </div>
          </div>
        </Card>

        <Card title="Quick Actions" className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="space-y-2">
            <button 
              className="w-full text-left p-3 rounded-lg border border-gray-200 hover:bg-gray-50 text-sm text-gray-700"
              disabled
            >
              View Student Details
            </button>
            <button 
              className="w-full text-left p-3 rounded-lg border border-gray-200 hover:bg-gray-50 text-sm text-gray-700"
              disabled
            >
              View Teacher Directory
            </button>
            <button 
              className="w-full text-left p-3 rounded-lg border border-gray-200 hover:bg-gray-50 text-sm text-gray-700"
              disabled
            >
              View Financial Reports
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
} 