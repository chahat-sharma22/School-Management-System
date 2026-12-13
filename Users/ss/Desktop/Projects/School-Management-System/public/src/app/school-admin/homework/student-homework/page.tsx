"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { fetchStudentHomework } from "@/lib/api/homework/homework";
import HomeworkDetailsModal from "./HomeworkDetailsModal";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import { useTranslation } from "react-i18next";

const StudentHomework: React.FC = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const [homeworkList, setHomeworkList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"upcoming" | "closed">("upcoming");
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedHomework, setSelectedHomework] = useState<any | null>(null);

  // Static data for testing
  // const [classId] = useState<number>(133);
  // const [sectionId] = useState<number>(179);

  // Transform API response to display format
  const transformStudentHomeworkData = (data: any[]) => {
    return data.map((item) => ({
      id: item.id,
      class: item["class_."]?.name || "Class Name",
      section: item["section."]?.name || "Section Name",
      subject: item["subject."]?.name || "Subject Name",
      homeworkDate: item.homework_date ? formatDate(item.homework_date) : "",
      submissionDate: item.submission_date ? formatDate(item.submission_date) : "",
      evaluationDate: item.evaluation_date ? formatDate(item.evaluation_date) : "-",
      maxMarks: item.max_marks || "-",
      description: item.description || "-",
      status: item.status,
    }));
  };

  // Format date
  const formatDate = (dateObj: any): string => {
    if (typeof dateObj === "string") return dateObj;
    if (dateObj?.year) {
      const { year, month, day } = dateObj;
      return `${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}/${year}`;
    }
    return "";
  };

  useEffect(() => {
    const loadHomeworkData = async () => {
      setLoading(true);
      try {
        const isActive = tab === "upcoming";
        const data = await fetchStudentHomework(isActive);
        setHomeworkList(transformStudentHomeworkData(data));
      } catch (error) {
        console.error("Error fetching student homework:", error);
        setHomeworkList([]);
      } finally {
        setLoading(false);
      }
    };

    loadHomeworkData();
  }, [tab]);

  // Table Columns
  const columns: Column<any>[] = [
  { header: t("homework.tableHeaderClass"), accessor: "class" },
  { header: t("homework.tableHeaderSection"), accessor: "section" },
  { header: t("homework.tableHeaderSubject"), accessor: "subject" },
  { header: t("homework.tableHeaderHomeworkDate"), accessor: "homeworkDate" },
  { header: t("homework.tableHeaderSubmissionDate"), accessor: "submissionDate" },
  { header: t("homework.tableHeaderEvaluationDate"), accessor: "evaluationDate" },
  {
    header: t("homework.studentHomework.maxMarks"),
    accessor: "maxMarks",
    cell: (_,value) => {
      if (typeof value === "number") {
        return value.toString();
      }
      if (value && typeof value === "object" && "decimal" in value) {
        return value.decimal.toString();
      }
      return "-";
    },
  },
  {
    header: t("homework.studentHomework.note"),
    accessor: "description",
    cell: (_, value) => {
      if (!value) return "-";
      // If value is an object and has a 'text' or similar property, use it
      if (typeof value === "object") {
        // Try common keys
        const possibleKeys = ["text", "content", "note", "description"];
        for (const key of possibleKeys) {
          if (value[key]) {
            const str = String(value[key]);
            const plainText = str.replace(/<[^>]+>/g, "").trim();
            return plainText || "-";
          }
        }
        return "-";
      }
      // If value is a string, strip HTML tags
      const str = String(value);
      const plainText = str.replace(/<[^>]+>/g, "").trim();
      return plainText || "-";
    },
  },
  {
    header: t("homework.studentHomework.status"),
    accessor: "status",
    cell: (value) => (
      <span
        className={`px-2 py-1 rounded text-xs font-semibold ${
          value === "active"
            ? "bg-yellow-500 text-white"
            : value === "completed"
            ? "bg-[#4E99AD] text-white"
            : value === "Submitted"
            ? "bg-green-500 text-white"
            : value === "cancelled"
            ? "bg-purple-500 text-white"
            : value === "draft"
            ? "bg-gray-500 text-white"
            : "bg-gray-500 text-white"
        }`}
      >
        {(value as string).toUpperCase()}
      </span>
    ),
  },
  {
    header: t("homework.studentHomework.action"),
    accessor: "id",
    cell: (_, row) => (
      <button
        className="text-gray-700 hover:text-gray-900"
        onClick={() => {
          setSelectedHomework(row);
          setDetailsModalOpen(true);
        }}
      >
        <svg
          width="20"
          height="20"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 6h16M4 12h16M4 18h16"
          />
        </svg>
      </button>
    ),
  },
];


  return (
    <div className="p-4 pt-0">
      <CommonTable
        columns={columns}
        data={homeworkList.filter((row) => {
          if (!searchTerm) return true;
          const term = searchTerm.toLowerCase();
          return (
            row.class.toLowerCase().includes(term) ||
            row.section.toLowerCase().includes(term) ||
            row.subject.toLowerCase().includes(term) ||
            row.homeworkDate.toLowerCase().includes(term) ||
            row.submissionDate.toLowerCase().includes(term) ||
            row.evaluationDate.toLowerCase().includes(term) ||
            row.maxMarks.toString().toLowerCase().includes(term) ||
            row.description.toLowerCase().includes(term) ||
            row.status.toLowerCase().includes(term)
          );
        })}
        loading={loading}
        title={t("homework.studentHomework.title")}
        titleRight={
          <button
            className="bg-[#4E99AD] text-white px-4 py-2 rounded-md font-medium hover:bg-[#4E99AD]/80"
            onClick={() =>
              router.push(
                "/school-admin/homework/student-homework/daily-assignment"
              )
            }
          >
            {t("homework.studentHomework.dailyAssignment")}
          </button>
        }
        filterSection={
          <div className="flex items-start gap-3 flex-col">
            <input
              type="text"
              placeholder="Search..."
              className="border border-gray-200 px-3 py-2 rounded w-64"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <div>
              <button
                className={`px-4 py-2 border-b-2 font-medium ${
                  tab === "upcoming"
                    ? "border-[#4E99AD] text-gray-800"
                    : "border-transparent text-gray-500"
                }`}
                onClick={() => setTab("upcoming")}
              >
                {t("homework.upcomingHomeworkTab")}
              </button>
              <button
                className={`px-4 py-2 border-b-2 font-medium ${
                  tab === "closed"
                    ? "border-[#4E99AD] text-gray-800"
                    : "border-transparent text-gray-500"
                }`}
                onClick={() => setTab("closed")}
              >
                {t("homework.closedHomeworkTab")}
              </button>
            </div>
          </div>
        }
        totalItems={homeworkList.length}
        currentPage={1}
        pageSize={homeworkList.length}
      />

      <HomeworkDetailsModal
        open={detailsModalOpen}
        onClose={() => setDetailsModalOpen(false)}
        homework={selectedHomework}
      />
    </div>
  );
};

export default StudentHomework;
