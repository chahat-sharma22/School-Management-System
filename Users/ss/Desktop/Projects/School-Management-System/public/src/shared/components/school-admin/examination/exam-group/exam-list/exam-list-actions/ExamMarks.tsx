import React from "react";
import Stack from "@mui/material/Stack";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";
import Checkbox from "@mui/material/Checkbox";
import TextField from "@mui/material/TextField";
import CustomTable from "@/shared/core/CustomTable";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { FaPlus } from "react-icons/fa";
import { FaRegNewspaper } from "react-icons/fa6";
import type { Exam } from "@/shared/services/examination";
import {
  readExamSubjects,
  fetchStudentsByMarks,
  saveExamMarks,
  updateExamMarks,
  readSessionYears
} from "@/shared/services/examination";
import { showToast } from "@/shared/core/Toast";
import { asObject, buildQueryParams, formatTime } from "@/shared/lib/utils/helper";
import Modal from "@/shared/core/Modal";
import FormInput from "@/shared/core/FormInput";
import { fetchClasses, fetchSections } from "@/lib/api/academics/classes";

const ExamMarks = ({ exam, handleCancel }: { exam: Exam; handleCancel: () => void }): React.ReactNode => {
  const { t } = useTranslation();
  const router = useRouter();
  const [pagination, setPagination] = React.useState({ page: 1, limit: 10 });
  const [openMarksModal, setOpenMarksModal] = React.useState(false);
  const [selectedRow, setSelectedRow] = React.useState<any | null>(null);
  const [classId, setClassId] = React.useState<number | null>(null);
  const [sectionId, setSectionId] = React.useState<number | null>(null);
  const [sessionId, setSessionId] = React.useState<number | null>(null);
  const [sessions, setSessions] = React.useState<any[]>([]);
  const [classes, setClasses] = React.useState<any[]>([]);
  const [sections, setSections] = React.useState<any[]>([]);
  const [studentsLoading, setStudentsLoading] = React.useState(false);
  const [students, setStudents] = React.useState<any[]>([]);
  const [studentMarks, setStudentMarks] = React.useState<{
    [key: string]: { marks: string; note: string; absent: boolean };
  }>({});
  const [saving, setSaving] = React.useState(false);
  const [dirtyRows, setDirtyRows] = React.useState<Record<string, boolean>>({});
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, { marks?: string }>>({});

  const examSubjectsColumns = [
    {
      header: "Subject",
      accessor: "subjectName",
      width: "160px",
      cell: (value: any) =>
        value?.name ? `${value.name}${value.code ? ` (${value.code})` : ""}` : String(value ?? "-")
    },
    { header: "Date", accessor: "date", width: "120px" },
    {
      header: "Start Time",
      accessor: "start_time",
      width: "120px",
      cell: (value: any) => formatTime(value)
    },
    { header: "Duration", accessor: "duration", width: "120px" },
    {
      header: "Credit Hours",
      accessor: "credit_hours",
      width: "120px",
      cell: (value: any) => String(value ?? "")
    },
    { header: "Room No", accessor: "room_no", width: "120px" },
    { header: "Max Marks", accessor: "marks_max", width: "120px" },
    { header: "Min Marks", accessor: "marks_min", width: "120px" },
    {
      header: "Enter Marks",
      accessor: "actions",
      width: "120px",
      cell: (_: any, row: any) => (
        <Button
          size="small"
          onClick={() => {
            setSelectedRow(row);
            setOpenMarksModal(true);
          }}
        >
          <FaRegNewspaper size={16} />
        </Button>
      )
    }
  ];
  const { data: examSubjectsRes, isLoading: examSubjectsLoading } = useQuery({
    queryKey: ["exam-subjects-marks", exam?.id, pagination.page, pagination.limit],
    queryFn: () =>
      readExamSubjects(
        buildQueryParams({
          andConditions: [
            { field: "exam", operator: "=", value: exam.id },
            { field: "exam_group", operator: "=", value: exam.examGroup?.id },
            { field: "is_deleted", operator: "=", value: false }
          ],
          options: {
            page: pagination.page,
            limit: pagination.limit,
            hideTotal: false
          }
        })
      )
  });

  // Load classes for modal
  React.useEffect(() => {
    (async () => {
      try {
        const [res, sessionsRes] = await Promise.all([
          fetchClasses(),
          readSessionYears({ options: { limit: null, hideTotal: true } })
        ]);
        const list = Array.isArray(res) ? res : res?.result || [];
        setClasses(list);
        const sessionsObj = sessionsRes?.data?.data || {};
        const sessionsRaw = Object.values(sessionsObj) as any[];
        const normalizedSessions = sessionsRaw.map((s: any) => {
          const startYear = s?.start_date?.year || String(s?.name)?.split("-")?.[0];
          const endYear = s?.end_date?.year || String(s?.name)?.split("-")?.[1];
          return { id: Number(s?.id), label: `${startYear}-${endYear}` } as const;
        });
        setSessions(normalizedSessions);
      } catch {}
    })();
  }, []);

  // Load sections when class changes
  React.useEffect(() => {
    (async () => {
      if (!classId) {
        setSections([]);
        setSectionId(null);
        return;
      }
      try {
        const res = await fetchSections([Number(classId)]);
        const list = Array.isArray(res) ? res : res?.result || [];
        // Get sections from both possible fields and merge them, then deduplicate
        const sec1 = Array.isArray(list?.[0]?.["sections."]) ? list[0]["sections."] : [];
        const sec2 = Array.isArray(list?.[0]?.sections) ? list[0].sections : [];
        // Merge both arrays and deduplicate
        const allSections = [...sec1, ...sec2];
        const normalized = allSections.map((s: any) => ({ id: Number(s?.id || s), name: s?.name || String(s) }));
        // Deduplicate sections by ID to prevent duplicates
        const uniqueSections = normalized.filter((section, index, self) => 
          index === self.findIndex((s) => s.id === section.id)
        );
        setSections(uniqueSections);
      } catch {}
    })();
    // Clear previous search data on class change
    setStudents([]);
    setStudentMarks({});
    setDirtyRows({});
    setFieldErrors({});
  }, [classId]);

  // Clear data on section/session change as well
  React.useEffect(() => {
    setStudents([]);
    setStudentMarks({});
    setDirtyRows({});
    setFieldErrors({});
  }, [sectionId, sessionId]);
  const searchStudents = async (): Promise<void> => {
    if (!classId || !sectionId || !sessionId) return;
    setStudentsLoading(true);
    try {
      const res = await fetchStudentsByMarks({
        classId,
        sectionId,
        examId: Number(exam?.id),
        sessionId: sessionId ?? undefined,
        examSubjectId: selectedRow?.id ? Number(selectedRow.id) : undefined
      });
      const raw = Array.isArray(res?.data) ? res.data : Array.isArray((res as any)?.result) ? (res as any).result : [];
      const rows = raw.map((item: any, idx: number) => {
        const student = item?.["student."] || {};
        const parentsArr = Array.isArray(student?.["parents."]) ? student?.["parents."] : [];
        const categoryObj = student?.["category."] || {};
        const marksDetailsArr = Array.isArray(item?.["exam_marks."]) ? item?.["exam_marks."] : [];
        const marksDetails = marksDetailsArr?.[0] || {};
        return {
          id: item?.id ?? idx, // This is the exam_student ID
          student_id: student?.id, // This is the actual student ID
          admission_no: student?.admission_no ?? "",
          roll_number: student?.roll_number ?? "",
          student_name: student?.first_name ?? "",
          father_name: parentsArr?.[0]?.father_name ?? "",
          category: categoryObj?.name ?? "",
          gender: student?.gender ?? "",
          exam_marks: marksDetailsArr,
          attendance: Boolean(marksDetails?.attendance),
          note: marksDetails?.note ?? "",
          marks_value: typeof marksDetails?.marks === "number" ? marksDetails.marks : Number(marksDetails?.marks) || ""
        };
      });
      setStudents(rows);
      // Initialize student marks state
      const initialMarks: { [key: string]: { marks: string; note: string; absent: boolean } } = {};
      rows.forEach((student: any) => {
        const existingMarks = student.exam_marks?.[0];
        initialMarks[student.id] = {
          marks:
            student?.marks_value !== undefined && student?.marks_value !== null
              ? String(student.marks_value)
              : existingMarks?.marks?.toString() || "",
          note: student?.note || existingMarks?.note || "",
          absent:
            (typeof existingMarks?.attendance === "boolean"
              ? existingMarks.attendance
              : Boolean(student?.attendance)) || false
        };
      });
      setStudentMarks(initialMarks);
    } finally {
      setStudentsLoading(false);
    }
  };

  const handleMarksChange = (studentId: string, field: "marks" | "note" | "absent", value: string | boolean) => {
    setStudentMarks((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [field]: value
      }
    }));
    setDirtyRows((prev) => ({ ...prev, [studentId]: true }));
    if (field === "marks") {
      setFieldErrors((prev) => ({ ...prev, [studentId]: { ...prev[studentId], marks: undefined } }));
    }
  };

  const handleSaveMarks = async () => {
    if (!selectedRow?.id || !classId || !sectionId || !sessionId) {
      console.error("Missing required data for saving marks");
      return;
    }

    setSaving(true);
    try {
      // Validation: every row must have attendance or marks
      let hasError = false;
      const newErrors: Record<string, { marks?: string }> = {};
      students.forEach((student) => {
        const marksInfo = studentMarks[student.id] || {};
        const isAbsent = Boolean(marksInfo.absent);
        const marksProvided = String(marksInfo.marks ?? "").trim() !== "";
        if (!isAbsent && !marksProvided) {
          hasError = true;
          newErrors[student.id] = { marks: t("Marks Required") };
        }
      });
      if (hasError) {
        // setFieldErrors(prev => ({ ...prev, ...newErrors }));
        showToast("error", t("Marks are required"));
        return;
      }

      // Build payload only for edited rows
      const dirtyOnly = students.filter((s) => dirtyRows[s.id]);
      const marksData = dirtyOnly.map((student) => {
        const marksInfo = studentMarks[student.id];
        const existingMarks = student.exam_marks?.[0];

        return {
          student: student.student_id, // Use actual student ID
          exam_subject: selectedRow.id, // exam subject ID
          class_: classId,
          section: sectionId,
          session: sessionId,
          attendance: marksInfo?.absent || false,
          marks: marksInfo?.absent ? 0 : parseFloat(marksInfo?.marks || "0") || 0,
          note: marksInfo?.note || "",
          exam_student: student.id, // exam_student ID (this is the exam_student record ID)
          mark_line_id: existingMarks?.id
        };
      });

      // Separate create vs update for dirty rows only
      const updateData = marksData
        .filter((mark) => !!mark.mark_line_id)
        .map((mark) => ({
          id: mark.mark_line_id as number,
          student: mark.student,
          exam_subject: mark.exam_subject,
          class_: mark.class_,
          section: mark.section,
          session: mark.session,
          attendance: mark.attendance,
          marks: mark.marks,
          note: mark.note,
          exam_student: mark.exam_student
        }));

      if (updateData.length > 0) {
        try {
          const response = await updateExamMarks({
            examSubjectId: selectedRow.id,
            marksData: updateData
          });
          if ((response?.data as any)?.status === 400) {
            showToast("error", (response?.data as any)?.error);
          }
          handleCancel();
          showToast("success", t("Marks updated successfully"));
        } catch (error) {
          showToast("error", t("Failed to update marks"));
          console.error(error);
        }
      }

      const createData = marksData.filter((mark) => !mark.mark_line_id).map(({ mark_line_id, ...rest }) => rest);
      if (createData.length > 0) {
        const response = await saveExamMarks({ examSubjectId: selectedRow.id, marksData: createData });
        if ((response?.data as any)?.status === 400) {
          showToast("error", (response?.data as any)?.error);
        }
        handleCancel();
      }

      // Refresh the data
      await searchStudents();
      setDirtyRows({});
      setFieldErrors({});
    } catch (error) {
      console.error("Error saving marks:", error);
    } finally {
      setSaving(false);
    }
  };
  return (
    <Stack gap={2}>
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
      <CustomTable
        data={Object.values(asObject(examSubjectsRes?.data?.data))}
        columns={examSubjectsColumns}
        loading={examSubjectsLoading}
        totalItems={examSubjectsRes?.data?.total || 0}
        pagination={pagination}
        onPaginationChange={setPagination}
      />
      {openMarksModal && (
        <Modal
          open
          onClose={() => setOpenMarksModal(false)}
          title={t("Enter Marks")}
          subTitle={(selectedRow?.subject?.name ? selectedRow.subject.name + " — " : "") + (exam?.name || "")}
          startIcon={<FaRegNewspaper size={20} />}
          width="max-w-screen-lg"
        >
          <Stack paddingY={1.5} gap={2}>
            <Stack direction="row" gap={2} display="grid" gridTemplateColumns="repeat(auto-fill, minmax(210px, 1fr))">
              <FormInput
                type="select"
                label={t("Class")}
                required
                options={classes.map((c) => ({ value: c.id, label: c.name }))}
                value={classId}
                onChange={(v) => setClassId(v as number)}
              />
              <FormInput
                type="select"
                label={t("Section")}
                required
                disabled={!classId}
                options={sections.map((s) => ({ value: s.id, label: s.name }))}
                value={sectionId as number | undefined}
                onChange={(v) => setSectionId(v as number)}
              />
              <FormInput
                type="select"
                label={t("Session")}
                options={sessions.map((s) => ({ value: s.id, label: s.label }))}
                value={sessionId as number | undefined}
                onChange={(v) => setSessionId(v as number)}
              />
              <Button
                variant="contained"
                onClick={searchStudents}
                disabled={!classId || !sectionId || !sessionId}
                sx={{
                  minHeight: 0,
                  height: "42px",
                  padding: "0 16px",
                  fontSize: "0.875rem",
                  marginTop: "20px"
                }}
              >
                {t("Search")}
              </Button>
            </Stack>

            <CustomTable
              columns={[
                { header: t("Admission No"), accessor: "admission_no", width: "160px" },
                { header: t("Roll Number"), accessor: "roll_number", width: "120px" },
                { header: t("Student Name"), accessor: "student_name", width: "200px" },
                { header: t("Father Name"), accessor: "father_name", width: "200px" },
                { header: t("Category"), accessor: "category", width: "120px" },
                { header: t("Gender"), accessor: "gender", width: "100px" },
                {
                  header: t("Attendance"),
                  accessor: "attendance",
                  width: "120px",
                  cell: (_: any, row: any) => (
                    <Stack direction="row" alignItems="center" gap={1}>
                      <Checkbox
                        checked={studentMarks[row.id]?.absent || false}
                        onChange={(e) => handleMarksChange(row.id, "absent", e.target.checked)}
                        size="small"
                      />
                      <Typography variant="body2">{t("Absent")}</Typography>
                    </Stack>
                  )
                },
                {
                  header: t("Marks"),
                  accessor: "marks",
                  width: "140px",
                  cell: (_: any, row: any) => (
                    <TextField
                      size="small"
                      value={studentMarks[row.id]?.marks || ""}
                      onChange={(e) => handleMarksChange(row.id, "marks", e.target.value)}
                      disabled={studentMarks[row.id]?.absent}
                      placeholder="0.00"
                      type="number"
                      inputProps={{ step: "0.01", min: "0" }}
                      sx={{ width: "100%" }}
                      error={Boolean(fieldErrors[row.id]?.marks)}
                      helperText={fieldErrors[row.id]?.marks}
                    />
                  )
                },
                {
                  header: t("Note"),
                  accessor: "note",
                  width: "200px",
                  cell: (_: any, row: any) => (
                    <TextField
                      size="small"
                      value={studentMarks[row.id]?.note || ""}
                      onChange={(e) => handleMarksChange(row.id, "note", e.target.value)}
                      placeholder={t("Enter note...")}
                      multiline
                      maxRows={2}
                      sx={{ width: "100%" }}
                    />
                  )
                }
              ]}
              data={students}
              loading={studentsLoading}
              showPagination={false}
            />

            <Stack direction="row" justifyContent="flex-end" gap={2} paddingTop={2}>
              <Button variant="outlined" onClick={() => setOpenMarksModal(false)}>
                {t("Cancel")}
              </Button>
              <Button variant="contained" onClick={handleSaveMarks} disabled={saving}>
                {saving ? t("Saving...") : t("Save Marks")}
              </Button>
            </Stack>
          </Stack>
        </Modal>
      )}
      <Stack direction="row" padding={0.5} justifyContent="flex-end" gap={2}>
        <Button color="secondary" onClick={handleCancel}>
          {t("Close")}
        </Button>
      </Stack>
    </Stack>
  );
};

export default ExamMarks;
