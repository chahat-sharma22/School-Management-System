//
import React from "react";

// ===== MUI Imports =====
import Stack from "@mui/material/Stack";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";

// ===== Core Component Imports =====
import ButtonLoadingText from "@/shared/core/ButtonLoadingText";
import FormInput from "@/shared/core/FormInput";
import CustomTable from "@/shared/core/CustomTable";

// ===== Custom Hook Imports =====
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";

// ===== Service Imports =====
import { readClasses, readStudents } from "@/shared/services/student";
import { assignStudents } from "@/shared/services/examination";

// ===== Functional Imports =====
import { showToast } from "@/shared/core/Toast";
import { asArray, buildQueryParams } from "@/shared/lib/utils/helper";

// ===== Constants Imports =====
import { assignStudentsColumns } from "./constants";

// ===== Type Imports =====
import type { Exam, ExamStudent } from "@/shared/services/examination";
import type { Class, Section, StudentData } from "@/shared/services/student";

const AssignStudents = ({ exam, handleCancel }: { exam: Exam; handleCancel: () => void }): React.ReactNode => {
  // ===== Custom Hook =====
  const { t } = useTranslation();

  // ===== Query =====
  const { data: classesRes, isLoading: isLoadingClasses } = useQuery({
    queryKey: ["classes"],
    queryFn: () => readClasses({ options: { limit: null, hideTotal: true } })
  });

  // ===== State Hook =====
  const [pagination, setPagination] = React.useState<{ page: number; limit: number }>({ page: 1, limit: 5 });
  const [studentsData, setStudentsData] = React.useState<{ data: Record<string, StudentData>; total: number }>({
    data: {},
    total: 0
  });
  const [assignedStudents, setAssignedStudents] = React.useState<Record<string, boolean>>({});
  const [loaders, setLoaders] = React.useState<{ search: boolean; assign: boolean; paginationSearch: boolean }>({
    search: false,
    assign: false,
    paginationSearch: false
  });
  const [classSection, setClassSection] = React.useState<{ class: string; section: string }>({
    class: "",
    section: ""
  });

  // ===== Constants =====
  const classes: Record<string, Class> = asArray<Class>(classesRes?.data?.data).reduce(
    (acc: Record<string, Class>, curr: Class) => {
      acc["class-" + curr.id] = curr;
      return acc;
    },
    {}
  );

  const classesOptions = Object.values(classes).map((classData) => ({
    value: classData.id as number,
    label: classData.name as string
  }));

  const sectionsOptions =
    (() => {
      const rawSections = asArray<Section>(classes["class-" + classSection.class]?.sectionsData);
      const uniqueSections = rawSections.filter(
        (section, index, arr) => section && arr.findIndex((s) => s?.id === section?.id) === index
      );
      return uniqueSections.map((section) => ({
        value: section.id as number,
        label: section.name as string
      }));
    })() || [];

  const isValidDataForSearch = classSection.class && classSection.section;

  const handleSearch = React.useCallback(
    async (isPaginationSearch?: boolean): Promise<void> => {
      if (!isValidDataForSearch) return;
      setLoaders((prevState) => ({
        ...prevState,
        search: true && !isPaginationSearch,
        paginationSearch: true
      }));
      const { data: studentsData } = await readStudents(
        buildQueryParams({
          andConditions: [
            { field: "class_", operator: "=", value: classSection.class },
            { field: "section", operator: "=", value: classSection.section },
            { field: "is_deleted", operator: "=", value: false }
          ],
          options: {
            ...pagination,
            fields: [
              "first_name",
              "last_name",
              "admission_no",
              "roll_number",
              "gender",
              "parents.father_name",
              "exam_student",
              "exam_student.exam"
            ]
          }
        })
      );
      setStudentsData({
        data: asArray<StudentData>(studentsData?.data)?.reduce(
          (acc: Record<string, StudentData>, curr: StudentData) => {
            acc[curr.id as number] = curr;
            return acc;
          },
          {}
        ),
        total: studentsData?.total
      });
      setAssignedStudents(
        asArray<StudentData>(studentsData?.data)?.reduce((acc: Record<string, boolean>, curr: StudentData) => {
          acc[curr.id as number] = asArray(curr?.["exam_student."]?.map((item: ExamStudent) => item.exam))?.includes(
            exam.id
          );
          return acc;
        }, {})
      );
      setLoaders((prevState) => ({ ...prevState, search: false, paginationSearch: false }));
    },
    [isValidDataForSearch, classSection.class, classSection.section, pagination, exam.id]
  );

  const handleAssignStudents = async (): Promise<void> => {
    if (Object.keys(assignedStudents).length === 0) return;
    setLoaders((prevState) => ({ ...prevState, assign: true }));
    const assignExamToStudents: number[] = [];
    const unassignExamFromStudents: number[] = [];
    Object.keys(assignedStudents).forEach((student) => {
      if (assignedStudents[student]) {
        assignExamToStudents.push(Number(student));
      } else {
        unassignExamFromStudents.push(Number(student));
      }
    });
    const { error } = await assignStudents({
      id: exam.id,
      exam_student: [
        [
          "create",
          assignExamToStudents.map((student) => ({
            student: Number(student),
            class_: classSection.class,
            section: classSection.section
          }))
        ],
        [
          "delete",
          unassignExamFromStudents?.flatMap(
            (student) =>
              studentsData?.data?.[student]?.["exam_student."]?.find((item: ExamStudent) => item.exam === exam.id)
                ?.id || []
          )
        ]
      ]
    });
    if (error) {
      showToast("error", t("Failed to assign students"));
      handleCancel();
    } else {
      showToast("success", t("Students assigned successfully"));
      handleCancel();
    }
    setLoaders((prevState) => ({ ...prevState, assign: false }));
  };

  // ===== Effect Hook =====
  React.useEffect(() => {
    handleSearch(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagination]);

  return (
    <Stack gap={2}>
      <Stack display="grid" gridTemplateColumns="repeat(auto-fill, minmax(260px, 1fr))" gap={2}>
        <FormInput
          required
          label={t("Class")}
          type="select"
          options={classesOptions}
          loading={isLoadingClasses}
          onChange={(value) => setClassSection({ class: value as string, section: "" })}
          value={classSection.class}
          placeholder={t("Select Class")}
          name="class"
        />
        <FormInput
          required
          label={t("Section")}
          type="select"
          options={sectionsOptions}
          loading={isLoadingClasses}
          onChange={(value) => setClassSection({ ...classSection, section: value as string })}
          value={classSection.section}
          placeholder={t("Select Section")}
          name="section"
        />
      </Stack>
      <Stack direction="row" gap={2} padding={0.5} justifyContent="flex-end">
        <Button color="secondary" onClick={handleCancel}>
          {t("Cancel")}
        </Button>
        <Button onClick={() => handleSearch()} disabled={!isValidDataForSearch || loaders.search}>
          <ButtonLoadingText text={t(loaders.search ? "Searching" : "Search")} loading={loaders.search} />
        </Button>
      </Stack>
      <Divider />
      <CustomTable
        data={Object.values(studentsData.data)}
        columns={assignStudentsColumns({ assignedStudents, setAssignedStudents, studentsData, t })}
        loading={loaders.paginationSearch}
        totalItems={studentsData.total}
        pagination={pagination}
        onPaginationChange={setPagination}
      />
      <Stack direction="row" padding={0.5} justifyContent="flex-end">
        <Button
          onClick={handleAssignStudents}
          disabled={loaders.assign || !Object.values(assignedStudents).some(Boolean)}
        >
          <ButtonLoadingText text={t(loaders.assign ? "Assigning" : "Assign")} loading={loaders.assign} />
        </Button>
      </Stack>
    </Stack>
  );
};

export default AssignStudents;
