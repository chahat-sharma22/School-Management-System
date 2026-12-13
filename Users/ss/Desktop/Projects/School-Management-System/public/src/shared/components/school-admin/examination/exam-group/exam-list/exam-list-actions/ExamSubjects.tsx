//
import React from "react";

// ===== MUI Imports =====
import Stack from "@mui/material/Stack";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";

// ===== Core Component Imports =====
import ButtonLoadingText from "@/shared/core/ButtonLoadingText";
import CustomTable from "@/shared/core/CustomTable";
import Loading from "@/shared/core/Loading";

// ===== Custom Hook Imports =====
import { useCustomForm } from "@/shared/hooks/useCustomForm";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";

// ===== Icons Imports =====
import { FaPlus } from "react-icons/fa";

// ===== Functional Imports =====
import {
  asObject,
  buildQueryParams,
  formatDate,
  formatTime,
  generateId,
  hasValue,
  insertIf
} from "@/shared/lib/utils/helper";
import dayjs from "dayjs";
import { showToast } from "@/shared/core/Toast";

// ===== Service Imports =====
import {
  createExamSubject,
  deleteExamSubject,
  readExamSubjects,
  readSubjects,
  updateExamSubject
} from "@/shared/services/examination";

// ===== Constant Imports =====
import { examSubjectsColumns } from "./constants";

import type { Exam, ExamSubject } from "@/shared/services/examination";

export type DefaultExamSubject = Record<
  string,
  Omit<ExamSubject, "id"> & { id: string | number; isNew?: boolean; isDeleted?: boolean }
