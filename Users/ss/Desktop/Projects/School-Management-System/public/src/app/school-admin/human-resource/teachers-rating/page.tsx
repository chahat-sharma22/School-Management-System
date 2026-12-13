"use client";

import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { MdRateReview } from "react-icons/md";
import { Input } from "@/components/ui/Input";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { FormField } from "@/components/forms/FormField";
import CustomTable, { Column } from "@/shared/core/CustomTable";
import { useTeacherReviews, TeacherReviewEntry } from "@/shared/services/teachers-ratings/page";
import ConfirmModal from "@/components/ui/ConfirmModal";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import ExportMenu from "@/components/ui/ExportMenu";
import { RiDeleteBin5Fill } from "react-icons/ri";
import Button from "@/components/ui/Button";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

function StarRating({ rating }: { rating: number }) {
  return (
    <span className="text-base">
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star} className={star <= rating ? "text-yellow-500" : "text-gray-300"}>
          ★
        </span>
      ))}
    </span>
  );
}


export default function TeachersRatingPage() {
  const { t } = useTranslation();
  const { reviewData, loading, error, approveReview, deleteReview } = useTeacherReviews();
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" } | null>(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const tableRef = useRef<HTMLDivElement>(null);
  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [selectedReviewId, setSelectedReviewId] = useState<number | null>(null);
  const actions = getModuleActions("Human Resource", "Teachers Rating")

  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, [searchTerm]);

  const filteredData = useMemo(() => {
    if (!reviewData) return [];
    const q = searchTerm.trim().toLowerCase();
    return reviewData.filter((r) => {
      const staffName = `${r.staffFirstName || ""} ${r.staffLastName || ""}`.trim().toLowerCase();
      const studentName = `${r.studentFirstName || ""} ${r.studentLastName || ""}`.trim().toLowerCase();
      const comment = (r.comment || "").toLowerCase();
      return staffName.includes(q) || studentName.includes(q) || comment.includes(q);
    });
  }, [reviewData, searchTerm]);

  const sortedData = useMemo(() => {
    let data = [...filteredData];
    if (sortConfig) {
      data.sort((a, b) => {
        let aVal: string | number = "";
        let bVal: string | number = "";
        const key = sortConfig.key;
        if (key === "name") {
          aVal = `${a.staffFirstName || ""} ${a.staffLastName || ""}`.trim();
          bVal = `${b.staffFirstName || ""} ${b.staffLastName || ""}`.trim();
        } else if (key === "studentName") {
          aVal = `${a.studentFirstName || ""} ${a.studentLastName || ""}`.trim();
          bVal = `${b.studentFirstName || ""} ${b.studentLastName || ""}`.trim();
        } else {
          aVal = a[sortConfig.key as keyof TeacherReviewEntry] as string | number ?? "";
          bVal = b[sortConfig.key as keyof TeacherReviewEntry] as string | number ?? "";
        }
        if (typeof aVal === "number" && typeof bVal === "number") {
          return sortConfig.direction === "asc" ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
        }
        const strA = String(aVal).toLowerCase();
        const strB = String(bVal).toLowerCase();
        return sortConfig.direction === "asc"
          ? strA.localeCompare(strB)
          : strB.localeCompare(strA);
      });
    }
    return data;
  }, [filteredData, sortConfig]);

  const totalPages = Math.ceil(sortedData.length / pagination.limit);
  const startIndex = (pagination.page - 1) * pagination.limit;
  const endIndex = startIndex + pagination.limit;
  const currentRecords = sortedData.slice(startIndex, endIndex);

  const handleSort = useCallback((config: { key: string; direction: "asc" | "desc" }) => {
    setSortConfig(config);
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, []);

  const handlePaginationChange = (newPagination: { page: number; limit: number }) => {
    setPagination(newPagination);
  };

  const openApproveModal = (id: number) => {
    setSelectedReviewId(id);
    setApproveModalOpen(true);
  };

  const openRejectModal = (id: number) => {
    setSelectedReviewId(id);
    setRejectModalOpen(true);
  };

  const confirmApprove = async () => {
    if (selectedReviewId === null) return;
    try {
      const result = await approveReview(selectedReviewId);
      if (result.success) {
        toast.custom((toastItem) => (
          <Toast
            type="success"
            message={t('humanResource.teachersRating.toast.approveSuccess')}
            onClose={() => toast.dismiss(toastItem.id)}
          />
        ));
      } else {
        toast.custom((toastItem) => (
          <Toast
            type="error"
            message={t('humanResource.teachersRating.toast.approveFailed')}
            onClose={() => toast.dismiss(toastItem.id)}
          />
        ));
      }
    } catch (err) {
      toast.custom((toastItem) => (
        <Toast
          type="error"
          message={t('humanResource.teachersRating.toast.approveFailed')}
          onClose={() => toast.dismiss(toastItem.id)}
        />
      ));
      console.error("Error approving review:", err);
    } finally {
      setApproveModalOpen(false);
      setSelectedReviewId(null);
    }
  };

  const confirmReject = async () => {
    if (selectedReviewId === null) return;
    try {
      const result = await deleteReview(selectedReviewId);
      if (result.success) {
        toast.custom((toastItem) => (
          <Toast
            type="success"
            message={t('humanResource.teachersRating.toast.rejectSuccess')}
            onClose={() => toast.dismiss(toastItem.id)}
          />
        ));
      } else {
        toast.custom((toastItem) => (
          <Toast
            type="error"
            message={t('humanResource.teachersRating.toast.rejectFailed')}
            onClose={() => toast.dismiss(toastItem.id)}
          />
        ));
      }
    } catch (err) {
      toast.custom((toastItem) => (
        <Toast
          type="error"
          message={t('humanResource.teachersRating.toast.rejectFailed')}
          onClose={() => toast.dismiss(toastItem.id)}
        />
      ));
      console.error("Error rejecting review:", err);
    } finally {
      setRejectModalOpen(false);
      setSelectedReviewId(null);
    }
  };

  const columns: Column<TeacherReviewEntry>[] = [
    {
      header: t('humanResource.teachersRating.table.staffId'),
      accessor: "staffId",
      width: "12%",
      minWidth: "80px",
      sortable: true,
      align: "center" as const,
      cell: (value) => <div className="text-sm">{value}</div>,
    },
    {
      header: t('humanResource.teachersRating.table.name'),
      accessor: "name",
      width: "15%",
      minWidth: "120px",
      sortable: true,
      align: "left" as const,
      cell: (_: unknown, row: TeacherReviewEntry) => (
        <div className="text-sm">
          {`${row.staffFirstName} ${row.staffLastName}`.trim() || "Unknown"}
        </div>
      ),
    },
    {
      header: t('humanResource.teachersRating.table.rating'),
      accessor: "rating",
      width: "10%",
      minWidth: "80px",
      sortable: true,
      align: "center" as const,
      cell: (_, row) => (
        <div className="text-sm text-amber-500">
          <StarRating rating={Number(row.rating) || 0} />
        </div>
      ),
    },
    {
      header: t('humanResource.teachersRating.table.comment'),
      accessor: "comment",
      width: "20%",
      minWidth: "150px",
      sortable: true,
      align: "left" as const,
      cell: (value) => (
        <div className="text-sm text-slate-700 font-medium">
          {(value as string | null) || t('humanResource.teachersRating.table.noComment')}
        </div>
      ),
    },
    {
      header: t('humanResource.teachersRating.table.status'),
      accessor: "status",
      width: "10%",
      minWidth: "80px",
      sortable: true,
      align: "center" as const,
      cell: (value) => {
        let bgClass = '';
        if (value === 'pending') {
          bgClass = 'bg-yellow-200';
        } else if (value === 'approved') {
          bgClass = 'bg-green-200';
        }
        return (
          <div className={`text-sm ${bgClass} px-2 py-1 rounded`}>
            {value}
          </div>
        );
      },
    },
    {
      header: t('humanResource.teachersRating.table.studentName'),
      accessor: "studentName",
      width: "15%",
      minWidth: "120px",
      sortable: true,
      align: "left" as const,
      cell: (_: unknown, row: TeacherReviewEntry) => (
        <div className="text-sm">
          {`${row.studentFirstName} ${row.studentLastName}`.trim() || "Unknown"}
        </div>
      ),
    },
    {
      header: t('humanResource.common.action'),
      accessor: "action",
      width: "8%",
      minWidth: "100px",
      align: "center" as const,
      cell: (_: unknown, row: TeacherReviewEntry) => (
        <div className="flex items-center gap-2 justify-end">
          {row.status !== "approved" && actions?.includes("Approve Rating") && (
            <Button
              size="small"
              text={t('humanResource.teachersRating.actions.approve')}
              onClick={() => openApproveModal(row.id)}
              className="!h-6 !px-3 text-xs"
            />
          )}
          {actions?.includes("DELETE") && (
            <button
              type="button"
              title={t('humanResource.teachersRating.actions.reject')}
              className="text-gray-400 hover:text-red-700 p-1 rounded hover:bg-gray-100"
              onClick={() => openRejectModal(row.id)}
            >
              <RiDeleteBin5Fill size={18} />
            </button>
          )}
        </div>
      ),
    },
  ];

  // if (loading) {
  //   return (
  //     <div className="mx-auto bg-white shadow-sm rounded-lg border border-slate-200 p-6">
  //       <div className="flex justify-center items-center py-8">
  //         <p className="text-slate-600">{t('humanResource.common.loading')}</p>
  //       </div>
  //     </div>
  //   );
  // }

  if (error) {
    return (
      <div className="mx-auto bg-white shadow-sm rounded-lg border border-slate-200 p-6">
        <div className="flex justify-center items-center py-8">
          <p className="text-red-600">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Stack gap={6}>
        <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
          <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
            <div className="flex items-start flex-shrink-0">
              <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
                <MdRateReview size={28} />
              </div>
              <div>
                <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                  {t('humanResource.teachersRating.title')}
                </h2>
                <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                  {t('humanResource.teachersRating.subtitle')}
                </div>
              </div>
            </div>

            <div className="flex flex-1 justify-end items-end gap-4">
              <div className="w-full md:w-auto max-w-lg">
                <FormField>
                  <Input
                    placeholder={t('humanResource.teachersRating.searchPlaceholder')}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full h-10"
                  />
                </FormField>
              </div>
            </div>

            <div className="flex justify-end -ml-2">
              <ExportMenu
                model="school.teachers.ratings"
                userId={Number(localStorage.getItem("userId")) || 1}
                fields={[
                  "staffId",
                  "staffFirstName",
                  "staffLastName",
                  "rating",
                  "comment",
                  "status",
                  "studentFirstName",
                  "studentLastName",
                ]}
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
              />
            </div>
          </Flex>

          <div className="p-4 overflow-x-auto">
            <div ref={tableRef} className="table-print-container">
              {actions?.includes("VIEW") && (
                <CustomTable<TeacherReviewEntry>
                columns={columns}
                data={currentRecords}
                loading={loading}
                pagination={pagination}
                totalItems={sortedData.length}
                onPaginationChange={handlePaginationChange}
                onSort={handleSort}
                defaultSort={sortConfig || undefined}
                className="min-w-[800px] w-full"
                maxHeight="600px"
              />
              )}
            </div>
          </div>
        </section>

        {/* Approve Confirmation Modal */}
        <ConfirmModal
          isOpen={approveModalOpen}
          onClose={() => setApproveModalOpen(false)}
          onConfirm={confirmApprove}
          title={t('humanResource.common.confirmUpdateTitle')}
          message={t('humanResource.teachersRating.confirmApproveMessage')}
          confirmLabel={t('humanResource.teachersRating.actions.approveYes')}
          cancelLabel={t('humanResource.common.cancel')}
        />

        {/* Reject Confirmation Modal */}
        <ConfirmModal
          isOpen={rejectModalOpen}
          onClose={() => setRejectModalOpen(false)}
          onConfirm={confirmReject}
          title={t('humanResource.common.confirmDeleteTitle')}
          message={t('humanResource.teachersRating.confirmRejectMessage')}
          confirmLabel={t('humanResource.teachersRating.actions.rejectYes')}
          cancelLabel={t('humanResource.common.cancel')}
        />
      </Stack>
    </>
  );
}