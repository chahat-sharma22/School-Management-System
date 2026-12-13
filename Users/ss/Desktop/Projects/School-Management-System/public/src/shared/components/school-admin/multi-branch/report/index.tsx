"use client";

import React, { useState } from "react";
import ReportForm from "./ReportForm";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

export type ReportType = "dailyCollection" | "payroll" | "income" | "expense" | "userLog";

interface ReportItem {
  key: ReportType;
  label: string;
  icon: string;
  method: string;
}

const ReportsPage: React.FC = () => {
 const { t } = useTranslation();
 const actions = getModuleActions("Multi Branch", "Reports");

 const reportGroups: ReportItem[][] = [
  [
    ...(actions.includes("Daily Collection Report")
      ? [
          {
            key: "dailyCollection",
            label: t("reports.dailyCollection.label"),
            icon: "📉",
            method:
              "model.school.multi.branch.reports.get_daily_collection_report",
          } as const,
        ]
      : []),

    ...(actions.includes("Payroll Report")
      ? [
          {
            key: "payroll",
            label: t("reports.payroll.label"),
            icon: "💰",
            method:
              "model.school.multi.branch.reports.get_payroll_report",
          } as const,
        ]
      : []),

    ...(actions.includes("Income Report")
      ? [
          {
            key: "income",
            label: t("reports.income.label"),
            icon: "📈",
            method:
              "model.school.multi.branch.reports.get_income_report",
          } as const,
        ]
      : []),

    ...(actions.includes("Expense Report")
      ? [
          {
            key: "expense",
            label: t("reports.expense.label"),
            icon: "💸",
            method:
              "model.school.multi.branch.reports.get_expense_report",
          } as const,
        ]
      : []),
  ],
  [
    ...(actions.includes("User Log Report")
      ? [
          {
            key: "userLog",
            label: t("reports.userLog.label"),
            icon: "📝",
            method:
              "model.school.multi.branch.reports.get_user_log_report",
          } as const,
        ]
      : []),
  ],
];

  const [selectedReport, setSelectedReport] = useState<ReportType>("dailyCollection");

  const selectedReportData = reportGroups.flat().find((report) => report.key === selectedReport);
  const method = selectedReportData?.method || "";

  return (
    <div className="p-6 max-w-6xl mx-auto font-sans space-y-6">
      {/* Page Header */}
      <h2 className="text-2xl font-semibold text-gray-800">{t("reports.pageTitle")}</h2>

      {/* Reports Card Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
        {reportGroups.flat().map((report) => {
          const isSelected = selectedReport === report.key;

          return (
            <div
              key={report.key}
              onClick={() => setSelectedReport(report.key)}
              className={`cursor-pointer border rounded-lg p-5 flex flex-col items-center justify-center text-center shadow-sm transition-all duration-200
                ${
                  isSelected
                    ? "border-[#4E99AD] bg-[#4E99AD]/10 shadow-md scale-[1.02]"
                    : "border-gray-200 bg-white hover:shadow-md hover:scale-[1.01]"
                }`}
            >
              <div className="text-3xl mb-2">{report.icon}</div>
              <div className={`font-medium text-[15px] ${isSelected ? "text-[#4E99AD]" : "text-gray-700"}`}>
                {report.label}
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Report Form */}
      <ReportForm selectedReport={selectedReport} method={method} />
    </div>
  );
};

export default ReportsPage;
