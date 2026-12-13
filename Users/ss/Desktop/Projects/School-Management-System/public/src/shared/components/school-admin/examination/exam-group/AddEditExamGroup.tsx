"use client";

// ===== Package Imports =====
import React from "react";

// ===== MUI Imports =====
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";

// ===== Core Component Imports =====
import FormInput from "@/shared/core/FormInput";
import CardHeader from "@/shared/core/CardHeader";

// ===== Functional Imports =====
import { useQuery } from "@tanstack/react-query";
import { buildQueryParams, hasValue } from "@/shared/lib/utils/helper";

// ===== Custom Hooks Imports =====
import { useCustomForm } from "@/shared/hooks/useCustomForm";
import { useTranslation } from "react-i18next";

// ===== Service Imports =====
import { readExamTypes } from "@/shared/services/examination";

// ===== Icon Imports =====
import { SiTypeorm } from "react-icons/si";

// ===== Type Imports =====
import { type ExamGroup } from "@/shared/services/examination";

// ===== Props Types =====
type AddEditExamGroupProps = {
  examGroup: ExamGroup;
  setExamGroup: (key: string, value: string) => void;
  handleSubmit: (values: ExamGroup) => void;
  handleCancel: () => void;
  isSubmitting: boolean;
};

// ===== Add/Edit Exam Group Component =====
const AddEditExamGroup = ({
  examGroup,
  setExamGroup,
  handleSubmit,
  handleCancel,
  isSubmitting
}: AddEditExamGroupProps): React.ReactNode => {
  // ===== Translation Hook =====
  const { t } = useTranslation();

  // ===== Custom Hooks =====
  const { register, reset, submit } = useCustomForm();

  // ===== State Hooks =====
  const [errorFields, setErrorFields] = React.useState<{ [key: string]: string }>({});

  // ===== Query Hooks =====
  const { data: examTypesResponse, isLoading: isLoadingExamTypes } = useQuery({
    queryKey: ["exam-types"],
    queryFn: () =>
      readExamTypes(
        buildQueryParams({
          andConditions: [{ field: "is_deleted", operator: "=", value: false }],
          options: { limit: null }
        })
      )
  });

  // ===== Constants =====
  const examTypes = examTypesResponse?.data?.data ?? {};
  const examTypesOptions =
    Object.values(examTypes).map((examType) => ({
      value: examType.id ?? "",
      label: examType.name
    })) || [];

  // ===== Validation =====
  const isValidData = examGroup.name && examGroup.exam_type && Object.keys(errorFields).length === 0;

  // ===== Custom Handlers =====
  const handleInputError =
    (key: string) =>
    (errors: string[]): void => {
      setErrorFields((prevState: any) => {
        if (errors.length === 0) {
          delete prevState[key];
        } else {
          prevState[key] = errors;
        }
        return { ...prevState };
      });
    };

  // ===== Render =====
  return (
    <Card className="max-w-screen-2xl w-full mx-auto">
      {/* ===== Card Container ===== */}
      <Stack padding={3} gap={2}>
        {/* ===== Card Header ===== */}
        <CardHeader
          title={hasValue(examGroup?.id) ? t("examination.examGroup.form.editTitle") : t("examination.examGroup.form.addTitle")}
          startIcon={<SiTypeorm size={28} className="bg-[#4E99AD]/10 text-[#4E99AD]" />}
          subTitle={t("examination.examGroup.form.subtitle")}
        />

        <Divider />

        {/* ===== Card Content ===== */}
        <Stack gap={2}>
          {/* ===== Form Container ===== */}
          <Stack gap={2} display="grid" gridTemplateColumns="repeat(auto-fit, minmax(240px, 1fr))">
            <FormInput
              required
              type="text"
              {...register("name")}
              placeholder={t("examination.examGroup.form.examGroupNamePlaceholder")}
              onValidationError={handleInputError("name")}
              limit={50}
              label={t("examination.examGroup.form.examGroupName")}
              value={examGroup.name || ""}
              onChange={(value) => setExamGroup("name", value as string)}
            />
            <FormInput
              required
              type="select"
              {...register("exam_type")}
              loading={isLoadingExamTypes}
              options={examTypesOptions}
              placeholder={t("examination.examGroup.form.selectExamTypePlaceholder")}
              onValidationError={handleInputError("exam_type")}
              limit={50}
              label={t("examination.examGroup.form.examType")}
              value={examGroup.exam_type || ""}
              onChange={(value) => setExamGroup("exam_type", value as string)}
            />
            <FormInput
              type="text"
              {...register("description")}
              placeholder={t("examination.examGroup.form.descriptionPlaceholder")}
              onValidationError={handleInputError("description")}
              limit={50}
              label={t("examination.examGroup.form.description")}
              value={examGroup.description || ""}
              onChange={(value) => setExamGroup("description", value as string)}
            />
          </Stack>

          {/* ===== Action Buttons ===== */}
          <Stack direction="row" gap={2} justifyContent="flex-end" alignItems="center">
            <Stack marginRight="auto" />
            <Button
              variant="contained"
              color="secondary"
              disabled={isSubmitting}
              size="small"
              onClick={() => {
                reset();
                setErrorFields({});
                handleCancel();
              }}
            >
              {t("examination.examGroup.form.buttons.cancel")}
            </Button>
            <Tooltip title={Object.values(errorFields).join(", ")}>
              <Button
                variant="contained"
                color="primary"
                size="small"
                disabled={isSubmitting || !isValidData}
                onClick={() => {
                  const { isValid, values } = submit();
                  if (isValid) {
                    handleSubmit(values);
                    setErrorFields({});
                  }
                }}
              >
                {isSubmitting
                  ? hasValue(examGroup?.id)
                    ? t("examination.examGroup.form.buttons.updating")
                    : t("examination.examGroup.form.buttons.saving")
                  : hasValue(examGroup?.id)
                    ? t("examination.examGroup.form.buttons.update")
                    : t("examination.examGroup.form.buttons.save")}
              </Button>
            </Tooltip>
          </Stack>
        </Stack>
      </Stack>
    </Card>
  );
};

export default AddEditExamGroup;
