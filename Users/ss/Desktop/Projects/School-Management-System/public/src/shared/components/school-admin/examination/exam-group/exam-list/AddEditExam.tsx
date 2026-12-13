"use client";

// ===== Package Imports =====
import React from "react";

// ===== MUI Imports =====
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

// ===== Core Component Imports =====
import FormInput from "@/shared/core/FormInput";

// ===== Custom Hooks Imports =====
import { useTranslation } from "react-i18next";
import { useCustomForm } from "@/shared/hooks/useCustomForm";
import { useQuery } from "@tanstack/react-query";

// ===== Functional Imports =====
import { buildQueryParams, hasValue } from "@/shared/lib/utils/helper";

// ===== Icon Imports =====
import { FiEdit } from "react-icons/fi";

// ===== Constants Imports =====
import { initialExam, RollNoType } from "@/shared/services/examination";

// ===== Service Imports =====
import { readSessionYears } from "@/shared/services/examination";

// ===== Type Imports =====
import { type Exam, type SessionYear } from "@/shared/services/examination";
import Modal from "@/shared/core/Modal";

const AddEditExam = ({
  exam,
  setExam,
  isSubmitting,
  handleCancel,
  handleDelete,
  handleSubmit
}: {
  exam: Exam;
  isSubmitting: boolean;
  setExam: (key: string) => (value: any) => void;
  handleCancel: () => void;
  handleDelete: (exam: Exam) => void;
  handleSubmit: (exam: Exam) => void;
}): React.ReactNode => {
  // ===== Custom Hooks =====
  const { t } = useTranslation();
  const { register, submit } = useCustomForm();

  // ===== Query Hooks =====
  const { data: sessionsResponse, isLoading: isLoadingSessions } = useQuery({
    queryKey: ["sessions"],
    queryFn: () =>
      readSessionYears(
        buildQueryParams({
          // andConditions: [{ field: "is_deleted", operator: "=", value: false }],
          options: { limit: null, hideTotal: true }
        })
      )
  });
  const sessions = sessionsResponse?.data?.data ?? {};
  const sessionsOptions =
    Object.values(sessions).map((session: SessionYear) => ({
      value: session.id ?? "",
      label: session.name
    })) || [];

  // ===== State Hooks =====
  const [errorFields, setErrorFields] = React.useState<{ [key: string]: string }>({});

  // ===== Ref Hooks =====
  const initialValues = React.useRef<Exam>({
    id: exam?.id || initialExam.id,
    name: exam?.name || initialExam.name,
    description: exam?.description || initialExam.description,
    publish: exam?.publish || initialExam.publish,
    publish_result: exam?.publish_result || initialExam.publish_result,
    roll_no_type: exam?.roll_no_type || initialExam.roll_no_type
  });

  // ===== Validation =====
  const isValidData = exam?.name && Object.keys(errorFields).length === 0;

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

  // ===== Effect Hooks =====
  React.useEffect(() => {
    if (exam) {
      initialValues.current = exam;
    } else {
      initialValues.current = initialExam;
    }
  }, [exam]);

  return (
    <Modal
      open={true}
      onClose={handleCancel}
      title={hasValue(exam?.id) ? t("examination.examGroup.examList.form.editTitle") : t("examination.examGroup.examList.form.addTitle")}
      subTitle={t("examination.examGroup.examList.form.subtitle")}
      startIcon={<FiEdit size={28} className="bg-[#4E99AD]/10 text-[#4E99AD]" />}
    >
      <FormInput
        required
        type="text"
        {...register("name")}
        placeholder={t("examination.examGroup.examList.form.examNamePlaceholder")}
        onValidationError={handleInputError("name")}
        limit={50}
        label={t("examination.examGroup.examList.form.examName")}
        value={exam?.name || ""}
        onChange={setExam("name")}
      />
      <FormInput
        required
        type="select"
        loading={isLoadingSessions}
        options={sessionsOptions}
        {...register("session")}
        placeholder={t("examination.examGroup.examList.form.selectSessionPlaceholder")}
        onValidationError={handleInputError("session")}
        limit={50}
        label={t("examination.examGroup.examList.form.session")}
        value={exam?.session || ""}
        onChange={setExam("session")}
      />
      <Stack>
        <Typography variant="body2" color="text.secondary">
          {t("examination.examGroup.examList.form.publish")}
        </Typography>
        <Stack direction="row" gap={2} display="grid" gridTemplateColumns="repeat(auto-fill, minmax(200px, 1fr))">
          <FormInput
            sx={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "flex-end" }}
            type="checkbox"
            label={t("examination.examGroup.examList.form.publishExam")}
            value={exam?.publish || false}
            {...register("publish")}
            onChange={setExam("publish")}
          />
          <FormInput
            sx={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "flex-end" }}
            type="checkbox"
            label={t("examination.examGroup.examList.form.publishResult")}
            value={exam?.publish_result || false}
            {...register("publish_result")}
            onChange={setExam("publish_result")}
          />
        </Stack>
      </Stack>
      <Stack>
        <Typography variant="body2" color="text.secondary">
          {t("examination.examGroup.examList.form.rollNoType")}
        </Typography>
        <Stack direction="row" gap={2} display="grid" gridTemplateColumns="repeat(auto-fill, minmax(200px, 1fr))">
          <FormInput
            {...register("roll_no_type")}
            sx={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "flex-end" }}
            type="radio"
            radioValidValue={RollNoType.ADMIT_CARD}
            label={t("examination.examGroup.examList.form.admitCardRollNo")}
            value={exam?.roll_no_type}
            onChange={setExam("roll_no_type")}
          />
          <FormInput
            {...register("roll_no_type")}
            sx={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "flex-end" }}
            type="radio"
            radioValidValue={RollNoType.PROFILE}
            label={t("examination.examGroup.examList.form.profileRollNo")}
            value={exam?.roll_no_type}
            onChange={setExam("roll_no_type")}
          />
        </Stack>
      </Stack>
      <FormInput
        type="textarea"
        {...register("description")}
        label={t("examination.examGroup.examList.form.description")}
        rows={3}
        value={exam?.description || ""}
        placeholder={t("examination.examGroup.examList.form.descriptionPlaceholder")}
        onValidationError={handleInputError("description")}
      />
      <Stack justifyContent="space-between" direction="row" gap={2} padding={0.5}>
        {hasValue(exam?.id) ? <div></div> : <Stack />}
        <Stack justifyContent="space-between" direction="row" gap={2}>
          <Button variant="contained" color="secondary" onClick={() => handleCancel()}>
            {t("examination.examGroup.examList.form.buttons.cancel")}
          </Button>
          <Button
            variant="contained"
            color="primary"
            onClick={() => {
              const { isValid, values } = submit();
              if (isValid) handleSubmit(values as Exam);
            }}
            disabled={isSubmitting || !isValidData}
          >
            {isSubmitting
              ? hasValue(exam?.id)
                ? t("examination.examGroup.examList.form.buttons.updating")
                : t("examination.examGroup.examList.form.buttons.saving")
              : hasValue(exam?.id)
                ? t("examination.examGroup.examList.form.buttons.update")
                : t("examination.examGroup.examList.form.buttons.save")}
          </Button>
        </Stack>
      </Stack>
    </Modal>
  );
};

export default AddEditExam;
