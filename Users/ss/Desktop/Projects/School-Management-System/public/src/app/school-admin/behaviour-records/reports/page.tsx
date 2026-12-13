"use client";
import React, { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import StudentIncidentReport from "@/components/ui/StudentIncidentReport";
import StudentBehaviourReport from "@/components/ui/StudentBehaviourRankReport";
import StudentClassWiseRankReport from "@/components/ui/StudentClassWiseRankReport";
import StudentClassSectionWiseRanksReports from "@/components/ui/StudentClassSectionWiseRankReport";
import StudentHouseWiseRanksReports from "@/components/ui/StudentHouseWiseRankReport";
import IncidentWiseReport from "@/components/ui/IncidentWiseReport";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

export default function Reports() {
  const { t } = useTranslation();
  const [selectedReport, setSelectedReport] = useState<number>(1);
  const actions = getModuleActions("Behaviour Records", "Reports")

  const reports = [
    ...(actions?.includes("Student Incident Report")
      ? [
        {
          id: 1,
          title: t("behaviourRecords.reports.studentIncidentReport"),
          icon: "📊",
          component: StudentIncidentReport,
        },
      ]
      : []),
    ...(actions?.includes("Student Behaviour Rank Report")
      ?
      [
        {
          id: 2,
          title: t("behaviourRecords.reports.studentBehaviourRankReport"),
          icon: "📈",
          component: StudentBehaviourReport,
        },
      ] : []
    ),
    ...(actions?.includes("Class Wise Rank Report")
      ?
    [{
      id: 3,
      title: t("behaviourRecords.reports.classWiseRankReport"),
      icon: "🏫",
      component: StudentClassWiseRankReport,
    },]:[]
  ),
  ...(actions?.includes("Class Section Wise Rank Report")
      ?
    [{
      id: 4,
      title: t("behaviourRecords.reports.classSectionWiseRankReport"),
      icon: "📋",
      component: StudentClassSectionWiseRanksReports,
    },]:[]
  ),
  ...(actions?.includes("House Wise Rank Report")
      ?
    [{
      id: 5,
      title: t("behaviourRecords.reports.houseWiseRankReport"),
      icon: "🏠",
      component: StudentHouseWiseRanksReports,
    },]:[]
  ),
  ...(actions?.includes("Incident Wise Report")
      ?
    [{
      id: 6,
      title: t("behaviourRecords.reports.incidentWiseReport"),
      icon: "⚠️",
      component: IncidentWiseReport,
    },]:[]
  ),
  ];

  const handleReportClick = (reportId: number) => {
    setSelectedReport(reportId);
  };

  // Get the selected report data
  const selectedReportData = reports.find(
    (report) => report.id === selectedReport
  );
  const SelectedReportComponent = selectedReportData?.component;

  return (
    <div className="bg-white min-h-[calc(100vh-6rem)]">
      <div className="max-w-7xl mx-auto p-6">
        <h1 className="text-2xl font-semibold text-gray-800 mb-8">{t("behaviourRecords.reports.pageTitle")}</h1>

        {/* Reports Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {reports.map((report) => (
            <div
              key={report.id}
              onClick={() => handleReportClick(report.id)}
              className={`bg-white border rounded-lg p-6 hover:shadow-md transition-all duration-200 cursor-pointer group ${selectedReport === report.id
                  ? "border-[#4E99AD] bg-[#4E99AD]/10 shadow-md"
                  : "border-gray-200"
                }`}
            >
              <div className="flex items-center space-x-4">
                <div className="text-2xl">{report.icon}</div>
                <div className="flex-1">
                  <h3
                    className={`text-base font-medium transition-colors ${selectedReport === report.id
                        ? "text-[#4E99AD]"
                        : "text-gray-900 group-hover:text-[#4E99AD]"
                      }`}
                  >
                    {report.title}
                  </h3>
                </div>
                {selectedReport === report.id && (
                  <div className="text-[#4E99AD]">
                    <svg
                      className="w-5 h-5"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Selected Report Section */}
        {selectedReport && SelectedReportComponent && (
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
            <SelectedReportComponent />
          </div>
        )}
      </div>
    </div>
  );
}
