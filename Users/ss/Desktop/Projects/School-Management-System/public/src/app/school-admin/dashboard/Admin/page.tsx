"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/context/AuthContext";
import DashboardAPI, { DashboardData } from "@/lib/api/dashboard";
import DynamicMonthCalendar from "@/components/ui/DynamicMonthCalendar";
import { Panel, Stat, ProgressRow, ProgressRowWithPercentage, SlimSummary } from "@/components/ui/dashboard-widgets";
import { DailyBarChart, SessionLineChart, SemiCircularPieChart, generateIncomeData, generateExpenseData } from "@/components/ui/RechartsComponents";
import { useCurrencyStore } from "@/lib/store/currencyStore";
import { useTranslation } from "react-i18next";

export default function DashboardPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user } = useAuth();
  const productRole = typeof window !== "undefined" ? (localStorage.getItem("productRole") || "") : "";
  const roleName = (user?.role?.name || productRole || "").toLowerCase();
  const isITAdmin = roleName === "it admin" || roleName === "product it admin" || roleName === "it_admin";
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  const currencyCode = useCurrencyStore((s) => s.currencyCode) || "USD";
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
          <p className="text-gray-600">{t("dashboard.loadingMessage")}</p>
      </div>
    </div>
  );
}

  if (error) {
  return (
      <div className="w-full flex items-center justify-center h-64">
        <div className="text-center">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <p className="text-red-600 mb-2">{t("dashboard.loadingError")}</p>
          <p className="text-gray-600 text-sm">{error}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="mt-4 px-4 py-2 bg-[#4E99AD] text-white rounded hover:bg-[#4E99AD]"
          >
            {t("dashboard.retry")}
          </button>
        </div>
      </div>
  );
}

  if (!dashboardData) {
  return (
      <div className="w-full flex items-center justify-center h-64">
        <p className="text-gray-600">{t("dashboard.noData")}</p>
    </div>
  );
}

  return (
    <div className="w-full space-y-6">
      {/* IMAGE 1: Slim summaries row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <SlimSummary 
          label={t("dashboard.widgets.feesAwaitingPayment")}
          value={dashboardData.widgets.fees_awaiting_payment.count} 
          total={dashboardData.widgets.fees_awaiting_payment.total} 
          color="#4E99AD" 
        />
        <SlimSummary 
          label={t("dashboard.widgets.convertedLeads")} 
          value={dashboardData.widgets.converted_leads.won} 
          total={dashboardData.widgets.converted_leads.total} 
          color="#4E99AD" 
        />
        <SlimSummary 
          label={t("dashboard.widgets.studentPresentToday")} 
          value={dashboardData.widgets.student_present_today.present} 
          total={dashboardData.widgets.student_present_today.total} 
          color="#4E99AD" 
        />
        <SlimSummary 
          label={t("dashboard.widgets.staffPresentToday")}
          value={dashboardData.widgets.staff_present_today.present} 
          total={dashboardData.widgets.staff_present_today.total} 
          color="#22c55e" 
        />
        {!isITAdmin && (
        <SlimSummary 
          label={t("dashboard.widgets.staffApprovedLeave")} 
          value={dashboardData.widgets.staff_approved_leaves?.approved ?? 0} 
          total={dashboardData.widgets.staff_approved_leaves?.total ?? dashboardData.totals.staff} 
          color="#10b981" 
        />)}
        {!isITAdmin && (
        <SlimSummary 
          label={t("dashboard.widgets.studentApprovedLeave")}
          value={dashboardData.widgets.student_approved_leaves?.approved ?? 0} 
          total={dashboardData.widgets.student_approved_leaves?.total ?? dashboardData.totals.students} 
          color="#8b5cf6" 
        />)}
      </div>

      {/* Charts grid - 60/40 two-row layout (matches reference) */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-4">
        {/* Row 1 - Left (60%) */}
        <div className="lg:col-span-6">
          <DailyBarChart 
            title={t("dashboard.charts.feesCollectionExpensesMonth")}
            feesData={dashboardData.fees_collection_and_expenses_for_month?.income ?? []} 
            expenseData={dashboardData.fees_collection_and_expenses_for_month?.expense ?? []}
            month="October"
            year={2025}
          />
        </div>
        {/* Row 1 - Right (40%) */}
        <div className="lg:col-span-4">
          <SemiCircularPieChart 
            title={t("dashboard.charts.incomeMonth")} 
            data={generateIncomeData(dashboardData.income_current_month)}
            colors={["#22c55e","#f59e0b","#4E99AD","#9ca3af","#7c3aed"]}
          />
        </div>
        {/* Row 2 - Left (60%) */}
        <div className="lg:col-span-6">
          <SessionLineChart 
            title={t("dashboard.charts.feesCollectionExpensesSession")} 
            feesData={dashboardData.fees_collection_and_expenses_for_year?.map(item => item.total_income) || []}
            expenseData={dashboardData.fees_collection_and_expenses_for_year?.map(item => item.total_expense) || []}
            monthNames={dashboardData.fees_collection_and_expenses_for_year?.map(item => item.month) || []}
            sessionYear="2025-26"
          />
        </div>
        {/* Row 2 - Right (40%) */}
        <div className="lg:col-span-4">
          <SemiCircularPieChart 
            title={t("dashboard.charts.expenseMonth")}
            data={generateExpenseData(dashboardData.expense_current_month)}
            colors={["#7c3aed","#4E99AD","#f59e0b","#64748b","#9ca3af"]}
          />
        </div>
      </div>

      {/* IMAGE 2: Detailed overviews */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <Panel title={t("dashboard.overview.feesOverview")}>
          <ProgressRow 
            label={t("dashboard.overview.fees.unpaid")} 
            value={dashboardData.fees_overview.unpaid} 
            total={dashboardData.fees_overview.unpaid + dashboardData.fees_overview.partial + dashboardData.fees_overview.paid} 
            color="#4E99AD" 
          />
          <ProgressRow 
            label={t("dashboard.overview.fees.partial")} 
            value={dashboardData.fees_overview.partial} 
            total={dashboardData.fees_overview.unpaid + dashboardData.fees_overview.partial + dashboardData.fees_overview.paid} 
            color="#4E99AD" 
          />
          <ProgressRow 
            label={t("dashboard.overview.fees.paid")}  
            value={dashboardData.fees_overview.paid} 
            total={dashboardData.fees_overview.unpaid + dashboardData.fees_overview.partial + dashboardData.fees_overview.paid} 
            color="#16a34a" 
          />
        </Panel>
        <Panel title={t("dashboard.overview.enquiryOverview")}>
          <ProgressRow 
            label={t("dashboard.overview.enquiry.active")} 
            value={dashboardData.enquiry_overview.active} 
            total={dashboardData.enquiry_overview.active + dashboardData.enquiry_overview.won + dashboardData.enquiry_overview.passive + dashboardData.enquiry_overview.lost + dashboardData.enquiry_overview.dead} 
            color="#4E99AD" 
          />
          <ProgressRow 
            label={t("dashboard.overview.enquiry.won")}
            value={dashboardData.enquiry_overview.won} 
            total={dashboardData.enquiry_overview.active + dashboardData.enquiry_overview.won + dashboardData.enquiry_overview.passive + dashboardData.enquiry_overview.lost + dashboardData.enquiry_overview.dead} 
            color="#10b981" 
          />
          <ProgressRow 
            label={t("dashboard.overview.enquiry.passive")} 
            value={dashboardData.enquiry_overview.passive} 
            total={dashboardData.enquiry_overview.active + dashboardData.enquiry_overview.won + dashboardData.enquiry_overview.passive + dashboardData.enquiry_overview.lost + dashboardData.enquiry_overview.dead} 
            color="#a3a3a3" 
          />
          <ProgressRow 
            label={t("dashboard.overview.enquiry.lost")} 
            value={dashboardData.enquiry_overview.lost} 
            total={dashboardData.enquiry_overview.active + dashboardData.enquiry_overview.won + dashboardData.enquiry_overview.passive + dashboardData.enquiry_overview.lost + dashboardData.enquiry_overview.dead} 
            color="#ef4444" 
          />
          <ProgressRow 
            label={t("dashboard.overview.enquiry.dead")} 
            value={dashboardData.enquiry_overview.dead} 
            total={dashboardData.enquiry_overview.active + dashboardData.enquiry_overview.won + dashboardData.enquiry_overview.passive + dashboardData.enquiry_overview.lost + dashboardData.enquiry_overview.dead} 
            color="#9ca3af" 
          />
        </Panel>
        <Panel title={t("dashboard.overview.libraryOverview")}>
          <ProgressRowWithPercentage 
            label={t("dashboard.overview.library.dueForReturn")} 
            value={dashboardData.library_overview.due_for_return} 
            percentage={dashboardData.library_overview.due_percentage} 
            color="#f59e0b" 
          />
          <ProgressRowWithPercentage 
            label={t("dashboard.overview.library.returned")}
            value={dashboardData.library_overview.returned} 
            percentage={dashboardData.library_overview.returned_percentage} 
            color="#16a34a" 
          />
          <ProgressRowWithPercentage 
            label={`${t("dashboard.overview.library.issuedOutOf")} ${dashboardData.library_overview.total_books}`} 
            value={dashboardData.library_overview.issued_out_of} 
            percentage={dashboardData.library_overview.issued_percentage} 
            color="#4E99AD" 
          />
          <ProgressRowWithPercentage 
            label={`${t("dashboard.overview.library.availableOutOf")} ${dashboardData.library_overview.total_books}`} 
            value={dashboardData.library_overview.available_out_of} 
            percentage={dashboardData.library_overview.available_percentage} 
            color="#334155" 
          />
        </Panel>
        <Panel title={t("dashboard.overview.attendanceOverview")}>
          <ProgressRow 
            label={t("dashboard.overview.attendance.present")} 
            value={dashboardData.attendance_today.present} 
            total={dashboardData.attendance_today.total} 
            color="#16a34a" 
          />
          <ProgressRow 
            label={t("dashboard.overview.attendance.late")} 
            value={dashboardData.attendance_today.late} 
            total={dashboardData.attendance_today.total} 
            color="#f59e0b" 
          />
          <ProgressRow 
            label={t("dashboard.overview.attendance.absent")} 
            value={dashboardData.attendance_today.absent} 
            total={dashboardData.attendance_today.total} 
            color="#ef4444" 
          />
          <ProgressRow 
            label={t("dashboard.overview.attendance.halfDay")}
            value={dashboardData.attendance_today.half_day} 
            total={dashboardData.attendance_today.total} 
            color="#4E99AD" 
          />
        </Panel>
      </div>


      {/* IMAGE 2: Metrics + Calendar left, Role cards right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-9 space-y-4">
          <div className={`grid grid-cols-2 sm:grid-cols-3 ${isITAdmin ? 'lg:grid-cols-3' : 'lg:grid-cols-4'} gap-4`}>
            <div className="cursor-pointer" onClick={() => router.push("/school-admin/fees-details/collect-fees")}> 
              <Stat 
                label={t("dashboard.stats.monthlyFeesCollected")} 
                value={`${currencySymbol}${dashboardData.monthly_totals.fees_collection.toFixed(2)}`} 
              />
            </div>
            <div className="cursor-pointer" onClick={() => router.push("/school-admin/expenses/add-expense")}> 
              <Stat 
                label={t("dashboard.stats.monthlyExpenses")} 
                value={`${currencySymbol}${dashboardData.monthly_totals.expenses.toFixed(2)}`} 
              />
            </div>
            <div className="cursor-pointer" onClick={() => router.push("/school-admin/student-information/student-details")}> 
              <Stat 
                label={t("dashboard.stats.student")}
                value={dashboardData.totals.students} 
              />
            </div>
            {!isITAdmin && (
              <div className="cursor-pointer" onClick={() => router.push("/school-admin/student-information/student-details")}>
                <Stat 
                  label={t("dashboard.stats.studentHeadCount")} 
                  value={dashboardData.totals.student_head_count ?? dashboardData.totals.students} 
                />
              </div>
            )}
          </div>
          <DynamicMonthCalendar />
          <div className="h-1" />
          </div>
        <div className="lg:col-span-3 space-y-4">
          <Stat label={t("dashboard.stats.admin")} value={dashboardData.total_it_admin ?? 0} />
          <Stat label={t("dashboard.stats.teacher")} value={dashboardData.total_teacher ?? 0} />
          <Stat label={t("dashboard.stats.accountant")} value={dashboardData.total_accountant ?? 0} />
          <Stat label={t("dashboard.stats.librarian")} value={dashboardData.total_librarian ?? 0} />
          <Stat label={t("dashboard.stats.receptionist")} value={dashboardData.total_receptionist ?? 0} />
          <Stat label={t("dashboard.stats.superAdmin")} value={dashboardData.total_super_admin ?? 0} />
        </div>
      </div>
    </div>
  );
}
