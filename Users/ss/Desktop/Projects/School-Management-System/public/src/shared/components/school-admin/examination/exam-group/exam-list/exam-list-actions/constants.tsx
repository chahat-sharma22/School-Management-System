import React from "react";
import { FiMinus } from "react-icons/fi";
import { asArray, toTitleCase } from "@/shared/lib/utils/helper";
import { Checkbox, Stack } from "@mui/material";
import type { Column } from "@/shared/core/CustomTable";
import FormInput from "@/shared/core/FormInput";
import { TableListActionButton } from "@/shared/core/TableListActions";
import { RiDeleteBin5Fill } from "react-icons/ri";
import type { DefaultExamSubject } from "./ExamSubjects";
import { useTranslation } from "react-i18next";

export const assignStudentsColumns = ({
  assignedStudents,
  setAssignedStudents,
  studentsData,
  t
}: {
  assignedStudents: Record<string, boolean>;
  setAssignedStudents: (value: any) => void;
  studentsData: { total: number };
  t: any;
}): Column<any>[] => {
  return [
    {
      header: (
        <Stack direction="row" gap={1} alignItems="center">
          <Checkbox
            onChange={(e) =>
              setAssignedStudents((prevState: any) =>
                Object.keys(prevState).reduce((acc, key) => ({ ...acc, [key]: e.target.checked }), {})
              )
            }
            sx={{ marginY: -1 }}
            checked={studentsData.total > 0 && Object.values(assignedStudents).every((value) => value)}
            indeterminate={
              studentsData.total > 0 &&
              Object.values(assignedStudents).some((value) => value) &&
              !Object.values(assignedStudents).every((value) => value)
            }
          />
        </Stack>
      ),
      accessor: "id",
      width: "60px",
      cell: (value: string): React.ReactNode => (
        <Checkbox
          checked={assignedStudents[value]}
          onChange={(e) => setAssignedStudents((prevState: any) => ({ ...prevState, [value]: e.target.checked }))}
        />
      )
    },
    { header: t("examination.examGroup.examListActions.assignStudents.table.admissionNo"), accessor: "admission_no" },
    { header: t("examination.examGroup.examListActions.assignStudents.table.studentName"), accessor: "name" },
    {
      header: t("examination.examGroup.examListActions.assignStudents.table.fatherName"),
      accessor: "parents.",
      cell: (value: any): React.ReactNode => <span>{asArray(value)?.[0]?.father_name || <FiMinus size={16} />}</span>
    },
    { header: t("examination.examGroup.examListActions.assignStudents.table.rollNo"), accessor: "roll_number" },
    { header: t("examination.examGroup.examListActions.assignStudents.table.gender"), accessor: "gender", cell: (value: string): React.ReactNode => toTitleCase(value || "") }
  ];
};

