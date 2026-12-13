import React from "react";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ROLL_NO_TYPE_OPTIONS } from "@/shared/services/examination";
import FormInput from "@/shared/core/FormInput";
import TableListActions, { TableListActionButton } from "@/shared/core/TableListActions";
import { FaExclamationCircle } from "react-icons/fa";
import { FaTags, FaBookBookmark, FaRegNewspaper, FaComment } from "react-icons/fa6";
import type { Column } from "@/shared/core/CustomTable";
import type { Exam, RollNoType, SessionYear } from "@/shared/services/examination";
import { BiSolidSpreadsheet } from "react-icons/bi";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

const actions = getModuleActions("Examinations", "Exam Group");
import { useTranslation } from "react-i18next";

export enum ExamActions {
  ASSIGN = "assign",
  SUBJECTS = "subjects",
  MARKS = "marks",
  TEACHER_REMARKS = "teacher_remarks",
  GENERATE_RANK = "generate_rank",
  NULL = ""
}

export const getExamListColumns = ({
  onEdit,
  onDelete,
  handleActions,
  t
}: {
  onEdit: (exam: Exam) => void;
  onDelete: (exam: Exam) => void;
  handleActions: (action: ExamActions, exam: Exam) => void;
  t: any;
}): Column<Exam>[] => {
  // const { t } = useTranslation();
  return [
    {
      header: t("examination.examGroup.examList.table.serialNo"),
      accessor: "serialNo",
      width: "80px",
      align: "center"
    },
    { header: t("examination.examGroup.examList.table.name"), accessor: "name", minWidth: "240px" },
    {
      header: t("examination.examGroup.examList.table.session"),
      accessor: "sessionYear",
      minWidth: "120px",
      align: "center",
      cell: (session: SessionYear): React.ReactNode => (
        <Typography fontSize="13.6px !important">{session?.name}</Typography>
      )
    },
    {
      header: t("examination.examGroup.examList.table.publishExam"),
      accessor: "publish",
      width: "140px",
      align: "center",
      cell: (value): React.ReactNode =>
        value ? (
          <FormInput type="checkbox" disabled value={value} />
        ) : (
          <Stack padding="9px">
            <FaExclamationCircle size={21} color="#00000042" />
          </Stack>
        )
    },
    {
      header: t("examination.examGroup.examList.table.publishResult"),
      accessor: "publish_result",
      width: "140px",
      align: "center",
      cell: (value): React.ReactNode =>
        value ? (
          <FormInput type="checkbox" disabled value={value} />
        ) : (
          <Stack padding="9px">
            <FaExclamationCircle size={21} color="#00000042" />
          </Stack>
        )
    },
    { header: t("examination.examGroup.examList.table.description"), accessor: "description", width: "220px" },
    {
      header: t("examination.examGroup.examList.table.rollNoType"),
      accessor: "roll_no_type",
      minWidth: "160px",
      cell: (value: RollNoType): React.ReactNode => (
        <Typography fontSize="13.6px !important">{ROLL_NO_TYPE_OPTIONS[value]}</Typography>
      )
    },
    {
      header: t("examination.examGroup.examList.table.action"),
      accessor: "action",
      minWidth: "280px",
      align: "center",
      cell: (_: unknown, exam: Exam): React.ReactNode => (
        <TableListActions
          onEdit={() => onEdit(exam)}
          onDelete={() => onDelete(exam)}
          actions={
            <React.Fragment>
              {actions.includes("Assign / View student") && (
                <TableListActionButton
                  title={t("examination.examGroup.examListActions.assignStudents.title")}
                  icon={<FaTags size={20} color="#4E99AD" />}
                  onClick={() => handleActions(ExamActions.ASSIGN, exam)}
                />
              )}
              {actions.includes("Exam Subject") && (
                <TableListActionButton
                  title={t("examination.examGroup.examListActions.examSubjects.title")}
                  icon={<FaBookBookmark size={20} color="#4E99AD" />}
                  onClick={() => handleActions(ExamActions.SUBJECTS, exam)}
                />
              )}
              {actions.includes("Exam Marks") && (
                <TableListActionButton
                  title={t("examination.examGroup.examListActions.examMarks.title")}
                  icon={<FaRegNewspaper size={24} className="text-[#4E99AD]" />}
                  onClick={() => handleActions(ExamActions.MARKS, exam)}
                />
              )}
              {actions.includes("Teacher Remark") && (
                <TableListActionButton
                  title={t("examination.examGroup.examListActions.teacherRemarks.title")}
                  icon={<FaComment size={24} className="text-[#4E99AD]" />}
                  onClick={() => handleActions(ExamActions.TEACHER_REMARKS, exam)}
                />
              )}
              {actions.includes("Generate Rank") && (
                <TableListActionButton
                  title={t("examination.examGroup.examListActions.generateRank.title")}
                  icon={<BiSolidSpreadsheet size={24} className="text-[#4E99AD]" />}
                  onClick={() => handleActions(ExamActions.GENERATE_RANK, exam)}
                />
              )}
            </React.Fragment>
          }
        />
      )
    }
  ];
};