>;
const ExamSubjects = ({ exam, handleCancel }: { exam: Exam; handleCancel: () => void }): React.ReactNode => {
  // ===== Custom Hook =====
  const { t } = useTranslation();
  const { register, submit } = useCustomForm();

  const {
    data: examSubjectsRes,
    isLoading: examSubjectsLoading,
    refetch: refetchExamSubjects
  } = useQuery({
    queryKey: ["exam-subjects-" + exam.id],
    queryFn: () =>
      readExamSubjects(
        buildQueryParams({
          andConditions: [
            { field: "exam", operator: "=", value: exam.id },
            { field: "exam_group", operator: "=", value: exam.examGroup?.id },
            { field: "is_deleted", operator: "=", value: false }
          ],
          options: {
            limit: null,
            hideTotal: true
          }
        })
      )
  });

  const defaultExamSubject = (): DefaultExamSubject => {
    const id = generateId();
    return {
      [id]: {
        id,
        exam: exam.id || 0,
        exam_group: exam.examGroup?.id || 0,
        isNew: true,
        isDeleted: false,
        subject: "",
        start_time: "",
        duration: "",
        date: "",
        credit_hours: "",
        room_no: "",
        marks_max: "",
        marks_min: ""
      }
    };
  };

  // ===== State Hook =====
  const [examSubjects, setExamSubjects] = React.useState<DefaultExamSubject>();
  const [loaders, setLoaders] = React.useState<{ save: boolean; initialLoading: boolean }>({
    save: false,
    initialLoading: true
  });

  // ===== React Query Hooks =====
  const { data: subjectsData } = useQuery({
    queryKey: ["subjects"],
    queryFn: () =>
      readSubjects({
        options: {
          limit: null,
          hideTotal: true
        }
      })
  });

  const subjectsOptions = Object.values(asObject(subjectsData?.data?.data)).map((subject) => ({
    value: subject.id,
    label: `${subject.name} (${subject.code})`
  }));

  // ===== Handler Functions =====
  const formatTimeForAPI = (timeValue: any): string => {
    if (!timeValue) return "";
    
    // If it's a dayjs object, format it directly
    if (dayjs.isDayjs(timeValue)) {
      return formatTime(timeValue, "HH:mm:ss");
    }
    
    // If it's a string
    if (typeof timeValue === "string") {
      // If it's already in HH:mm:ss format, return as is
      if (/^\d{2}:\d{2}:\d{2}$/.test(timeValue)) {
        return timeValue;
      }
      // If it's in HH:mm format, append :00
      if (/^\d{2}:\d{2}$/.test(timeValue)) {
        return `${timeValue}:00`;
      }
      // Try to parse and format
      const parsed = dayjs(timeValue);
      if (parsed.isValid()) {
        return formatTime(parsed, "HH:mm:ss");
      }
    }
    
    // Fallback: try to parse as date/time
    const parsed = dayjs(timeValue);
    if (parsed.isValid()) {
      return formatTime(parsed, "HH:mm:ss");
    }
    
    return "";
  };

  const handleExamSubjects = async (): Promise<void> => {
    const { isValid } = submit();
    if (!isValid) return;
    const createExamSubjects: ExamSubject[] = [];
    const updateExamSubjects: ExamSubject[] = [];
    const deleteExamSubjects: ExamSubject[] = [];
    Object.values(asObject(examSubjects)).forEach((subject: any) => {
      const updatedSubject: ExamSubject = {
        ...insertIf(subject.id, { id: subject.id }),
        subject: subject.subject,
        duration: subject.duration,
        exam: exam.id || 0,
        exam_group: exam.examGroup?.id || 0,
        start_time: formatTimeForAPI(subject.start_time),
        date: formatDate(subject.date),
        credit_hours: subject.credit_hours,
        room_no: subject.room_no,
        marks_max: subject.marks_max,
        marks_min: subject.marks_min
      };
      if (subject?.isNew && !subject?.isDeleted) {
        createExamSubjects.push(updatedSubject);
      } else if (subject?.isDeleted && !subject?.isNew) {
        deleteExamSubjects.push(updatedSubject);
      } else if (!subject?.isNew && !subject?.isDeleted) {
        updateExamSubjects.push(updatedSubject);
      }
    });
    setLoaders((prevState) => ({ ...prevState, save: true }));

    let hasError = false;
    const [createResults, updateResults, deleteResults] = await Promise.all([
      Promise.all(createExamSubjects.map((subject) => createExamSubject(subject))),
      Promise.all(updateExamSubjects.map((subject) => updateExamSubject(subject))),
      Promise.all(deleteExamSubjects.map((subject) => deleteExamSubject(subject)))
    ]);
    const allResults = [...createResults, ...updateResults, ...deleteResults];
    hasError = allResults.some((item) => item?.error);

    await refetchExamSubjects();
    if (hasError) {
      showToast("error", t("Failed to save exam subjects"));
    } else {
      handleCancel();
      showToast("success", t("Exam subjects saved successfully"));
    }
    setLoaders((prevState) => ({ ...prevState, save: false }));
  };

  // ===== Effect Hook =====
  React.useEffect(
    () => {
      setExamSubjects(
        hasValue(asObject(examSubjectsRes?.data?.data))
          ? (asObject(examSubjectsRes?.data?.data) as DefaultExamSubject)
          : defaultExamSubject()
      );
      if (examSubjectsRes) setLoaders((prevState) => ({ ...prevState, initialLoading: false }));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [examSubjectsRes]
  );

  return (
    <Stack gap={2}>
      {/* ===== Exam Group Content ===== */}
      <Stack gap={2} display="grid" gridTemplateColumns="repeat(auto-fill, minmax(210px, 1fr))">
        <Stack padding={2} gap={1}>
          <Typography fontWeight="bold">{t("Exam")}</Typography>
          <Typography>{exam?.name}</Typography>
        </Stack>
        <Stack padding={2} gap={1}>
          <Typography fontWeight="bold">{t("Exam Group")}</Typography>
          <Typography>{exam?.examGroup?.name}</Typography>
        </Stack>
      </Stack>
      <Divider />
      <Stack direction="row" gap={2} padding={0.5} justifyContent="flex-end">
        <Button
          onClick={() =>
            setExamSubjects({
              ...examSubjects,
              ...defaultExamSubject()
            })
          }
        >
          <FaPlus size={16} /> &nbsp; {t("Add Exam Subject")}
        </Button>
      </Stack>
      {examSubjectsLoading ? (
        <Loading />
      ) : (
        <React.Fragment>
          <CustomTable
            data={Object.values(asObject(examSubjects)).filter((subject) => !subject.isDeleted)}
            columns={examSubjectsColumns({ register, setExamSubjects, subjectsOptions, t })}
            loading={loaders.initialLoading}
            showPagination={false}
            sx={{ ".custom-table-body-cell": { padding: "6px", verticalAlign: "text-top" } }}
          />
          <Stack direction="row" padding={0.5} justifyContent="flex-end" gap={2}>
            <Button color="secondary" onClick={handleCancel}>
              {t("Cancel")}
            </Button>
            <Button onClick={handleExamSubjects} disabled={loaders.save}>
              <ButtonLoadingText text={t(loaders.save ? "Saving" : "Save")} loading={loaders.save} />
            </Button>
          </Stack>
        </React.Fragment>
      )}
    </Stack>
  );
};

export default ExamSubjects;
