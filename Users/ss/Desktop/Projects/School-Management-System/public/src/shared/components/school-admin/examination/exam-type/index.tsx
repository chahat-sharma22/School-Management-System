"use client";

// ===== Package Imports =====
import React from "react";

// ===== MUI Imports =====
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";

// ===== Core Component Imports =====
import ResponsiveGrid from "@/shared/core/ResponsiveGrid";
import PopConfirm from "@/shared/core/PopConfirm";

// ===== Component Imports =====
import AddEditExamType from "./AddEditExamType";
import ExamTypeDataTable from "./ExamTypeDataTable";

// ===== Service Imports =====
import { createExamType, readExamTypes, updateExamType, deleteExamType } from "@/shared/services/examination";

// ===== Functional Imports =====
import { buildQueryParams, hasValue } from "@/shared/lib/utils/helper";
import { showToast } from "@/shared/core/Toast";

// ===== Custom Hooks Imports =====
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import useStableValue from "@/shared/hooks/useStableValue";

// ===== Type Imports =====
import type { ExamType } from "@/shared/services/examination";

// ===== Props Types =====

// ===== Default Constants =====
const defaultExamType: ExamType = {
  name: "",
  id: 0
};

const ExamType = (): React.ReactNode => {
  // ===== Translation Hook =====
  const { t } = useTranslation();

  // ===== State Hooks =====
  const [examType, setExamType] = React.useState<ExamType>(defaultExamType);
  const [examTypeToDelete, setExamTypeToDelete] = React.useState<ExamType | null>(null);

  const [pagination, setPagination] = React.useState({ page: 1, limit: 10 });
  const [searchQuery, setSearchQuery] = React.useState("");

  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // ===== Custom Hooks =====
  const stableSearchQuery = useStableValue(searchQuery, 500);

  // ===== Query Hooks =====
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["search", stableSearchQuery, pagination],
    queryFn: () =>
      readExamTypes(
        buildQueryParams({
          andConditions: [
            { field: "is_deleted", operator: "=", value: false },
            { field: "name", operator: "ilike", value: `%${stableSearchQuery}%` }
          ],
          options: { limit: pagination.limit, page: pagination.page }
        })
      )
  });

  // ===== Custom Handlers =====
  const handleSetExamType = (key: string, value: string): void =>
    setExamType((prevState) => ({ ...prevState, [key]: value }));

  const handleSubmit = async (): Promise<void> => {
    // TODO: Remove this after Session Year is implemented
    // examType.academic_year = 6;
    setIsSubmitting(true);
    const response = hasValue(examType.id) ? await updateExamType(examType) : await createExamType(examType);
    if (response.error) showToast("error", response.errorDetails.message);
    else showToast("success", hasValue(examType.id) ? t("examination.examType.toast.updateSuccess") : t("examination.examType.toast.createSuccess"));
    refetch();
    setExamType(defaultExamType);
    setIsSubmitting(false);
  };

  const handleDelete = async (): Promise<void> => {
    if (!examTypeToDelete?.id) return;
    const { error } = await deleteExamType(examTypeToDelete.id);
    if (error) showToast("error", t("examination.examType.toast.deleteFailed"));
    else showToast("success", t("examination.examType.toast.deleteSuccess"));
    setExamTypeToDelete(null);
    if (examType?.id === examTypeToDelete?.id) setExamType(defaultExamType);
    refetch();
  };

  const handleEdit = (row: ExamType): void => {
    setExamType({
      id: row.id,
      name: row.name,
    });
  };

  const handleCancel = (): void => setExamType(defaultExamType);

  const handleCloseExamTypeDeletePopConfirm = (): void => setExamTypeToDelete(null);

  // ===== Constants =====
  const examTypes: ExamType[] = Object.values(data?.data?.data || {});
  const total = data?.data?.total || 0;

  // ===== Render =====
  return (
    <ResponsiveGrid
      containerName="exam-type"
      gap={3}
      conatinerQuery={{ 800: { margin: "4px 8px" } }}
      className="mx-4 my-3"
    >
      <AddEditExamType
        examType={examType}
        setExamType={handleSetExamType}
        handleSubmit={handleSubmit}
        handleCancel={handleCancel}
        isSubmitting={isSubmitting}
      />
      <ExamTypeDataTable
        data={examTypes}
        total={total}
        pagination={pagination}
        isLoading={isLoading}
        onEdit={handleEdit}
        onDelete={setExamTypeToDelete}
        setPagination={setPagination}
        searchTerm={stableSearchQuery}
        renderSearchBar={
          <Stack direction="row" gap={2}>
            <TextField
              sx={{ width: "200px" }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("examination.examType.searchPlaceholder")}
            />
          </Stack>
        }
      />
      <PopConfirm
        isOpen={hasValue(examTypeToDelete?.id)}
        onClose={handleCloseExamTypeDeletePopConfirm}
        onConfirm={handleDelete}
        title={t("examination.examType.confirm.deleteTitle")}
        message={t("examination.examType.confirm.deleteMessage", { name: examTypeToDelete?.name })}
      />
    </ResponsiveGrid>
  );
};

export default ExamType;
