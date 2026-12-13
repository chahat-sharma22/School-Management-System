import React from "react";
import Stack from "@mui/material/Stack";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import CustomTable from "@/shared/core/CustomTable";
import { useTranslation } from "react-i18next";
import Modal from "@/shared/core/Modal";
import { FaComment } from "react-icons/fa6";
import type { Exam } from "@/shared/services/examination";
import { fetchStudentsByExam, updateExamTeacherRemarks } from "@/shared/services/examination";
import { showToast } from "@/shared/core/Toast";

const ExamTeacherRemark = ({
  exam,
  open,
  onClose
}: {
  exam: Exam;
  open: boolean;
  onClose: () => void;
}): React.ReactNode => {
  const { t } = useTranslation();
  const [studentsLoading, setStudentsLoading] = React.useState(false);
  const [students, setStudents] = React.useState<any[]>([]);
  const [remarks, setRemarks] = React.useState<Record<string, string>>({});
  const [pagination, setPagination] = React.useState({ page: 1, limit: 20, total: 0 });
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    (async () => {
      setStudentsLoading(true);
      try {
        const offset = (pagination.page - 1) * pagination.limit;
        const res = await fetchStudentsByExam({ examId: Number(exam?.id), offset, limit: pagination.limit });
        const raw = Array.isArray(res?.data?.data)
          ? res.data.data
          : Array.isArray((res as any)?.result)
            ? (res as any).result
            : [];
        const rows = raw.map((item: any, idx: number) => {
          const student = item?.["student."] || {};
          const marksDetailsArr = Array.isArray(item?.["exam_marks."]) ? item?.["exam_marks."] : [];
          const marksDetails = marksDetailsArr?.[0] || {};
          return {
            id: item?.id ?? idx,
            student_id: student?.id,
            admission_no: student?.admission_no ?? "",
            roll_number: student?.roll_number ?? "",
            student_name: student?.first_name ?? "",
            class_name: student?.["class_."]?.name || "",
            section_name: student?.["section."]?.name || "",
            gender: student?.gender ?? "",
            marks: marksDetails?.marks ?? "",
            attendance: marksDetails?.attendance ?? false,
            note: (item?.teacher_remarks ?? "").toString()
          };
        });
        setStudents(rows);
        const initialRemarks: Record<string, string> = {};
        rows.forEach((r: any) => {
          initialRemarks[r.id] = (r.note || "").toString();
        });
        setRemarks(initialRemarks);
        const total = Number((res as any)?.data?.total || 0);
        setPagination((prev) => ({ ...prev, total }));
      } finally {
        setStudentsLoading(false);
      }
    })();
  }, [open, exam?.id, pagination.page, pagination.limit]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("Teacher Remarks")}
      subTitle={exam?.name}
      startIcon={<FaComment size={20} className="text-[#4E99AD]" />}
      width="max-w-screen-xl"
    >
      <Stack gap={2} paddingY={1.5} sx={{ maxHeight: "70vh" }}>
        <CustomTable
          columns={[
            { header: t("Student Name"), accessor: "student_name", width: "200px" },
            { header: t("Admission No"), accessor: "admission_no", width: "160px" },
            { header: t("Class"), accessor: "class_name", width: "140px" },
            { header: t("Section"), accessor: "section_name", width: "140px" },
            { header: t("Roll Number"), accessor: "roll_number", width: "120px" },
            {
              header: t("Teacher Remark"),
              accessor: "note",
              width: "240px",
              cell: (_: any, row: any) => (
                <TextField
                  size="small"
                  value={remarks[row.id] || ""}
                  onChange={(e) => setRemarks((prev) => ({ ...prev, [row.id]: e.target.value }))}
                  placeholder={t("Enter remark...")}
                  fullWidth
                />
              )
            }
          ]}
          data={students}
          loading={studentsLoading}
          showPagination
          totalItems={pagination.total}
          pagination={{ page: pagination.page, limit: pagination.limit }}
          onPaginationChange={(p: any) => setPagination({ ...pagination, ...p })}
        />
        <Divider />
        <Stack
          direction="row"
          justifyContent="flex-end"
          gap={2}
          position="sticky"
          bottom={0}
          bgcolor="background.paper"
          paddingTop={1}
        >
          {/* <Button variant="outlined" onClick={onClose}>{t("Close")}</Button> */}
          <Button
            variant="contained"
            disabled={
              saving ||
              !Object.keys(remarks).some(
                (id) =>
                  (remarks[id] || "").trim() !==
                  (students.find((s) => String(s.id) === String(id))?.note || "").toString()
              )
            }
            onClick={async () => {
              try {
                setSaving(true);
                const changed = students
                  .map((s) => ({ id: s.id, value: (remarks[s.id] || "").trim(), previous: (s.note || "").toString() }))
                  .filter((r) => r.value !== r.previous && r.value !== "");
                if (changed.length === 0) return;
                await updateExamTeacherRemarks({
                  examId: Number(exam?.id),
                  remarks: changed.map((r) => ({ examStudentId: Number(r.id), teacher_remarks: r.value }))
                });
                showToast("success", t("Remarks saved successfully"));
                onClose();
              } catch {
                showToast("error", t("Failed to save remarks"));
              } finally {
                setSaving(false);
              }
            }}
          >
            {saving ? t("Saving...") : t("Save Remarks")}
          </Button>
        </Stack>
      </Stack>
    </Modal>
  );
};

export default ExamTeacherRemark;
