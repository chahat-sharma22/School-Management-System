"use client";

// ===== Package Imports =====
import React from "react";

// ===== MUI Imports =====
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

// ===== Core Component Imports =====
import ResponsiveGrid from "@/shared/core/ResponsiveGrid";
import CustomTable from "@/shared/core/CustomTable";
import CardHeader from "@/shared/core/CardHeader";
import Loading from "@/shared/core/Loading";
import NotFound from "@/shared/core/NotFound";
import PopConfirm from "@/shared/core/PopConfirm";

// ===== Custom Component Imports =====
import AddEditExam from "./AddEditExam";
import ExamListActions from "./exam-list-actions";

// ===== React Query Hook Import =====
import { useQuery } from "@tanstack/react-query";

// ===== Custom Hook Imports =====
import { useTranslation } from "react-i18next";
import { useUrl } from "@/shared/hooks/useUrl";

// ===== Service Imports =====
import { readExamGroups, createExam, readExams, deleteExam, updateExam } from "@/shared/services/examination";

// ===== Constants Imports =====
import { initialExam } from "@/shared/services/examination";
import { ExamActions } from "./constants";

// ===== Functional Imports =====
import { buildQueryParams, hasValue } from "@/shared/lib/utils/helper";
import { getExamListColumns } from "./constants";
import { showToast } from "@/shared/core/Toast";

// ===== Icon Imports =====
import { GoTasklist } from "react-icons/go";

// ===== Type Imports =====
import type { Exam } from "@/shared/services/examination";

