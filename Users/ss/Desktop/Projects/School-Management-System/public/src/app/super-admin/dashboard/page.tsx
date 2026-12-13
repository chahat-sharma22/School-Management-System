"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/context/AuthContext";
import DashboardAPI, { DashboardData } from "@/lib/api/dashboard";
import DynamicMonthCalendar from "@/components/ui/DynamicMonthCalendar";
import { Panel, Stat, ProgressRow, ProgressRowWithPercentage, SlimSummary } from "@/components/ui/dashboard-widgets";
import { DailyBarChart, SessionLineChart, SemiCircularPieChart, generateIncomeData, generateExpenseData } from "@/components/ui/RechartsComponents";

export default function SuperAdminDashboard() {
  const router = useRouter();
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await DashboardAPI.getSuperAdminOverview();
        setDashboardData(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="w-full flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#4E99AD] mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full flex items-center justify-center h-64">
        <div className="text-center">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <p className="text-red-600 mb-2">Failed to load dashboard data</p>
          <p className="text-gray-600 text-sm">{error}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="mt-4 px-4 py-2 bg-[#4E99AD] text-white rounded hover:bg-[#4E99AD]"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="w-full flex items-center justify-center h-64">
        <p className="text-gray-600">No data available</p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Super Admin Dashboard
      </h1>
        <p className="text-gray-600">
          Overview of all school management activities and metrics
        </p>
      </div>

      {/* Slim summaries row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <SlimSummary 
          label="Fees Awaiting Payment" 
          value={dashboardData.widgets.fees_awaiting_payment.count} 
          total={dashboardData.widgets.fees_awaiting_payment.total} 
          color="#4E99AD" 
        />
        <SlimSummary 
          label="Converted Leads" 
          value={dashboardData.widgets.converted_leads.won} 
          total={dashboardData.widgets.converted_leads.total} 
          color="#4E99AD" 
        />
        <SlimSummary 
          label="Student Present Today" 
          value={dashboardData.widgets.student_present_today.present} 
          total={dashboardData.widgets.student_present_today.total} 
          color="#4E99AD" 
        />
        <SlimSummary 
          label="Staff Present Today" 
          value={dashboardData.widgets.staff_present_today.present} 
          total={dashboardData.widgets.staff_present_today.total} 
          color="#22c55e" 
        />
      </div>

      {/* Charts grid - 60/40 two-row layout */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-4">
        {/* Row 1 - Left (60%) */}
        <div className="lg:col-span-6">
          <DailyBarChart 
            title="Fees Collection & Expenses For October 2025" 
            feesData={dashboardData.fees_collection_and_expenses_for_month?.income ?? []} 
            expenseData={dashboardData.fees_collection_and_expenses_for_month?.expense ?? []}
            month="October"
            year={2025}
          />
        </div>
        {/* Row 1 - Right (40%) */}
        <div className="lg:col-span-4">
          <SemiCircularPieChart 
            title="Income - October 2025" 
            data={generateIncomeData(dashboardData.income_current_month)}
            colors={["#22c55e","#f59e0b","#4E99AD","#9ca3af","#7c3aed"]}
          />
        </div>
        {/* Row 2 - Left (60%) */}
        <div className="lg:col-span-6">
          <SessionLineChart 
            title="Fees Collection & Expenses For Session 2025-26" 
            feesData={dashboardData.fees_collection_and_expenses_for_year?.map(item => item.total_income) || []}
            expenseData={dashboardData.fees_collection_and_expenses_for_year?.map(item => item.total_expense) || []}
            monthNames={dashboardData.fees_collection_and_expenses_for_year?.map(item => item.month) || []}
            sessionYear="2025-26"
          />
        </div>
        {/* Row 2 - Right (40%) */}
        <div className="lg:col-span-4">
          <SemiCircularPieChart 
            title="Expense - October 2025" 
            data={generateExpenseData(dashboardData.expense_current_month)}
            colors={["#7c3aed","#4E99AD","#f59e0b","#64748b","#9ca3af"]}
          />
        </div>
      </div>
      
      {/* Detailed overviews */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <Panel title="Fees Overview">
          <ProgressRow 
            label="unpaid" 
            value={dashboardData.fees_overview.unpaid} 
            total={dashboardData.fees_overview.unpaid + dashboardData.fees_overview.partial + dashboardData.fees_overview.paid} 
            color="#4E99AD" 
          />
          <ProgressRow 
            label="partial" 
            value={dashboardData.fees_overview.partial} 
            total={dashboardData.fees_overview.unpaid + dashboardData.fees_overview.partial + dashboardData.fees_overview.paid} 
            color="#4E99AD" 
          />
          <ProgressRow 
            label="paid" 
            value={dashboardData.fees_overview.paid} 
            total={dashboardData.fees_overview.unpaid + dashboardData.fees_overview.partial + dashboardData.fees_overview.paid} 
            color="#16a34a" 
          />
        </Panel>
        <Panel title="Enquiry Overview">
          <ProgressRow 
            label="active" 
            value={dashboardData.enquiry_overview.active} 
            total={dashboardData.enquiry_overview.active + dashboardData.enquiry_overview.won + dashboardData.enquiry_overview.passive + dashboardData.enquiry_overview.lost + dashboardData.enquiry_overview.dead} 
            color="#4E99AD" 
          />
          <ProgressRow 
            label="won" 
            value={dashboardData.enquiry_overview.won} 
            total={dashboardData.enquiry_overview.active + dashboardData.enquiry_overview.won + dashboardData.enquiry_overview.passive + dashboardData.enquiry_overview.lost + dashboardData.enquiry_overview.dead} 
            color="#10b981" 
          />
          <ProgressRow 
            label="passive" 
            value={dashboardData.enquiry_overview.passive} 
            total={dashboardData.enquiry_overview.active + dashboardData.enquiry_overview.won + dashboardData.enquiry_overview.passive + dashboardData.enquiry_overview.lost + dashboardData.enquiry_overview.dead} 
            color="#a3a3a3" 
          />
          <ProgressRow 
            label="lost" 
            value={dashboardData.enquiry_overview.lost} 
            total={dashboardData.enquiry_overview.active + dashboardData.enquiry_overview.won + dashboardData.enquiry_overview.passive + dashboardData.enquiry_overview.lost + dashboardData.enquiry_overview.dead} 
            color="#ef4444" 
          />
          <ProgressRow 
            label="dead" 
            value={dashboardData.enquiry_overview.dead} 
            total={dashboardData.enquiry_overview.active + dashboardData.enquiry_overview.won + dashboardData.enquiry_overview.passive + dashboardData.enquiry_overview.lost + dashboardData.enquiry_overview.dead} 
            color="#9ca3af" 
          />
        </Panel>
        <Panel title="Library Overview">
          <ProgressRowWithPercentage 
            label="due for return" 
            value={dashboardData.library_overview.due_for_return} 
            percentage={dashboardData.library_overview.due_percentage} 
            color="#f59e0b" 
          />
          <ProgressRowWithPercentage 
            label="returned" 
            value={dashboardData.library_overview.returned} 
            percentage={dashboardData.library_overview.returned_percentage} 
            color="#16a34a" 
          />
          <ProgressRowWithPercentage 
            label={`issued out of ${dashboardData.library_overview.total_books}`} 
            value={dashboardData.library_overview.issued_out_of} 
            percentage={dashboardData.library_overview.issued_percentage} 
            color="#4E99AD" 
          />
          <ProgressRowWithPercentage 
            label={`available out of ${dashboardData.library_overview.total_books}`} 
            value={dashboardData.library_overview.available_out_of} 
            percentage={dashboardData.library_overview.available_percentage} 
            color="#334155" 
          />
        </Panel>
        <Panel title="Student Today Attendance">
          <ProgressRow 
            label="present" 
            value={dashboardData.attendance_today.present} 
            total={dashboardData.attendance_today.total} 
            color="#16a34a" 
          />
          <ProgressRow 
            label="late" 
            value={dashboardData.attendance_today.late} 
            total={dashboardData.attendance_today.total} 
            color="#f59e0b" 
          />
          <ProgressRow 
            label="absent" 
            value={dashboardData.attendance_today.absent} 
            total={dashboardData.attendance_today.total} 
            color="#ef4444" 
          />
          <ProgressRow 
            label="half day" 
            value={dashboardData.attendance_today.half_day} 
            total={dashboardData.attendance_today.total} 
            color="#4E99AD" 
          />
        </Panel>
      </div>


      {/* Metrics + Calendar left, Role cards right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-9 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            <div className="cursor-pointer" onClick={() => router.push("/school-admin/fees-details/collect-fees")}> 
              <Stat 
                label="Monthly Fees Collected" 
                value={`$${dashboardData.monthly_totals.fees_collection.toFixed(2)}`} 
              />
            </div>
            <div className="cursor-pointer" onClick={() => router.push("/school-admin/expenses/add-expense")}> 
              <Stat 
                label="Monthly Expenses" 
                value={`$${dashboardData.monthly_totals.expenses.toFixed(2)}`} 
              />
            </div>
            <div className="cursor-pointer" onClick={() => router.push("/school-admin/student-information/student-details")}> 
              <Stat 
                label="Students" 
                value={dashboardData.totals.students} 
              />
            </div>
            <div className="cursor-pointer" onClick={() => router.push("/school-admin/human-resource/staff-details")}> 
              <Stat 
                label="Staff" 
                value={dashboardData.totals.staff} 
              />
            </div>
          </div>
          <DynamicMonthCalendar />
        </div>
        <div className="lg:col-span-3 space-y-4">
          <h3 className="text-lg font-semibold text-gray-700 mb-4">Role Distribution</h3>
          <Stat label="IT Admin" value={dashboardData.total_it_admin ?? 0} />
          <Stat label="Teacher" value={dashboardData.total_teacher ?? 0} />
          <Stat label="Accountant" value={dashboardData.total_accountant ?? 0} />
          <Stat label="Librarian" value={dashboardData.total_librarian ?? 0} />
          <Stat label="Receptionist" value={dashboardData.total_receptionist ?? 0} />
          <Stat label="Super Admin" value={dashboardData.total_super_admin ?? 0} />
        </div>
      </div>
    </div>
  );
} 