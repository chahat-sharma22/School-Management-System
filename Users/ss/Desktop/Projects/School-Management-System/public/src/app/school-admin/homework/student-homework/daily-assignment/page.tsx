"use client";
import React, { useEffect } from "react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Toast from "@/components/ui/Toast";
import { createDailyAssignment, fetchStudentDailyAssignments } from "@/lib/api/student-homework/dailyAssignment";
import { deleteDailyAssignment } from "@/lib/api/student-homework/deleteDailyAssignment";
import { updateDailyAssignment } from "@/lib/api/student-homework/updateDailyAssignment";
import { fileToBase64 } from "@/shared/lib/utils/helper";
import { fetchSubjects } from "@/lib/api/student-homework/studentHomework";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import { FaBook } from "react-icons/fa";
import { trytonApiCall } from "@/lib/utils";
import { RiDeleteBin5Fill, RiEdit2Fill } from "react-icons/ri";
import { useTranslation } from "react-i18next";

const StudentDailyAssignment = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const [showModal, setShowModal] = React.useState(false);
  const [editAssignment, setEditAssignment] = React.useState<any | null>(null);
  const [subjects, setSubjects] = React.useState<Array<{ id: number; name: string }>>([]);
  const [form, setForm] = React.useState({
    subject: "",
    title: "",
    description: "",
    document_upload: null as File | null,
    document_upload_filename: "",
    document_upload_base64: ""
  });
  const [submitting, setSubmitting] = React.useState(false);
  const [assignments, setAssignments] = React.useState<any[]>([]);
  const [loadingAssignments, setLoadingAssignments] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [deleteModalOpen, setDeleteModalOpen] = React.useState(false);
  const [assignmentToDelete, setAssignmentToDelete] = React.useState<number | null>(null);
  const [deletingId, setDeletingId] = React.useState<number | null>(null);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [totalItems, setTotalItems] = React.useState(0);

  // Edit handler
  const handleEditClick = async (assignment: any) => {
    setEditAssignment(assignment);
    setForm({
      subject: assignment["subject."]?.id?.toString() || "",
      title: assignment.title || "",
      description: assignment.description || "",
      document_upload: assignment.document_upload || null,
      document_upload_filename: assignment.document_upload_filename || "",
      document_upload_base64: ""
    });
    setShowModal(true);

    const result = await fetchSubjects();
    if (result && Array.isArray(result)) {
      setSubjects(result);
    } else {
      console.error("Unexpected response:", result);
      setSubjects([]);
    }
  };

  // Delete handlers
  const handleDeleteClick = (id: number) => {
    setAssignmentToDelete(id);
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!assignmentToDelete) return;
    setDeletingId(assignmentToDelete);
    try {
      await deleteDailyAssignment(assignmentToDelete);
      toast.custom((to) => (
        <Toast type="success" message={t("homework.dailyAssignmentConstants.toastSuccessMessage")} onClose={() => toast.dismiss(to.id)} />
      ));
      await loadAssignments();
    } catch (error) {
      let errorMessage = t("homework.dailyAssignmentConstants.toastDeleteFailureMessage");
      if (error && typeof error === "object" && "message" in error) {
        errorMessage = (error as any).message || errorMessage;
      }
      toast.custom((t) => <Toast type="error" message={errorMessage} onClose={() => toast.dismiss(t.id)} />);
    } finally {
      setDeletingId(null);
      setDeleteModalOpen(false);
      setAssignmentToDelete(null);
    }
  };

  const loadAssignments = async () => {
    setLoadingAssignments(true);
    try {
      const classId = localStorage.getItem("classId") ? Number(localStorage.getItem("classId")) : undefined;
      const sectionId = localStorage.getItem("sectionId") ? Number(localStorage.getItem("sectionId")) : undefined;
      const subjectGroupsRaw = localStorage.getItem("studentSubjects");
      let subjectGroupId: number | undefined;
      if (subjectGroupsRaw) {
        try {
          const subjectGroups = JSON.parse(subjectGroupsRaw);
          subjectGroupId = subjectGroups[0]?.id;
        } catch (e) {
          console.error("Failed to parse subjectGroups from localStorage", e);
        }
      }

      const filters: any = {
        classId,
        sectionId,
        offset: (currentPage - 1) * pageSize,
        limit: pageSize,
        search: search.trim() || undefined
      };

      const response = await fetchStudentDailyAssignments(filters);
      setAssignments(response.data || []);
      setTotalItems(response.total || 0);
    } catch (error) {
      console.error("Failed to load assignments", error);
      setAssignments([]);
      setTotalItems(0);
      toast.custom((to) => (
        <Toast type="error" message={t("homework.dailyAssignmentConstants.toastLoadingFailureMessage")} onClose={() => toast.dismiss(to.id)} />
      ));
    } finally {
      setLoadingAssignments(false);
    }
  };

  // Handle input changes
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  // Handle file change
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast.custom((t) => (
          <Toast type="error" message={`File ${file.name} is too large. Maximum size is 10MB.`} onClose={() => toast.dismiss(t.id)} />
        ));
        return;
      }

      const allowedTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'image/jpeg',
        'image/png',
        'image/gif',
        'text/plain',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      ];

      if (!allowedTypes.includes(file.type)) {
        toast.custom((t) => (
          <Toast type="error" message={`File ${file.name} is not a supported format.`} onClose={() => toast.dismiss(t.id)} />
        ));
        return;
      }

      const base64Full = await fileToBase64(file);
      const base64 = base64Full.split(",")[1] || "";

      setForm((prev) => ({
        ...prev,
        document_upload: file,
        document_upload_filename: file.name,
        document_upload_base64: base64
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        document_upload: null,
        document_upload_filename: "",
        document_upload_base64: ""
      }));
    }
  };

  const addAssignmentPopUp = async () => {
    setShowModal(true);
    const result = await fetchSubjects();
    if (result && Array.isArray(result)) {
      setSubjects(result);
    } else {
      console.error("Unexpected response:", result);
      setSubjects([]);
    }
  };

  const handleFileInputClick = () => {
    const fileInput = document.querySelector('input[name="document_upload"]') as HTMLInputElement;
    fileInput?.click();
  };

  const removeFile = () => {
    setForm((prev) => ({
      ...prev,
      document_upload: null,
      document_upload_filename: "",
      document_upload_base64: ""
    }));
    const fileInput = document.querySelector('input[name="document_upload"]') as HTMLInputElement;
    if (fileInput) fileInput.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const document_upload = form.document_upload_base64 || null;
      if (editAssignment) {
        await updateDailyAssignment({
          id: editAssignment.id,
          title: form.title,
          description: form.description,
          subject: Number(form.subject),
          active: true,
          document_upload: document_upload || undefined,
          document_upload_filename: form.document_upload_filename || undefined
        });
        toast.custom((to) => (
          <Toast type="success" message={t("homework.dailyAssignmentConstants.toastUpdateSuccessMessage")} onClose={() => toast.dismiss(to.id)} />
        ));
      } else {
        await createDailyAssignment({
          title: form.title,
          description: form.description,
          subject: Number(form.subject),
          document_upload: document_upload || null,
          document_upload_filename: form.document_upload_filename || null,
          active: true
        });
        toast.custom((to) => (
          <Toast type="success" message={t("homework.dailyAssignmentConstants.toastCreateSuccessMessage")} onClose={() => toast.dismiss(to.id)} />
        ));
      }
      setShowModal(false);
      setEditAssignment(null);
      setForm({ subject: "", title: "", description: "", document_upload: null, document_upload_filename: "", document_upload_base64: "" });
      await loadAssignments();
    } catch (err) {
      console.error("Failed to create or update daily assignment", err);
      toast.custom((to) => (
        <Toast type="error" message={t("homework.dailyAssignmentConstants.toastCreateFailureMessage")} onClose={() => toast.dismiss(to.id)} />
      ));
    } finally {
      setSubmitting(false);
    }
  };

  function formatDateDict(dateObj: any) {
    if (!dateObj || typeof dateObj !== "object") return "-";
    const { year, month, day } = dateObj;
    if (!year || !month || !day) return "-";
    return `${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}/${year}`;
  }

  // Update effect to reload assignments on page or search change
  useEffect(() => {
    loadAssignments();
  }, [currentPage, pageSize, search]);

  const columns: Column<any>[] = [
    {
      header: t("homework.dailyAssignmentConstants.headerSubject"),
      accessor: "subject",
      cell: (_, value) => {
        const subject = value?.["subject."]?.name;
        return subject ? subject : "-";
      }
    },
    {
      header: t("homework.dailyAssignmentConstants.headerTitle"),
      accessor: "title"
    },
    {
      header: t("homework.dailyAssignmentConstants.headerDescription"),
      accessor: "description"
    },
    {
      header: t("homework.dailyAssignmentConstants.headerRemark"),
      accessor: "remark",
      cell: (_, value) => {
        const submissions = value?.["submissions."];

        if (!Array.isArray(submissions) || submissions.length === 0) {
          return "-";
        }

        // Pick the submission with the smallest (older) id
        const latestSubmission = submissions.reduce((prev, curr) =>
          curr.id < prev.id ? curr : prev
        );

        return latestSubmission?.remarks || "-";
      }
    }
    ,
    {
      header: t("homework.dailyAssignmentConstants.headerSubmissionDate"),
      accessor: "create_date",
      cell: (value: any) => formatDateDict(value)
    },
    {
      header: t("homework.dailyAssignmentConstants.headerEvaluationDate"),
      accessor: "evaluation_date",
      cell: (_, value) => {

        const submissions = value?.["submissions."];

        if (!Array.isArray(submissions) || submissions.length === 0) {
          return "-";
        }

        // Pick the submission with the smallest (older) id
        const latestSubmission = submissions.reduce((prev, curr) =>
          curr.id < prev.id ? curr : prev
        );

        const evaluation_date = latestSubmission?.evaluation_date;
        return evaluation_date ? `${evaluation_date.year}-${evaluation_date.month}-${evaluation_date.day}` : "-";
      }
    },
    {
      header: t("homework.dailyAssignmentConstants.headerAction"),
      accessor: "id",
      cell: (_value: any, row: any) => (
        <div className="flex flex-row gap-2 items-center">
          <button
            className="p-1 rounded h-7 w-7 flex items-center justify-center cursor-pointer"
            title="Edit"
            tabIndex={0}
            aria-label="Edit"
            onClick={() => handleEditClick(row)}
            onMouseEnter={(e) => e.currentTarget.setAttribute("data-tooltip", "Edit")}
            onMouseLeave={(e) => e.currentTarget.removeAttribute("data-tooltip")}
          >
            <RiEdit2Fill
              size={22}
              className="text-gray-300 hover:text-lime-600"
            />
          </button>
          <button
            className="p-1 rounded h-7 w-7 flex items-center justify-center"
            title="Delete"
            tabIndex={0}
            aria-label="Delete"
            onClick={() => handleDeleteClick(row.id)}
            disabled={deletingId === row.id}
            onMouseEnter={(e) => e.currentTarget.setAttribute("data-tooltip", "Delete")}
            onMouseLeave={(e) => e.currentTarget.removeAttribute("data-tooltip")}
          >
            <RiDeleteBin5Fill
              size={22}
              className="text-gray-300 hover:text-red-700"
            />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="p-4">
      <CommonTable
        icon={<FaBook size={28} />}
        columns={columns}
        data={assignments}
        loading={loadingAssignments}
        loadingText={t("homework.dailyAssignmentConstants.commonTable.loadingText")}
        noDataText={t("homework.dailyAssignmentConstants.commonTable.noDataText")}
        title={t("homework.dailyAssignmentTitle")}
        titleRight={
          <button
            className="
                bg-[#4E99AD] text-white px-4 py-2 rounded font-medium 
                flex items-center gap-1 hover:bg-[#4E99AD]/80"
            onClick={addAssignmentPopUp}
            style={{ backgroundColor: "#4E99AD" }}
          >
            <span className="text-lg font-bold">+</span> Daily Assignment
          </button>
        }
        filterSection={
          <div className="mb-2">
            <input
              type="text"
              placeholder="Search..."
              className="border border-gray-200 px-3 py-2 rounded w-64"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        }
        currentPage={currentPage}
        pageSize={pageSize}
        totalItems={totalItems}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
      />
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 backdrop-blur-sm bg-black/20">
          <div className="bg-white rounded shadow-lg w-full max-w-6xl mx-4 p-0">
            <div className="border-b px-6 py-4 flex items-center justify-between">
              <h2 className="text-2xl font-semibold">
                {editAssignment ? t("homework.dailyAssignmentConstants.commonTable.editDailyAssignment") : t("homework.dailyAssignmentConstants.commonTable.addDailyAssignment")}
              </h2>
              <button
                onClick={() => {
                  setShowModal(false);
                  setEditAssignment(null);
                }}
                className="text-2xl text-gray-400 hover:text-gray-600 font-bold"
              >
                ×
              </button>
            </div>
            <form className="p-6" onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="block font-semibold mb-1" htmlFor="subject">
                  Subject <span className="text-red-500">*</span>
                </label>
                <select
                  id="subject"
                  name="subject"
                  className="w-full border border-gray-300 rounded px-3 py-2"
                  value={form.subject}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select</option>
                  {subjects.map((subj) => (
                    <option key={subj.id} value={subj.id}>
                      {subj.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mb-4">
                <label className="block font-semibold mb-1" htmlFor="title">
                  Title <span className="text-red-500">*</span>
                </label>
                <input
                  id="title"
                  name="title"
                  type="text"
                  className="w-full border border-gray-300 rounded px-3 py-2"
                  value={form.title}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block font-semibold mb-1" htmlFor="description">
                  Description
                </label>
                <textarea
                  id="description"
                  name="description"
                  className="w-full border border-gray-300 rounded px-3 py-2"
                  rows={4}
                  value={form.description}
                  onChange={handleChange}
                />
              </div>
              <div className="mb-4">
                <label className="block font-semibold mb-1" htmlFor="document">
                  Attach Document
                </label>
                <div
                  className="
                      w-full border border-gray-300 rounded px-3 py-2 
                      flex items-center justify-center text-gray-600 text-sm cursor-pointer hover:bg-gray-50
                    "
                  onClick={handleFileInputClick}
                >
                  <span className="flex items-center gap-2">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5 inline-block"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="
                            M7 16V4a1 1 0 011-1h8a1 1 0 011 1v12 
                            m-4 4h-4a1 1 0 01-1-1v-4a1 1 0 011-1h4 
                            a1 1 0 011 1v4a1 1 0 01-1 1z
                          "
                      />
                    </svg>
                    {t("homework.dailyAssignmentConstants.clickToSelect")}
                    <input
                      type="file"
                      name="document_upload"
                      className="hidden"
                      onChange={handleFileChange}
                      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.txt,.ppt,.pptx,.xls,.xlsx"
                      title="Upload a document"
                    />
                  </span>
                </div>
                {form.document_upload_filename && (
                  <div className="flex items-center justify-between mt-2 p-2 bg-gray-50 rounded">
                    <span className="text-sm text-gray-700 truncate">{form.document_upload_filename}</span>
                    <button
                      type="button"
                      onClick={removeFile}
                      className="text-red-500 hover:text-red-700 ml-2"
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  className="bg-gray-200 text-gray-700 px-6 py-2 rounded font-medium hover:bg-gray-300 mr-2"
                  onClick={() => {
                    setShowModal(false);
                    setEditAssignment(null);
                  }}
                >
                  {t("homework.dailyAssignmentCancel")}
                </button>
                <button
                  type="submit"
                  className="bg-[#4E99AD] text-white px-6 py-2 rounded font-medium hover:bg-[#4E99AD]/80"
                  style={{ backgroundColor: "#4E99AD" }}
                  disabled={submitting}
                >
                  {submitting ? t("homework.dailyAssignmentSaving") : t("homework.dailyAssignmentSave")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
        title={t("homework.deleteModalTitle")}
        message={t("homework.deleteModalMessage")}
        confirmLabel={t("homework.deleteModalConfirmLabel")}
        cancelLabel={t("homework.deleteModalCancelLabel")}
        type="delete"
      />
    </div>
  );
};

export default StudentDailyAssignment;