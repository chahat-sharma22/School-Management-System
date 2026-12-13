"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import DynamicMonthCalendar from "@/components/ui/DynamicMonthCalendar";
import { Panel, Stat, ProgressRow, SlimSummary } from "@/components/ui/dashboard-widgets";
import { DailyBarChart, SessionLineChart, SemiCircularPieChart, generateIncomeData, generateExpenseData } from "@/components/ui/RechartsComponents";
import { useStaffDashboard } from "@/shared/hooks/useStaffDashboard";
import { TeacherDashboardData, DashboardData, ReceptionistDashboardData, LibrarianDashboardData } from "@/lib/api/dashboard";
import { useCurrencyStore } from "@/lib/store/currencyStore";
import { useTranslation } from "react-i18next";

export default function StaffDashboardPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const { loading, error, dashboardData, userRole } = useStaffDashboard();
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  const currencyCode = useCurrencyStore((s) => s.currencyCode) || "USD";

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

  // Type guard to check if it's regular dashboard data
  const isRegularDashboardData = (data: any): data is DashboardData => {
    return data && 'totals' in data && 'fees_overview' in data;
  };

  // Render different content based on staff role
  const renderAccountantDashboard = () => {
    if (!isRegularDashboardData(dashboardData)) {
      return (
        <div className="w-full flex items-center justify-center h-64">
          <p className="text-gray-600">{t("dashboard.invalidData")}</p>
        </div>
      );
    }

    return (
    <div className="w-full space-y-6">
      {/* Slim summaries row - Only specific widgets for accountant */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <SlimSummary 
          label={t("dashboard.widgets.feesAwaitingPayment")} 
          value={dashboardData.widgets.fees_awaiting_payment.count} 
          total={dashboardData.widgets.fees_awaiting_payment.total} 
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
      </div>

      {/* Charts grid - All four charts */}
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
            feesData={dashboardData.fees_collection_and_expenses_for_year?.map((item: any) => item.total_income) || []}
            expenseData={dashboardData.fees_collection_and_expenses_for_year?.map((item: any) => item.total_expense) || []}
            monthNames={dashboardData.fees_collection_and_expenses_for_year?.map((item: any) => item.month) || []}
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

      {/* Fees Overview Panel */}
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
      </div>

      {/* Small tiles - All tiles except Student Head Count */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-9 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-4">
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
          </div>
          {/* Calendar */}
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
  };

  // Teacher dashboard - Student present today, student today overview, student tile, and calendar
  const renderTeacherDashboard = () => {
    // Type guard to check if it's teacher dashboard data
    const isTeacherData = (data: any): data is TeacherDashboardData => {
      return data && 'teacher' in data && 'students_total' in data && 'upcoming_classes_count' in data;
    };

    if (!isTeacherData(dashboardData)) {
      return (
        <div className="w-full flex items-center justify-center h-64">
          <p className="text-gray-600">{t("dashboard.invalidTeacherData")}</p>
        </div>
      );
    }

    return (
    <div className="w-full space-y-6">
      {/* Slim summaries row - Only Student Present Today */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <SlimSummary 
          label={t("dashboard.widgets.studentPresentToday")} 
          value={dashboardData.widgets.student_present_today.present} 
          total={dashboardData.widgets.student_present_today.total} 
          color="#4E99AD" 
        />
      </div>

      {/* Student Today Attendance Overview Card */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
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

      {/* Small tiles and Calendar */}
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="cursor-pointer" onClick={() => router.push("/school-admin/student-information/student-details")}> 
              <Stat 
                label={t("dashboard.stats.students")} 
                value={dashboardData.students_total} 
              />
            </div>
          </div>
          {/* Calendar */}
          <DynamicMonthCalendar />
      </div>
    </div>
  );
  };

  // Receptionist dashboard - Converted leads, student present today, enquiry overview, student tile, and calendar
  const renderReceptionistDashboard = () => {
    // Type guard to check if it's receptionist dashboard data
    const isReceptionistData = (data: any): data is ReceptionistDashboardData => {
      return data && 'enquiry_overview' in data && 'widgets' in data && 'converted_leads' in data.widgets;
    };

    if (!isReceptionistData(dashboardData)) {
      return (
        <div className="w-full flex items-center justify-center h-64">
          <p className="text-gray-600">{t("dashboard.invalidReceptionistData")}</p>
        </div>
      );
    }

    return (
    <div className="w-full space-y-6">
      {/* Slim summaries row - Converted Leads and Student Present Today */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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
      </div>

      {/* Enquiry Overview Card */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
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
      </div>

      {/* Small tiles and Calendar */}
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="cursor-pointer" onClick={() => router.push("/school-admin/student-information/student-details")}> 
              <Stat 
                label={t("dashboard.stats.student")}  
                value={dashboardData.totals.students} 
              />
            </div>
          </div>
          {/* Calendar */}
          <DynamicMonthCalendar />
      </div>
    </div>
  );
  };

  // Librarian dashboard - Staff present today, student present today, library overview, student today overview, student tile, and calendar
  const renderLibrarianDashboard = () => {
    // Type guard to check if it's librarian dashboard data
    const isLibrarianData = (data: any): data is LibrarianDashboardData => {
      return data && 'library_overview' in data && 'headcounts' in data && 'attendance_today' in data;
    };

    if (!isLibrarianData(dashboardData)) {
      return (
        <div className="w-full flex items-center justify-center h-64">
          <p className="text-gray-600">{t("dashboard.invalidLibrarianData")}</p>
        </div>
      );
    }

    return (
    <div className="w-full space-y-6">
      {/* Slim summaries row - Staff and Student Present Today */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <SlimSummary 
          label={t("dashboard.widgets.staffPresentToday")} 
          value={dashboardData.widgets.staff_present_today.present} 
          total={dashboardData.widgets.staff_present_today.total} 
          color="#22c55e" 
        />
        <SlimSummary 
          label={t("dashboard.widgets.studentPresentToday")} 
          value={dashboardData.widgets.student_present_today.present} 
          total={dashboardData.widgets.student_present_today.total} 
          color="#4E99AD" 
        />
      </div>

      {/* Library Overview and Student Today Attendance Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <Panel title={t("dashboard.overview.libraryOverview")} >
          <ProgressRow 
            label={t("dashboard.overview.library.dueForReturn")} 
            value={dashboardData.library_overview.due_for_return} 
            total={dashboardData.library_overview.total_books} 
            color="#f59e0b" 
          />
          <ProgressRow 
            label={t("dashboard.overview.library.returned")} 
            value={dashboardData.library_overview.returned} 
            total={dashboardData.library_overview.total_books} 
            color="#16a34a" 
          />
          <ProgressRow 
            label={`{t("dashboard.overview.library.issuedOutOf")} ${dashboardData.library_overview.total_books}`} 
            value={dashboardData.library_overview.issued_out_of} 
            total={dashboardData.library_overview.total_books} 
            color="#4E99AD" 
          />
          <ProgressRow 
            label={`{t("dashboard.overview.library.availableOutOf")} ${dashboardData.library_overview.total_books}`} 
            value={dashboardData.library_overview.available_out_of} 
            total={dashboardData.library_overview.total_books} 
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

      {/* Small tiles and Calendar */}
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="cursor-pointer" onClick={() => router.push("/school-admin/student-information/student-details")}> 
            <Stat 
              label={t("dashboard.stats.students")}  
              value={dashboardData.totals.students} 
            />
          </div>
         
        </div>
        {/* Calendar */}
        <DynamicMonthCalendar />
      </div>
    </div>
    );
  };

  // Render appropriate dashboard based on user role
  switch (userRole) {
    case "teacher":
      return renderTeacherDashboard();
    case "accountant":
      return renderAccountantDashboard();
    case "librarian":
      return renderLibrarianDashboard();
    case "receptionist":
      return renderReceptionistDashboard();
    default:
      // Fallback to accountant dashboard for unknown staff roles
      return renderAccountantDashboard();
  }
}
