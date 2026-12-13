import React from "react";
import Stack from "@mui/material/Stack";
import Divider from "@mui/material/Divider";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import CustomTable from "@/shared/core/CustomTable";
import Modal from "@/shared/core/Modal";
import { useTranslation } from "react-i18next";
import { FaChartSimple } from "react-icons/fa6";
import type { Exam } from "@/shared/services/examination";
import { readExamResultsByExam, generateExamRank } from "@/shared/services/examination";
import { showToast } from "@/shared/core/Toast";

const GenerateRank = ({ exam, open, onClose }: { exam: Exam; open: boolean; onClose: () => void }): React.ReactNode => {
  const { t } = useTranslation();
  const [loading, setLoading] = React.useState(false);
  const [rows, setRows] = React.useState<any[]>([]);
  const [pagination, setPagination] = React.useState({ page: 1, limit: 20, total: 0 });

  const loadData = React.useCallback(async () => {
    if (!open) return;
    setLoading(true);
    try {
      const offset = (pagination.page - 1) * pagination.limit;
      const res = await readExamResultsByExam({
        examId: Number(exam?.id),
        offset,
        limit: pagination.limit,
        sort: [["rank", "asc"]]
      });
      const raw = Array.isArray(res?.data?.data) ? res.data.data : [];
      const mapped = raw.map((item: any, idx: number) => ({
        id: idx,
        admission_no: item?.["student."]?.admission_no ?? "",
        roll_number: item?.["student."]?.roll_number ?? "",
        class_name: item?.["student."]?.["class_."]?.name ?? "",
        section_name: item?.["student."]?.["section."]?.name ?? "",
        student_name: item?.["student."]?.first_name ?? "",
        grand_total: item?.grand_total ?? "",
        percent: item?.percent ?? "",
        rank: item?.rank ?? ""
      }));
      setRows(mapped);
      setPagination((p) => ({ ...p, total: Number(res?.data?.total || 0) }));
    } finally {
      setLoading(false);
    }
  }, [open, exam?.id, pagination.page, pagination.limit]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleGenerate = async (): Promise<void> => {
    try {
      setLoading(true);
      await generateExamRank({ examId: Number(exam?.id) });
      showToast("success", t("Rank generated successfully"));
      await loadData();
    } catch {
      showToast("error", t("Failed to generate rank"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("Generate Rank")}
      subTitle={exam?.name}
      startIcon={<FaChartSimple size={20} className="text-[#4E99AD]" />}
      width="max-w-screen-xl"
    >
      <Stack gap={2} paddingY={1.5} sx={{ maxHeight: "75vh" }}>
        <Stack direction="row" justifyContent="flex-end">
          <Button variant="contained" disabled={loading || rows.length === 0} onClick={handleGenerate}>
            {loading ? t("Generating...") : t("Generate Rank")}
          </Button>
        </Stack>
        <Divider />
        <CustomTable
          columns={[
            { header: t("Admission No"), accessor: "admission_no", width: "160px" },
            { header: t("Roll Number"), accessor: "roll_number", width: "120px" },
            { header: t("Class"), accessor: "class_name", width: "140px" },
            { header: t("Section"), accessor: "section_name", width: "140px" },
            { header: t("Student Name"), accessor: "student_name", width: "200px" },
            { header: t("Result"), accessor: "grand_total", width: "120px" },
            { header: t("Percent"), accessor: "percent", width: "120px" },
            { header: t("Rank"), accessor: "rank", width: "120px" }
          ]}
          data={rows}
          loading={loading}
          showPagination
          totalItems={pagination.total}
          pagination={{ page: pagination.page, limit: pagination.limit }}
          onPaginationChange={(p: any) => setPagination({ ...pagination, ...p })}
        />
      </Stack>
    </Modal>
  );
};

export default GenerateRank;
