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
import { hasValue } from "@/shared/lib/utils/helper";

// ===== Custom Hooks Imports =====
import { useTranslation } from "react-i18next";
import { useCustomForm } from "@/shared/hooks/useCustomForm";

// ===== Icon Imports =====
import { SiTypeorm } from "react-icons/si";

// ===== Type Imports =====
import type { ExamType } from "@/shared/services/examination";

// ===== Props Types =====
type AddEditExamTypeProps = {
  examType: ExamType;
  setExamType: (key: string, value: string) => void;
  handleSubmit: () => void;
  handleCancel: () => void;
  isSubmitting: boolean;
};

// ===== Add/Edit Exam Type Component =====
const AddEditExamType = ({
  examType,
  setExamType,
  handleSubmit,
  handleCancel,
  isSubmitting
}: AddEditExamTypeProps): React.ReactNode => {
  // ===== Translation Hook =====
  const { t } = useTranslation();

  // ===== Custom Hooks =====
  const { register, reset, submit } = useCustomForm();

  // ===== State Hooks =====
  const [errorFields, setErrorFields] = React.useState<{ [key: string]: string }>({});

  // ===== Validation =====
  const isValidData = examType.name && Object.keys(errorFields).length === 0;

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
          title={hasValue(examType?.id) ? t("examination.examType.form.editTitle") : t("examination.examType.form.addTitle")}
          startIcon={<SiTypeorm size={28} className="bg-[#4E99AD]/10 text-[#4E99AD]" />}
          subTitle={t("examination.examType.form.subtitle")}
        />

        <Divider />

        {/* ===== Card Content ===== */}
        <Stack gap={2}>
          {/* ===== Form Container ===== */}
          <Stack gap={2} display="grid" gridTemplateColumns="100%">
            <FormInput
              {...register("name")}
              required
              type="text"
              placeholder={t("examination.examType.form.namePlaceholder")}
              onValidationError={handleInputError("name")}
              limit={50}
              label={t("examination.examType.form.name")}
              value={examType.name || ""}
              onChange={(value) => setExamType("name", value as string)}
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
                handleCancel();
              }}
            >
              {t("examination.examType.form.buttons.cancel")}
            </Button>
            <Tooltip title={Object.values(errorFields).join(", ")}>
              <Button
                size="small"
                disabled={isSubmitting || !isValidData}
                onClick={() => {
                  const { isValid } = submit();
                  if (isValid) handleSubmit();
                }}
              >
                {isSubmitting
                  ? hasValue(examType?.id)
                    ? t("examination.examType.form.buttons.updating")
                    : t("examination.examType.form.buttons.saving")
                  : hasValue(examType?.id)
                    ? t("examination.examType.form.buttons.update")
                    : t("examination.examType.form.buttons.save")}
              </Button>
            </Tooltip>
          </Stack>
        </Stack>
      </Stack>
    </Card>
  );
};

export default AddEditExamType;
