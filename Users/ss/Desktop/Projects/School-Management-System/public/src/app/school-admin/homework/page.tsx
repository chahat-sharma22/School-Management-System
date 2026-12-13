"use client";

import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";

import { useRouter } from "next/navigation";

import EvaluateHomeworkModal from "@/components/forms/EvaluateHomeworkModal";
import Button from "@/components/ui/Button";
import DeleteConfirmationModal from "@/components/ui/ConfirmModal";
import Toast from "@/components/ui/Toast";
import { fetchHomework } from "@/lib/api/homework";
import type { TransformedHomeworkData } from "@/lib/api/homework";
import { useTranslation } from "react-i18next";

const HomeworkPage = () => {
  const { t } = useTranslation();
  const [deleteModalOpen, setDeleteModalOpen] = useState<boolean>(false);
  const [homeworkToDelete, setHomeworkToDelete] = useState<number | null>(null);
  const [data, setData] = useState<TransformedHomeworkData[]>([]);
  const [evaluateModalOpen, setEvaluateModalOpen] = useState(false);
  const [selectedHomeworkId, setSelectedHomeworkId] = useState<number | null>(null);
  const openEvaluateModal = (homeworkId: number): void => {
    setSelectedHomeworkId(homeworkId);
    setEvaluateModalOpen(true);
  };
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"upcoming" | "closed">("upcoming");
  const router = useRouter();

  useEffect(() => {
    loadHomework();
  }, []);

  const loadHomework = async (): Promise<void> => {
    setLoading(true);
    try {
      const homeworkData = await fetchHomework();
      setData(homeworkData || []);
    } catch (error) {
      console.error("Failed to load homework:", error);
      toast.custom((t) => (
        <Toast type="error" message="Failed to load homework data" onClose={() => toast.dismiss(t.id)} />
      ));
    } finally {
      setLoading(false);
    }
  };

  // Filter data based on active tab
  const filteredData = data.filter((item) => {
    const today = new Date().toISOString().split("T")[0];
    const submissionDate = new Date(item.submissionDate).toISOString().split("T")[0];

    if (activeTab === "upcoming") {
      return submissionDate >= today;
    } else {
      return submissionDate < today;
    }
  });

  // Delete handler: show confirmation modal first
  const handleDeleteClick = (homeworkId: number): void => {
    setHomeworkToDelete(homeworkId);
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async (): Promise<void> => {
    if (!homeworkToDelete) return;
    try {
      // You should import and use your deleteHomework API here
      // await deleteHomework(homeworkToDelete);
      // For now, just simulate:
      await new Promise((res) => setTimeout(res, 500));
      toast.custom((to) => (
        <Toast type="success" message={t("homework.toastSuccessMessage")} onClose={() => toast.dismiss(to.id)} />
      ));
      setDeleteModalOpen(false);
      setHomeworkToDelete(null);
      loadHomework();
    } catch (error) {
      let errorMessage = "Failed to delete homework";
      if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
        errorMessage = error.message;
      }
      toast.custom((to) => <Toast type="error" message={errorMessage} onClose={() => toast.dismiss(to.id)} />);
    }
  };

  return (
    <div className="max-w-screen-2xl w-full mx-auto p-2 sm:p-4 md:p-6 lg:p-8 !pt-0">
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-2 sm:p-4 md:p-6 lg:p-8 w-full">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-800">{t("homework.title")}</h1>
            <p className="text-gray-600 mt-1">{t("homework.subTitle")}</p>
          </div>
          <Button
            variant="contained"
            bgColor="bg-[#4E99AD]"
            textColor="text-white"
            className="h-10 md:h-12 px-5 w-full md:w-auto"
            onClick={() => router.push("/school-admin/homework/add-homework")}
          >
            <span className="inline-flex items-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 mr-1"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              {t("homework.addHomeworkButton")}
            </span>
          </Button>
        </div>

        {/* Tabs */}
        <div className="mb-6">
          <div className="flex flex-wrap gap-4 overflow-x-auto">
            <button
              className={`pb-2 font-semibold whitespace-nowrap ${
                activeTab === "upcoming"
                  ? "border-b-2 border-[#4E99AD] text-[#4E99AD]"
                  : "text-gray-500 hover:text-gray-700"
              }`}
              onClick={() => setActiveTab("upcoming")}
            >
              {t("homework.upcomingHomeworkTab")}
            </button>
            <button
              className={`pb-2 whitespace-nowrap ${
                activeTab === "closed"
                  ? "border-b-2 border-[#4E99AD] font-semibold text-[#4E99AD]"
                  : "text-gray-500 hover:text-gray-700"
              }`}
              onClick={() => setActiveTab("closed")}
            >
              {t("homework.closedHomeworkTab")}
            </button>
          </div>
          <hr className="border-gray-200 mt-1" />
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-xs sm:text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-3 text-left font-medium tracking-wide uppercase text-gray-700">{t("homework.tableHeaderClass")}</th>
                <th className="px-3 py-3 text-left font-medium tracking-wide uppercase text-gray-700">{t("homework.tableHeaderSection")}</th>
                <th
                  className="hidden md:table-cell px-3 py-3 text-left font-medium 
                  tracking-wide uppercase text-gray-700"
                >
                  {t("homework.tableHeaderSubjectGroup")}
                </th>
                <th className="px-3 py-3 text-left font-medium tracking-wide uppercase text-gray-700">{t("homework.tableHeaderSubject")}</th>
                <th
                  className="hidden lg:table-cell px-3 py-3 text-left font-medium 
                  tracking-wide uppercase text-gray-700"
                >
                  {t("homework.tableHeaderHomeworkDate")}
                </th>
                <th
                  className="hidden lg:table-cell px-3 py-3 text-left 
                  font-medium
                  tracking-wide uppercase text-gray-700"
                >
                  {t("homework.tableHeaderSubmissionDate")}
                </th>
                <th
                  className="hidden xl:table-cell px-3 py-3 text-left 
                  font-medium
                  tracking-wide uppercase text-gray-700"
                >
                  {t("homework.tableHeaderEvaluationDate")}
                </th>
                <th
                  className="hidden xl:table-cell px-3 py-3 text-left font-medium 
                 tracking-wide uppercase text-gray-700"
                >
                  {t("homework.tableHeaderCreatedBy")}
                </th>
                <th className="px-3 py-3 text-left font-medium tracking-wide uppercase text-gray-700">{t("homework.tableHeaderAction")}</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={9} className="text-center py-12">
                    <div className="flex flex-col items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#4E99AD] mb-2" />
                      <span className="text-gray-500">{t("homework.loadingMessage")}</span>
                    </div>
                  </td>
                </tr>
              ) : filteredData.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-12">
                    <div className="flex flex-col items-center justify-center">
                      <svg
                        width="60"
                        height="60"
                        fill="none"
                        viewBox="0 0 24 24"
                        className="mb-2 mx-auto text-gray-300"
                      >
                        <rect x="3" y="6" width="18" height="13" rx="2" fill="currentColor" />
                        <rect x="7" y="10" width="10" height="1.5" rx="0.75" fill="#fff" />
                        <rect x="7" y="13" width="6" height="1.5" rx="0.75" fill="#fff" />
                      </svg>
                      <span className="text-gray-400 mb-2">No {activeTab} homework found</span>
                      <div className="text-[#4E99AD] text-sm">
                        {t("homework.emptyMessage")}
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredData.map((row, index) => (
                  <tr key={row.id} className={index % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                    <td className="px-3 py-3 text-sm font-medium text-gray-900">{row.class}</td>
                    <td className="px-3 py-3 text-sm text-gray-500">{row.section}</td>
                    <td className="hidden md:table-cell px-3 py-3 text-sm text-gray-500">{row.subjectGroup}</td>
                    <td className="px-3 py-3 text-sm text-gray-500">{row.subject}</td>
                    <td className="hidden lg:table-cell px-3 py-3 text-sm text-gray-500">{row.homeworkDate}</td>
                    <td className="hidden lg:table-cell px-3 py-3 text-sm text-gray-500">{row.submissionDate}</td>
                    <td className="hidden xl:table-cell px-3 py-3 text-sm text-gray-500">
                      {row.evaluationDate || "-"}
                    </td>
                    <td className="hidden xl:table-cell px-3 py-3 text-sm text-gray-500">{row.createdBy}</td>
                    <td className="px-3 py-3 text-sm">
                      <div className="flex gap-1">
                        <Button
                          size="small"
                          variant="outlined"
                          className="text-xs px-2 py-1 border-[#4E99AD] text-[#4E99AD] hover:bg-[#4E99AD]/10"
                        >
                          {t("homework.viewButton")}
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          className="text-xs px-2 py-1 border-gray-300 text-gray-600 hover:bg-gray-50"
                        >
                          {t("homework.editButton")}
                        </Button>
                        <button
                          type="button"
                          title="Evaluate"
                          className="p-1 text-green-600 hover:text-green-800"
                          onClick={() => {
                            alert("clicked");
                            openEvaluateModal(row.id);
                          }}
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-5 w-5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M9 12l2 2l4-4m6 2a9 9 0 11-18 0a9 9 0 0118 0z"
                            />
                          </svg>
                        </button>
                        <Button
                          size="small"
                          variant="outlined"
                          className="text-xs px-2 py-1 border-red-300 text-red-600 hover:bg-red-50"
                          onClick={() => handleDeleteClick(row.id)}
                        >
                          {t("homework.deleteButton")}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {/* Removed debug button. Only table Evaluate icon triggers modal. */}
        {/* ...existing table code remains below, but focus is on the debug button above... */}

        {/* Pagination */}
        {filteredData.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 bg-white border-t border-gray-200 sm:px-6">
            <div className="flex justify-between flex-1 sm:hidden">
              <button
                className="relative inline-flex items-center px-4 py-2 text-sm font-medium 
                text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                {t("homework.paginationPrevious")}
              </button>
              <button
                className="relative inline-flex items-center px-4 py-2 ml-3 text-sm font-medium 
                text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                {t("homework.paginationNext")}
              </button>
            </div>
            <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-700">
                  {t("homework.paginationShowing")} <span className="font-medium">1</span> {t("homework.paginationTo")}{" "}
                  <span className="font-medium">{filteredData.length}</span> {t("homework.paginationOf")}{" "}
                  <span className="font-medium">{filteredData.length}</span> {t("homework.paginationResults")}
                </p>
              </div>
              <div>
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                  <button
                    className="relative inline-flex items-center px-2 py-2 text-sm font-medium 
                    text-gray-500 bg-white border border-gray-300 rounded-l-md hover:bg-gray-50"
                  >
                    {t("homework.paginationPrevious")}
                  </button>
                  <button
                    className="relative inline-flex items-center px-4 py-2 text-sm font-medium 
                    text-white bg-[#4E99AD] border border-[#4E99AD]"
                  >
                    1
                  </button>
                  <button
                    className="relative inline-flex items-center px-2 py-2 text-sm font-medium text-gray-500 
                    bg-white border border-gray-300 rounded-r-md hover:bg-gray-50"
                  >
                    {t("homework.paginationNext")}
                  </button>
                </nav>
              </div>
            </div>
          </div>
        )}
      </div>
      {/* Evaluate Homework Modal (rendered once at root) */}
      <EvaluateHomeworkModal
        isOpen={evaluateModalOpen}
        onClose={() => setEvaluateModalOpen(false)}
        homeworkId={selectedHomeworkId}
      />
      {/* ConfirmModal for delete confirmation */}
      <DeleteConfirmationModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
        title={t("homework.deleteModalTitle")}
        message={t("homework.deleteModalMessage")}
        confirmLabel={t("homework.deleteModalConfirmLabel")}
        cancelLabel={t("homework.deleteModalCancelLabel")}
        type="delete"
      />
    </div>
  );
};

export default HomeworkPage;