export const examSubjectsColumns = ({
  register,
  setExamSubjects,
  subjectsOptions,
  t
}: {
  register: any;
  setExamSubjects: any;
  subjectsOptions: any;
  t: any;
}): Column<any>[] => {
  return [
    {
      header: t("examination.examGroup.examListActions.examSubjects.table.subject"),
      accessor: "id",
      width: "175px",
      cell: (id: string, row: DefaultExamSubject, array: any): React.ReactNode => (
        <FormInput
          required
          {...register(`${id}-subject`)}
          type="select"
          label={t("examination.examGroup.examListActions.examSubjects.table.subject")}
          showLabel={false}
          onChange={(value: any) => {
            setExamSubjects((prevState: any) => {
              const newState = { ...prevState };
              newState[row.isNew ? id : "exam-subject-" + id].subject = value;
              return { ...newState };
            });
          }}
          value={row.subject}
          placeholder={t("examination.examGroup.examListActions.examSubjects.table.selectSubjectPlaceholder")}
        options={subjectsOptions?.flatMap((option: any) =>
          array?.find((item: any) => item.subject === option.value)?.id ? { ...option, disabled: true } : option
        )}
      />
    )
  },
    {
      header: t("examination.examGroup.examListActions.examSubjects.table.date"),
      accessor: "id",
      width: "175px",
      cell: (id: string, row: DefaultExamSubject): React.ReactNode => (
        <FormInput
          required
          {...register(`${id}-date`)}
          label={t("examination.examGroup.examListActions.examSubjects.table.date")}
          showLabel={false}
        type="date"
        forceQuickChange
        onChange={(value: any) => {
          setExamSubjects((prevState: any) => {
            const newState = { ...prevState };
            newState[row.isNew ? id : "exam-subject-" + id].date = value;
            return { ...newState };
          });
        }}
        value={row.date}
      />
    )
  },
      {
        header: t("examination.examGroup.examListActions.examSubjects.table.startTime"),
        accessor: "id",
        width: "175px",
        cell: (id: string, row: DefaultExamSubject): React.ReactNode => (
          <FormInput
            required
            {...register(`${id}-start_time`)}
            label={t("examination.examGroup.examListActions.examSubjects.table.startTime")}
            showLabel={false}
        forceQuickChange
        type="time"
        onChange={(value: any) => {
          setExamSubjects((prevState: any) => {
            const newState = { ...prevState };
            newState[row.isNew ? id : "exam-subject-" + id].start_time = value;
            return { ...newState };
          });
        }}
        value={row.start_time}
      />
    )
  },
        {
          header: t("examination.examGroup.examListActions.examSubjects.table.duration"),
          accessor: "id",
          width: "175px",
          cell: (id: string, row: DefaultExamSubject): React.ReactNode => (
            <FormInput
              required
              {...register(`${id}-duration`)}
              label={t("examination.examGroup.examListActions.examSubjects.table.duration")}
              showLabel={false}
              type="text"
              placeholder={t("examination.examGroup.examListActions.examSubjects.table.durationPlaceholder")}
        onChange={(value: any) => {
          setExamSubjects((prevState: any) => {
            const newState = { ...prevState };
            newState[row.isNew ? id : "exam-subject-" + id].duration = value;
            return { ...newState };
          });
        }}
        value={row.duration}
      />
    )
  },
          {
            header: t("examination.examGroup.examListActions.examSubjects.table.creditHours"),
            accessor: "id",
            width: "175px",
            cell: (id: string, row: DefaultExamSubject): React.ReactNode => (
              <FormInput
                required
                {...register(`${id}-credit_hours`)}
                label={t("examination.examGroup.examListActions.examSubjects.table.creditHours")}
                showLabel={false}
                type="number"
                decimal={2}
                placeholder={t("examination.examGroup.examListActions.examSubjects.table.creditHoursPlaceholder")}
        onChange={(value: any) => {
          setExamSubjects((prevState: any) => {
            const newState = { ...prevState };
            newState[row.isNew ? id : "exam-subject-" + id].credit_hours = value;
            return { ...newState };
          });
        }}
        value={row.credit_hours}
      />
    )
  },
            {
              header: t("examination.examGroup.examListActions.examSubjects.table.roomNo"),
              accessor: "id",
              width: "175px",
              cell: (id: string, row: DefaultExamSubject): React.ReactNode => (
                <FormInput
                  required
                  {...register(`${id}-room_no`)}
                  label={t("examination.examGroup.examListActions.examSubjects.table.roomNo")}
                  showLabel={false}
                  type="text"
                  placeholder={t("examination.examGroup.examListActions.examSubjects.table.roomNoPlaceholder")}
        onChange={(value: any) => {
          setExamSubjects((prevState: any) => {
            const newState = { ...prevState };
            newState[row.isNew ? id : "exam-subject-" + id].room_no = value;
            return { ...newState };
          });
        }}
        value={row.room_no}
      />
    )
  },
              {
                header: t("examination.examGroup.examListActions.examSubjects.table.maxMarks"),
                accessor: "id",
                width: "175px",
                cell: (id: string, row: DefaultExamSubject): React.ReactNode => (
                  <FormInput
                    required
                    {...register(`${id}-marks_max`)}
                    label={t("examination.examGroup.examListActions.examSubjects.table.maxMarks")}
                    showLabel={false}
                    type="number"
                    placeholder={t("examination.examGroup.examListActions.examSubjects.table.maxMarksPlaceholder")}
        decimal={2}
        fillDecimal
        min={0}
        onChange={(value: any) => {
          setExamSubjects((prevState: any) => {
            const newState = { ...prevState };
            newState[row.isNew ? id : "exam-subject-" + id].marks_max = value;
            return { ...newState };
          });
        }}
        value={row.marks_max}
      />
    )
  },
                {
                  header: t("examination.examGroup.examListActions.examSubjects.table.minMarks"),
                  accessor: "id",
                  width: "175px",
                  cell: (id: string, row: DefaultExamSubject): React.ReactNode => (
                    <FormInput
                      required
                      {...register(`${id}-marks_min`)}
                      label={t("examination.examGroup.examListActions.examSubjects.table.minMarks")}
                      showLabel={false}
                      type="number"
                      placeholder={t("examination.examGroup.examListActions.examSubjects.table.minMarksPlaceholder")}
        decimal={2}
        fillDecimal
        min={0}
        max={row.marks_max || 0}
        onChange={(value: any) => {
          setExamSubjects((prevState: any) => {
            const newState = { ...prevState };
            newState[row.isNew ? id : "exam-subject-" + id].marks_min = value;
            return { ...newState };
          });
        }}
        value={row.marks_min}
      />
    )
  },
                  {
                    header: "",
                    accessor: "id",
                    width: "60px",
                    align: "center",
                    cell: (id: string, row: DefaultExamSubject): React.ReactNode => (
                      <TableListActionButton
                        title={t("examination.examGroup.examListActions.examSubjects.table.delete")}
                        icon={<RiDeleteBin5Fill color="#fe5757" size={22} />}
                        onClick={() => {
                          setExamSubjects((prevState: any) => {
                            const newState = { ...prevState };
                            newState[row.isNew ? id : "exam-subject-" + id].isDeleted = true;
                            return { ...newState };
                          });
                        }}
                      />
                    )
                  }
  ];
};
