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
import AddEditExamGroup from "./AddEditExamGroup";
import ExamGroupDataTable from "./ExamGroupDataTable";

// ===== Service Imports =====
import { createExamGroup, readExamGroups, updateExamGroup, deleteExamGroup } from "@/shared/services/examination";

// ===== Functional Imports =====
import { buildQueryParams, hasValue } from "@/shared/lib/utils/helper";
import { showToast } from "@/shared/core/Toast";

// ===== Custom Hooks Imports =====
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import useStableValue from "@/shared/hooks/useStableValue";

// ===== Type Imports =====
import type { ExamGroup } from "@/shared/services/examination";

// ===== Props Types =====

// ===== Default Constants =====
const defaultExamGroup: ExamGroup = {
  name: "",
  id: 0
};

const ExamGroup = (): React.ReactNode => {
  // ===== Translation Hook =====
  const { t } = useTranslation();

  // ===== State Hooks =====
  const [examGroup, setExamGroup] = React.useState<ExamGroup>(defaultExamGroup);
  const [examGroupToDelete, setExamGroupToDelete] = React.useState<ExamGroup | null>(null);

  const [pagination, setPagination] = React.useState({ page: 1, limit: 10 });
  const [searchQuery, setSearchQuery] = React.useState("");

  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // ===== Custom Hooks =====
  const stableSearchQuery = useStableValue(searchQuery, 500);

  // ===== Query Hooks =====
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["search", stableSearchQuery, pagination],
    queryFn: () =>
      readExamGroups(
        buildQueryParams({
          andConditions: [{ field: "is_deleted", operator: "=", value: false }],
          orConditions: [
            { field: "exam_type", operator: "ilike", value: `%${stableSearchQuery}%` },
            { field: "name", operator: "ilike", value: `%${stableSearchQuery}%` }
          ],
          options: { limit: pagination.limit, page: pagination.page }
        })
      )
  });

  // ===== Custom Handlers =====
  const handleSetExamGroup = (key: string, value: string): void =>
    setExamGroup((prevState) => ({ ...prevState, [key]: value }));

  const handleSubmit = async (values: ExamGroup): Promise<void> => {
    // TODO: Remove this after Session Year is implemented
    setIsSubmitting(true);
    if (examGroup.id) values.id = examGroup.id;
    const response = hasValue(examGroup.id) ? await updateExamGroup(values) : await createExamGroup(values);
    if (response.error) showToast("error", hasValue(examGroup.id) ? t("examination.examGroup.toast.updateFailed") : t("examination.examGroup.toast.createFailed"));
    else showToast("success", hasValue(examGroup.id) ? t("examination.examGroup.toast.updateSuccess") : t("examination.examGroup.toast.createSuccess"));
    refetch();
    setExamGroup(defaultExamGroup);
    setIsSubmitting(false);
  };

  const handleDelete = async (): Promise<void> => {
    if (!examGroupToDelete?.id) return;
    const { error } = await deleteExamGroup(examGroupToDelete.id);
    if (error) showToast("error", t("examination.examGroup.toast.deleteFailed"));
    else showToast("success", t("examination.examGroup.toast.deleteSuccess"));
    setExamGroupToDelete(null);
    if (examGroup?.id === examGroupToDelete?.id) setExamGroup(defaultExamGroup);
    refetch();
  };

  const handleEdit = (row: ExamGroup): void => setExamGroup(row);

  const handleCancel = (): void => setExamGroup(defaultExamGroup);

  const handleCloseExamGroupDeletePopConfirm = (): void => setExamGroupToDelete(null);

  // ===== Constants =====
  const examGroups: ExamGroup[] = Object.values(data?.data?.data || {});
  const total = data?.data?.total || 0;

  // ===== Render =====
  return (
    <ResponsiveGrid
      containerName="exam-group"
      gap={3}
      conatinerQuery={{ 800: { margin: "4px 8px" } }}
      className="mx-4 my-3"
    >
      <AddEditExamGroup
        examGroup={examGroup}
        setExamGroup={handleSetExamGroup}
        handleSubmit={handleSubmit}
        handleCancel={handleCancel}
        isSubmitting={isSubmitting}
      />
      <ExamGroupDataTable
        data={examGroups}
        total={total}
        pagination={pagination}
        isLoading={isLoading}
        onEdit={handleEdit}
        searchTerm={stableSearchQuery}
        onDelete={setExamGroupToDelete}
        setPagination={setPagination}
        renderSearchBar={
          <Stack direction="row" gap={2}>
            <TextField
              sx={{ width: "200px" }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("examination.examGroup.list.searchPlaceholder")}
            />
          </Stack>
        }
      />
      <PopConfirm
        isOpen={hasValue(examGroupToDelete?.id)}
        onClose={handleCloseExamGroupDeletePopConfirm}
        onConfirm={handleDelete}
        title={t("examination.examGroup.confirm.deleteTitle")}
        message={t("examination.examGroup.confirm.deleteMessage", { name: examGroupToDelete?.name })}
      />
    </ResponsiveGrid>
  );
};

export default ExamGroup;