const ExamList = (): React.ReactNode => {
  // ===== Translation Hook =====
  const { t } = useTranslation();
  const { params } = useUrl();

  // ===== React Query Hook =====
  const { data: examGroupData, isLoading: isLoadingExamGroup } = useQuery({
    queryKey: ["exam-group", params.groupId],
    queryFn: () =>
      readExamGroups(
        buildQueryParams({
          andConditions: [
            { field: "id", operator: "=", value: params.groupId },
            { field: "is_deleted", operator: "=", value: false }
          ],
          options: { limit: 1, page: 1, hideTotal: true }
        })
      )
  });

  const {
    data: examsData,
    isLoading: isLoadingExams,
    refetch: refetchExams
  } = useQuery({
    queryKey: ["exams", params.groupId],
    queryFn: () =>
      readExams(
        buildQueryParams({
          andConditions: [
            { field: "exam_group", operator: "=", value: Number(params.groupId) },
            { field: "is_deleted", operator: "=", value: false }
          ],
          options: { limit: 10, page: 1 }
        })
      )
  });

  // ===== State Hooks =====
  const [pagination, setPagination] = React.useState({ page: 1, limit: 10 });
  const [exam, setExam] = React.useState<Exam>(initialExam);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [showAddEditExam, setShowAddEditExam] = React.useState(false);
  const [showDeleteExam, setShowDeleteExam] = React.useState(false);

  const [examActions, setExamActions] = React.useState<ExamActions>(ExamActions.NULL);

  // ===== Handlers =====
  const handleEdit = (exam: Exam): void => {
    setExam(exam);
    setShowAddEditExam(true);
  };

  const handleDelete = (exam: Exam): void => {
    setExam(exam);
    setShowDeleteExam(true);
  };

  const handleCancel = (): void => {
    setShowAddEditExam(false);
    setShowDeleteExam(false);
    setExam(initialExam);
  };

  const handleActions = (action: ExamActions, exam: Exam): void => {
    setExamActions(action);
    setExam(exam);
  };

  // ===== Confirm Handlers =====
  const confirmDelete = async (): Promise<void> => {
    if (!exam.id) return;
    const response = await deleteExam(exam.id);
    if (response.error) {
      showToast("error", t("examination.examGroup.examList.toast.deleteFailed", { name: exam.name }));
    } else {
      await refetchExams();
      showToast("success", t("examination.examGroup.examList.toast.deleteSuccess", { name: exam.name }));
    }
    setShowDeleteExam(false);
    setShowAddEditExam(false);
    setExam(initialExam);
  };

  const confirmSubmit = async (values: Exam): Promise<void> => {
    if (exam.id) values.id = exam.id;
    values.exam_group = Number(params.groupId);
    setIsSubmitting(true);
    const response = hasValue(values?.id) ? await updateExam(values) : await createExam(values);

    if (response.error) {
      showToast(
        "error",
        hasValue(values?.id)
          ? t("examination.examGroup.examList.toast.updateFailed", { name: values?.name })
          : t("examination.examGroup.examList.toast.createFailed", { name: values?.name })
      );
      return setIsSubmitting(false);
    } else if ((response?.data as any)?.status === 400) {
      showToast("error", (response?.data as any)?.error);
    } else {
      await refetchExams();
      showToast(
        "success",
        hasValue(values?.id)
          ? t("examination.examGroup.examList.toast.updateSuccess", { name: values?.name })
          : t("examination.examGroup.examList.toast.createSuccess", { name: values?.name })
      );
    }
    setShowAddEditExam(false);
    setIsSubmitting(false);
    setExam(initialExam);
  };

  // ===== Constants =====
  const examGroup = examGroupData?.data?.data?.[`exam-group-${params.groupId}`];
  const exams = Object.values(examsData?.data?.data || {}) as Exam[];
  const totalExams = examsData?.data?.total || 0;
  const examListColumns = React.useMemo(
    () => getExamListColumns({ onEdit: handleEdit, onDelete: handleDelete, handleActions, t }),
    [handleEdit, handleDelete, handleActions, t]
  );

  if (isLoadingExamGroup || isLoadingExams) return <Loading />;
  if (!hasValue(examGroup?.id)) {
    return (
      <NotFound
        title={t("examination.examGroup.examList.notFound.title")}
        subtitle={t("examination.examGroup.examList.notFound.subtitle")}
      />
    );
  }

  return (
    <ResponsiveGrid
      containerName="exam-group"
      gap={3}
      conatinerQuery={{ 800: { margin: "4px 8px" } }}
      className="mx-4 my-3"
    >
      <Card className="max-w-screen-2xl w-full mx-auto">
        {/* ===== Card Container ===== */}
        <Stack padding={3} gap={2}>
          {/* ===== Card Header ===== */}
          <CardHeader
            title={t("examination.examGroup.examList.title")}
            subTitle={t("examination.examGroup.examList.subtitle")}
            startIcon={<GoTasklist size={28} className="bg-[#4E99AD]/10 text-[#4E99AD]" />}
            action={<RenderExamActions addNewExam={() => setShowAddEditExam(true)} />}
          />
          <Divider />

          {/* ===== Exam Group Content ===== */}
          <Stack direction="row" gap={2} display="grid" gridTemplateColumns="repeat(auto-fill, minmax(210px, 1fr))">
            <Stack padding={2} gap={1}>
              <Typography fontWeight="bold">{t("examination.examGroup.examList.examGroup")}</Typography>
              <Typography>{examGroup?.name}</Typography>
            </Stack>
            <Stack padding={2} gap={1}>
              <Typography fontWeight="bold">{t("examination.examGroup.examList.examType")}</Typography>
              <Typography>{examGroup?.examType?.name}</Typography>
            </Stack>
            <Stack padding={2} gap={1}>
              <Typography fontWeight="bold">{t("examination.examGroup.examList.description")}</Typography>
              <Typography>{examGroup?.description}</Typography>
            </Stack>
          </Stack>

          {/* ===== Card Content ===== */}
          <CustomTable
            columns={examListColumns}
            data={exams}
            totalItems={totalExams}
            loading={isLoadingExams}
            pagination={pagination}
            onPaginationChange={setPagination}
          />
        </Stack>
      </Card>
      {showAddEditExam && (
        <AddEditExam
          exam={exam}
          setExam={(key) => (value) => setExam((prevState) => ({ ...prevState, [key]: value }))}
          handleCancel={handleCancel}
          handleDelete={handleDelete}
          handleSubmit={confirmSubmit}
          isSubmitting={isSubmitting}
        />
      )}
      <PopConfirm
        isOpen={showDeleteExam}
        onClose={() => setShowDeleteExam(false)}
        onConfirm={() => confirmDelete()}
        title={t("examination.examGroup.examList.confirm.deleteTitle")}
        message={t("examination.examGroup.examList.confirm.deleteMessage", { name: exam?.name })}
      />
      {examActions !== ExamActions.NULL && (
        <ExamListActions
          exam={exam}
          action={examActions}
          handleCancel={() => {
            setExamActions(ExamActions.NULL);
            setExam(initialExam);
          }}
        />
      )}
    </ResponsiveGrid>
  );
};

const RenderExamActions = ({ addNewExam }: { addNewExam: () => void }): React.ReactNode => {
  const { t } = useTranslation();
  return (
    <Stack direction="row" gap={2}>
      <Button onClick={addNewExam}>{t("examination.examGroup.examList.newExam")}</Button>
      {/* <Button>Link Exams</Button> */}
    </Stack>
  );
};

export default ExamList;
