"use client";

import React, { useState, useEffect, useRef } from "react";
import CommonTable from "@/components/ui/CommonTable";
import Stack from "@/components/ui/Stack";
import Button from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Flex from "@/components/ui/Flex";
import { listRoles } from "@/lib/api/system-settings/staff-roles";
import { listLeaveTypes } from "@/lib/api/human-resource/leave-type";
import { listStaff } from "@/lib/api/human-resource/staff-directory";
import { createLeave, listLeaves, deleteLeave } from "@/lib/api/human-resource/leaves";
import { fileToBase64, trytonApiCall } from "@/lib/utils";
import { GiThreeLeaves } from "react-icons/gi";
import { toast } from "react-hot-toast";
import { RiEyeFill, RiDeleteBin5Fill, RiDownloadLine, RiEdit2Fill } from "react-icons/ri";
import { TbUserScan } from "react-icons/tb";
import DeleteConfirmationModal from "@/components/ui/ConfirmModal";
import Toast from "@/components/ui/Toast";
import { useAuth } from "@/lib/context/AuthContext";
import ExportMenu from "@/components/ui/ExportMenu";
import { readStudent } from "@/lib/api/student-info/student-details";
import { calculateDays, formatDateFromObject, formatDateToDDMMYYYY } from "./utils";
import LeaveForm from "./components/LeaveForm";
import StudentDetailsModalContent from "./components/StudentDetailsModalContent";
import { buildStaffColumns, buildStudentColumns } from "./components/LeaveTables";
import { studentLeaveCreate, studentLeaveSearchRead as fetchStudentLeaves, studentLeaveSoftDelete, studentLeaveUpdate } from "@/lib/api/human-resource/student-leaves";
import { useTranslation } from "react-i18next";


type LeaveForm = {
  role: string;
  staff_name: number;
  apply_date: string;
  leave_type: number;
  leave_from: string;
  leave_to: string;
  reason: string;
  note: string;
  document: File | null;
  document_filename: string | null;
  document_base64?: string;
};

type Staff = {
  id: number;
  staff_id: string;
  first_name: string;
  last_name: string;
  role: number | string;
};

type Errors = {
  role?: string;
  staff_name?: string;
  apply_date?: string;
  leave_type?: string;
  leave_from?: string;
  leave_to?: string;
  reason?: string;
};

export default function ApplyLeavePage() {
  const { t } = useTranslation();
  const [leaveRequests, setLeaveRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [selectedLeaveId, setSelectedLeaveId] = useState<number | null>(null);
  const [selectedLeaveDetails, setSelectedLeaveDetails] = useState<any>(null);
  const [roles, setRoles] = useState<{ id: number; name: string }[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [leaveTypes, setLeaveTypes] = useState<{ id: number; name: string; description?: string }[]>([]);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [userRole, setUserRole] = useState("");
  const [userId, setUserId] = useState("");
  const tableRef = useRef<HTMLDivElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editingLeaveId, setEditingLeaveId] = useState<number | null>(null);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewMime, setPreviewMime] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState<string | null>(null);
  const [existingAttachmentUrl, setExistingAttachmentUrl] = useState<string | null>(null);
  const [existingAttachmentFilename, setExistingAttachmentFilename] = useState<string | null>(null);
  const [existingAttachmentMime, setExistingAttachmentMime] = useState<string | null>(null);

  const guessMimeFromName = (nameOrUrl: string | null): string | null => {
    if (!nameOrUrl) return null;
    const lower = nameOrUrl.toLowerCase();
    if (lower.endsWith('.pdf')) return 'application/pdf';
    if (lower.endsWith('.png')) return 'image/png';
    if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
    if (lower.endsWith('.gif')) return 'image/gif';
    return null;
  };

  const openPreview = async () => {
    try {
      const src = previewUrl || existingAttachmentUrl;
      if (!src) return;
      // If we already have a blob/data url or known mime, just open
      if (src.startsWith("blob:") || src.startsWith("data:")) {
        setPreviewOpen(true);
        return;
      }
      // Fetch as blob and create object URL
      const res = await fetch(src, { mode: "cors" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const mime = blob.type || guessMimeFromName(existingAttachmentFilename || src) || null;
      const obj = URL.createObjectURL(blob);
      setPreviewMime(mime);
      setPreviewUrl(obj);
      setPreviewOpen(true);
    } catch (e) {
      // Fallback: open in new tab
      const src = previewUrl || existingAttachmentUrl;
      if (src) window.open(src, "_blank");
    }
  };

  // Get current date in YYYY-MM-DD format for the date input
  const getCurrentDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const [form, setForm] = useState<LeaveForm>({
    role: "",
    staff_name: 0,
    apply_date: getCurrentDate(),
    leave_type: 0,
    leave_from: "",
    leave_to: "",
    reason: "",
    note: "",
    document: null,
    document_filename: null,
    document_base64: undefined
  });

  const validateForm = (): Errors => {
    const newErrors: Errors = {};

    // Common required fields
    if (!form.apply_date) {
      newErrors.apply_date = t('humanResource.applyLeave.validation.applyDateRequired');
    }
    if (!form.leave_from) {
      newErrors.leave_from = t('humanResource.applyLeave.validation.leaveFromRequired');
    }
    if (!form.leave_to) {
      newErrors.leave_to = t('humanResource.applyLeave.validation.leaveToRequired');
    }

    // Additional requirements only for staff (not student/parent)
    if (!isParentOrStudent) {
      if (!form.leave_type) {
        newErrors.leave_type = t('humanResource.applyLeave.validation.leaveTypeRequired');
      }
      if (!form.reason.trim()) {
        newErrors.reason = t('humanResource.applyLeave.validation.reasonRequired');
      }
    }

    return newErrors;
  };

  const fetchLeaves = async (page: number = 1, size: number = 10) => {
    if (loading) return;
    setLoading(true);
  
    try {
      const offset = (page - 1) * size;
  
      if (isParentOrStudent) {
        // ---------- STUDENT ----------
        let currentStudentId: number | null = null;
        try {
          const sRaw = localStorage.getItem("student") || localStorage.getItem("studentId");
          if (sRaw && !isNaN(Number(sRaw))) currentStudentId = Number(sRaw);
          // Fallback to auth user
          if (!currentStudentId && (user as any)?.["student."]?.id) {
            currentStudentId = Number((user as any)["student."].id);
          }
        } catch (_) {}

        const { result, count } = await fetchStudentLeaves(offset, size, currentStudentId);
        const normalised = result.map((r: any) => ({
          id: r.id,
          class_name: r["class_."]?.name ?? "—",
          section_name: r["section."]?.name ?? "—",
          apply_date: r.apply_date,
          from_date: r.from_date,
          to_date: r.to_date,
          reason: r.reason ?? "—",
          status: r.status ?? "—",
          _raw: r, // keep original for download/details
        }));
        setLeaveRequests(normalised);
        setTotalItems(count);
      } else {
        // ---------- STAFF (original) ----------
        const leavesRes = await listLeaves(
          [
            "id",
            "staff_name",
            "leave_type",
            "apply_date",
            "leave_from",
            "leave_to",
            "days",
            "reason",
            "note",
            "document_upload",
            "document_upload_filename",
            "status",
          ],
          offset,
          size
        );
        const leavesList = Array.isArray(leavesRes.result) ? leavesRes.result : [];
        setLeaveRequests(leavesList);
        setTotalItems(leavesRes.count || leavesList.length);
      }
  
      setCurrentPage(page);
      setPageSize(size);
    } catch (error) {
      console.error("Failed to fetch leaves:", error);
      toast.error(t('humanResource.applyLeave.toast.loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  const { user } = useAuth();
  // Derive role name directly to avoid setState during render (prevents re-render loops)
  const userRoleName = ((user as any)?.["role."]?.name ?? "").toString().toLowerCase();
  const isParentOrStudent = userRoleName.includes("parent") || userRoleName.includes("student");
  useEffect(() => {
    setUserRole((user as any)?.["role."]?.id?.toString() || "");
    setUserId((user as any)?.staff || "");

    let isMounted = true;
    async function fetchData() {
      try {
        const [rolesRes, leaveTypesRes, staffRes] = await Promise.all([
  listRoles(),
  listLeaveTypes(),
  listStaff("", null, null, null)
]);

      

        if (!isMounted) return;

        let rolesList: { id: number; name: string }[] = [];
        let leaveTypesList: {
          id: number;
          name: string;
          description?: string;
        }[] = [];
        let staffArr: any[] = [];

        if (Array.isArray(rolesRes)) {
          rolesList = rolesRes;
        } else if (rolesRes && rolesRes.result && Array.isArray(rolesRes.result)) {
          rolesList = rolesRes.result;
        }

        if (Array.isArray(leaveTypesRes)) {
          leaveTypesList = leaveTypesRes;
        } else if (leaveTypesRes && leaveTypesRes.result && Array.isArray(leaveTypesRes.result)) {
          leaveTypesList = leaveTypesRes.result;
        }

        if (Array.isArray(staffRes)) {
          staffArr = staffRes;
        } else if (staffRes && staffRes.result && Array.isArray(staffRes.result)) {
          staffArr = staffRes.result;
        }

        // Map role strings to role IDs
        const staffListMapped: Staff[] = staffArr.map((s) => {
          const roleId = rolesList.find((r) => r.name === s.role)?.id || s.role;
          return {
            id: s.id,
            staff_id: s.staff_id,
            first_name: s.first_name,
            last_name: s.last_name,
            role: roleId
          };
        });

        if (!isMounted) return;
        setRoles(rolesList);
        setLeaveTypes(leaveTypesList);
        setStaffList(staffListMapped);

        // Set initial form state with filtered staff
        const filteredStaff =
          rolesList.length > 0
            ? staffListMapped.filter((s) => String(s.role) === String(rolesList[0]?.id))
            : staffListMapped;
        setForm((prev) => ({
          ...prev,
          role: rolesList.length > 0 ? rolesList[0].id.toString() : "",
          leave_type: leaveTypesList.length > 0 ? leaveTypesList[0].id : 0,
          staff_name: filteredStaff.length > 0 ? filteredStaff[0].id : 0
        }));

        await fetchLeaves(1, 10);
      } catch (error) {
        console.error("Error fetching initial data:", error);
        toast.error(t('humanResource.applyLeave.errors.fetchInitialDataFailed'));
      }
    }

    fetchData();

    return () => {
      isMounted = false;
    };
  }, []);

  // Refresh when selected student changes in localStorage (e.g., via switcher)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === "student" || e.key === "studentId") {
        fetchLeaves(1, pageSize);
      }
    };
    
    const onStudentSwitch = (e: CustomEvent) => {
      // Refresh leaves when student is switched via the switcher modal
      fetchLeaves(1, pageSize);
    };
    
    window.addEventListener("storage", onStorage);
    window.addEventListener("studentSwitched", onStudentSwitch as EventListener);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("studentSwitched", onStudentSwitch as EventListener);
    };
  }, [pageSize, isParentOrStudent]);

  const filteredStaff = form.role ? staffList.filter((s) => String(s.role) === String(form.role)) : staffList;

  useEffect(() => {
    if (form.role && staffList.length > 0) {
      const filteredStaff = staffList.filter((s) => String(s.role) === String(form.role));
      if (filteredStaff.length > 0) {
        setForm((prev) => ({ ...prev, staff_name: filteredStaff[0].id }));
      } else {
        setForm((prev) => ({ ...prev, staff_name: 0 }));
        setErrors((prev) => ({
          ...prev,
          staff_name: t('humanResource.applyLeave.errors.noStaffForRole')
        }));
      }
    }
  }, [form.role, staffList]);


  // Fallback helper to get student, class and section ids for current user
  async function getStudentContextIds(): Promise<{ studentId: number | null; classId: number | null; sectionId: number | null; }> {
    let studentId: number | null = null;
    let classId: number | null = null;
    let sectionId: number | null = null;

    try {
      // 1) Prefer IDs from authenticated user object when available
      const u: any = user as any;
      if (u?.["student."]?.id) {
        studentId = Number(u["student."].id) || studentId;
        classId = (u["student."].class_ != null ? Number(u["student."].class_) : null) || classId;
        sectionId = (u["student."].section != null ? Number(u["student."].section) : null) || sectionId;
      }

      // 2) Next, use cached class/section from localStorage if present
      if (!classId) {
        const cid = Number(localStorage.getItem("classId"));
        if (!isNaN(cid)) classId = cid;
      }
      if (!sectionId) {
        const sid = Number(localStorage.getItem("sectionId"));
        if (!isNaN(sid)) sectionId = sid;
      }

      // 3) Finally, prefer 'student' key in localStorage and read student to derive class/section
      // Prefer 'student' key in localStorage and read student to derive class/section
      const lsStudent = localStorage.getItem("student") || localStorage.getItem("studentId");
      if (lsStudent) {
        const sid = Number(lsStudent);
        if (!isNaN(sid)) {
          studentId = sid;
          try {
            const res = await readStudent(sid);
            const row = Array.isArray(res) ? res[0] : res;
            if (row) {
              const cls = row["class_."] || row.class_;
              const sec = row["section."] || row.section;
              classId = (cls && (cls.id || Number(cls))) || classId;
              sectionId = (sec && (sec.id || Number(sec))) || sectionId;
            }
          } catch (_) {}
        }
      }
    } catch (_) {
      // swallow and return nulls
    }

    return { studentId, classId, sectionId };
  }
    useEffect(() => {
      async function fetchData() {
        const ids = await getStudentContextIds();
      }
      fetchData();
    }, []);

  const handleFormChange = async (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === "file" && e.target instanceof HTMLInputElement) {
      const file = e.target.files && e.target.files[0];
      if (file) {
        try {
          const base64 = await fileToBase64(file);
          setForm((prev) => ({
            ...prev,
            document: file,
            document_filename: file.name,
            document_base64: base64
          }));
          // Prepare local preview for uploaded file
          try {
            const objUrl = URL.createObjectURL(file);
            setPreviewUrl(objUrl);
            setPreviewMime(file.type || null);
            setPreviewTitle(file.name);
          } catch (_) {}
        } catch (error) {
          console.error("Error converting file to base64:", error);
          toast.error(t('humanResource.applyLeave.errors.fileProcessFailed'));
        }
      } else {
        setForm((prev) => ({
          ...prev,
          document: null,
          document_filename: null,
          document_base64: undefined
        }));
        // Clear preview for uploaded file
        if (previewUrl && previewUrl.startsWith("blob:")) {
          try { URL.revokeObjectURL(previewUrl); } catch (_) {}
        }
        setPreviewUrl(null);
        setPreviewMime(null);
        setPreviewTitle(null);
      }
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
    // Clear error for the field being changed
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleDeleteLeave = async () => {
    if (!selectedLeaveId) return;
  
    try {
      if (isParentOrStudent) {
        await studentLeaveSoftDelete(selectedLeaveId);
      } else {
        await deleteLeave(selectedLeaveId);
      }
  
      toast.custom((toastItem) => (
        <Toast
          type="success"
          message={t('humanResource.applyLeave.toast.deleted')}
          onClose={() => toast.dismiss(toastItem.id)}
        />
      ));
      setDeleteModalOpen(false);
      setSelectedLeaveId(null);
      await fetchLeaves(currentPage, pageSize);
    } catch (error) {
      console.error("Failed to delete leave:", error);
      toast.error(t('humanResource.applyLeave.toast.deleteFailed'));
    }
  };

  const handleDeleteClick = (leaveId: number) => {
    setSelectedLeaveId(leaveId);
    setDeleteModalOpen(true);
  };

  const handleViewDetails = (leave: any) => {
    setSelectedLeaveDetails(leave);
    setDetailsModalOpen(true);
  };

  const handlePageChange = (page: number) => {
    fetchLeaves(page, pageSize);
  };

  const handlePageSizeChange = (newPageSize: number) => {
    fetchLeaves(1, newPageSize);
  };

 const handleDownloadFile = (documentData: any, filename: string) => {
  try {
    if (isParentOrStudent) {
      const url = documentData._raw?.attachment_url;
      if (url) {
        window.open(url, "_blank");
        toast.success(t('humanResource.applyLeave.toast.openingFile'));
      } else {
        toast.error(t('humanResource.applyLeave.toast.noFile'));
      }
      return;
    }

    // ---- STAFF (original) ----
    if (documentData && documentData.base64) {
      const byteCharacters = atob(documentData.base64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: "application/octet-stream" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success(t('humanResource.applyLeave.toast.downloaded'));
    } else {
      toast.error(t('humanResource.applyLeave.toast.noFile'));
    }
  } catch (error) {
    console.error("Download error:", error);
    toast.error(t('humanResource.applyLeave.toast.downloadFailed'));
  }
};

  const handleOpenModal = () => {
    setIsEditing(false);
    setEditingLeaveId(null);
    // Clear any existing attachment context and preview
    setExistingAttachmentUrl(null);
    setExistingAttachmentFilename(null);
    setExistingAttachmentMime(null);
    if (previewUrl && previewUrl.startsWith("blob:")) {
      try { URL.revokeObjectURL(previewUrl); } catch (_) {}
    }
    setPreviewUrl(null);
    setPreviewMime(null);
    setPreviewTitle(null);
    const filteredStaff =
      roles.length > 0 ? staffList.filter((s) => String(s.role) === String(roles[0]?.id)) : staffList;
    setForm({
      role: roles.length > 0 ? roles[0].id.toString() : "",
      staff_name: filteredStaff.length > 0 ? filteredStaff[0].id : 0,
      apply_date: getCurrentDate(),
      leave_type: leaveTypes.length > 0 ? leaveTypes[0].id : 0,
      leave_from: "",
      leave_to: "",
      reason: "",
      note: "",
      document: null,
      document_filename: null,
      document_base64: undefined
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleEditClick = (row: any) => {
    // Enable edit mode for student/parent; prefill available fields
    setIsEditing(true);
    setEditingLeaveId(Number(row.id));
    setForm((prev) => ({
      ...prev,
      apply_date: formatDateFromObject(row.apply_date) || getCurrentDate(),
      leave_from: formatDateFromObject(row.from_date) || "",
      leave_to: formatDateFromObject(row.to_date) || "",
      reason: row.reason || "",
      // keep other fields as-is
    }));
    // For student/parent records, capture existing attachment for preview
    if (row?._raw?.attachment_url) {
      setExistingAttachmentUrl(row._raw.attachment_url);
      setExistingAttachmentFilename(row._raw.attachment_filename || null);
      const mime = row._raw.attachment_mime_type || guessMimeFromName(row._raw.attachment_filename || row._raw.attachment_url);
      setExistingAttachmentMime(mime);
      setPreviewUrl(row._raw.attachment_url);
      setPreviewMime(mime || null);
      setPreviewTitle(row._raw.attachment_filename || t('humanResource.applyLeave.attachment.defaultFilename'));
    } else {
      setExistingAttachmentUrl(null);
      setExistingAttachmentFilename(null);
      setExistingAttachmentMime(null);
      setPreviewUrl(null);
      setPreviewMime(null);
      setPreviewTitle(null);
    }
    setErrors({});
    setModalOpen(true);
  };

  const handleSubmitOpenConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setModalOpen(false);
    setConfirmSaveOpen(true);
  };

  const proceedApply = async () => {
    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const staffObj = staffList.find((s) => s.id === Number(form.staff_name));
    const leaveTypeObj = leaveTypes.find((l) => l.id === Number(form.leave_type));
    const from = form.leave_from;
    const to = form.leave_to;
    const days = from && to ? (new Date(to).getTime() - new Date(from).getTime()) / (1000 * 60 * 60 * 24) + 1 : 0;

    const staffId = staffObj?.staff_id ?? "";

    const payload = {
      role: userRole,
      staff_name: userId,
      apply_date: form.apply_date,
      days: Number(days),
      leave_type: form.leave_type,
      leave_from: form.leave_from,
      leave_to: form.leave_to,
      reason: form.reason,
      note: form.note,
      document: form.document_base64
        ? {
          __class__: "bytes",
          base64: form.document_base64
        }
        : null,
      document_filename: form.document_filename,
      status: t('humanResource.applyLeave.status.pending')
    };

    try {
      if (isParentOrStudent) {
        // Create via student-specific API
        let studentId: number | null = null;
        let classId: number | null = null;
        let sectionId: number | null = null;

        // 1) Try from authenticated user
        const u: any = user as any;
        if (u?.["student."]?.id) {
          studentId = Number(u["student."].id);
          classId = u["student."].class_ != null ? Number(u["student."].class_) : null;
          sectionId = u["student."].section != null ? Number(u["student."].section) : null;
        }

        // 2) Overlay with cached class/section from localStorage when missing
        if (!classId) {
          const cid = Number(localStorage.getItem("classId"));
          if (!isNaN(cid)) classId = cid;
        }
        if (!sectionId) {
          const sid2 = Number(localStorage.getItem("sectionId"));
          if (!isNaN(sid2)) sectionId = sid2;
        }

        // 3) If still missing, use student id from LS and read student
        if (!studentId || !classId || !sectionId) {
          try {
            const sidRaw = localStorage.getItem("student") || localStorage.getItem("studentId");
            if (sidRaw) {
              const sid = Number(sidRaw);
              if (!isNaN(sid)) {
                studentId = studentId || sid;
                const res = await readStudent(sid);
                const row = Array.isArray(res) ? res[0] : res;
                if (row) {
                  const cls = row["class_."] || row.class_;
                  const sec = row["section."] || row.section;
                  classId = classId || (cls && (cls.id || Number(cls))) || null;
                  sectionId = sectionId || (sec && (sec.id || Number(sec))) || null;
                }
              }
            }
          } catch (_) {}
        }

        if (!studentId || !classId || !sectionId) {
          toast.error(t('humanResource.applyLeave.toast.missingStudentContext'));
          return;
        }

        if (isEditing && editingLeaveId) {
          await studentLeaveUpdate(Number(editingLeaveId), {
                apply_date: form.apply_date,
                from_date: form.leave_from,
                to_date: form.leave_to,
                reason: form.reason,
            document_upload_base64: form.document_base64,
                      document_upload_filename: form.document_filename || null,
          });
        } else {
          await studentLeaveCreate({
                  student: Number(studentId),
                  class_: Number(classId),
                  section: Number(sectionId),
                  apply_date: form.apply_date,
                  from_date: form.leave_from,
                  to_date: form.leave_to,
                  reason: form.reason,
            document_upload_base64: form.document_base64,
                  document_upload_filename: form.document_filename || null,
          });
        }
      } else {
        const result = await createLeave(payload);
      }

      setModalOpen(false);
      setIsEditing(false);
      setEditingLeaveId(null);

      setForm({
        role: roles.length > 0 ? roles[0].id.toString() : "",
        staff_name: filteredStaff.length > 0 ? filteredStaff[0].id : 0,
        apply_date: getCurrentDate(),
        leave_type: leaveTypes.length > 0 ? leaveTypes[0].id : 0,
        leave_from: "",
        leave_to: "",
        reason: "",
        note: "",
        document: null,
        document_filename: null,
        document_base64: undefined
      });

      await fetchLeaves(1, pageSize); 
      toast.custom((toastItem) => (
        <Toast
          type="success"
          message={isParentOrStudent && isEditing ? t('humanResource.applyLeave.toast.updated') : t('humanResource.applyLeave.toast.created')}
          onClose={() => toast.dismiss(toastItem.id)}
        />
      ));
    } catch (error) {
      console.error("Failed to create leave:", error);
      toast.custom((toastItem) => (
        <Toast
          type="error"
          message={isParentOrStudent && isEditing ? t('humanResource.applyLeave.toast.updateFailed') : t('humanResource.applyLeave.toast.createFailed')}
          onClose={() => toast.dismiss(toastItem.id)}
        />
      ));
    }
  };

  const studentColumns = buildStudentColumns(handleEditClick, handleDeleteClick, t);
  const staffColumns = buildStaffColumns(staffList, leaveTypes, handleViewDetails, handleDeleteClick, t);
  const columns = isParentOrStudent ? studentColumns : staffColumns;

  return (
    <Stack gap={6}>
      <div ref={tableRef} className="table-print-container">
        <CommonTable
          columns={columns}
          data={leaveRequests}
          subTitle={t('humanResource.applyLeave.subtitle')}
          icon={<GiThreeLeaves />}
          title={<span className="text-lg font-bold">{t('humanResource.applyLeave.title')}</span>}
          titleRight={
            <div className="flex items-center gap-4">
              <Button text={isParentOrStudent ? t('common.add') : t('humanResource.applyLeave.actions.apply')} onClick={handleOpenModal} />
              <ExportMenu
                model={isParentOrStudent ? "school.student.leave" : "school.leave"}
                userId={Number(localStorage.getItem("userId")) || 1}
                fields={[
                  "staff_name",
                  "leave_type",
                  "apply_date",
                  "leave_from",
                  "leave_to",
                  "status"
                ]}
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
                disabled={loading || totalItems === 0}
              />
            </div>}
          loading={loading}
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={totalItems}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        // pageSizeOptions={[10, 20, 50, 100]}
        />
      </div>
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={isParentOrStudent ? t('humanResource.applyLeave.modal.addTitle') : t('humanResource.applyLeave.modal.applyTitle')} size="lg">
        <form onSubmit={handleSubmitOpenConfirm} className="flex flex-col gap-4">
          <LeaveForm
            isParentOrStudent={isParentOrStudent}
            form={form}
            errors={errors}
            handleFormChange={handleFormChange}
            filteredStaff={filteredStaff}
            leaveTypes={leaveTypes}
            hasExistingAttachment={Boolean(existingAttachmentUrl)}
            existingAttachmentFilename={existingAttachmentFilename}
          />
          {/* Preview controls under the file inputs */}
          {(isParentOrStudent && (previewUrl || existingAttachmentUrl)) && (
            <div className="flex items-center justify-end gap-3 -mt-2">
              <button
                type="button"
                title={t('humanResource.applyLeave.detailsTitle')}
                aria-label={t('humanResource.applyLeave.detailsTitle')}
                className="cursor-pointer p-1 rounded hover:bg-gray-100"
                onClick={() => { openPreview(); }}
              >
                <RiEyeFill size={22} className="text-gray-600 hover:text-[#4E99AD]" />
              </button>
                    </div>
          )}
          <Flex justify="end">
            <Button type="button" text={t('humanResource.common.cancel')} variant="outlined" onClick={() => { setModalOpen(false); setIsEditing(false); setEditingLeaveId(null); }} className="mr-2" />
            <Button type="submit" text={isParentOrStudent ? (isEditing ? t('humanResource.common.update') : t('humanResource.common.save')) : t('humanResource.common.submit')} />
          </Flex>
        </form>
      </Modal>

      <DeleteConfirmationModal
        isOpen={deleteModalOpen}
        onClose={() => {
          setDeleteModalOpen(false);
          setSelectedLeaveId(null);
        }}
        onConfirm={handleDeleteLeave}
        title={t('humanResource.common.confirmDeleteTitle')}
        message={t('humanResource.applyLeave.confirmDeleteMessage')}
        confirmLabel={t('humanResource.common.yesDelete')}
        cancelLabel={t('humanResource.common.cancel')}
        type="delete"
      />

      <Modal
        isOpen={detailsModalOpen}
        onClose={() => { setDetailsModalOpen(false); setSelectedLeaveDetails(null); }}
        title={t('humanResource.applyLeave.detailsTitle')}
        size="lg"
      >
     {selectedLeaveDetails && (
          <StudentDetailsModalContent
            selectedLeaveDetails={selectedLeaveDetails}
            isParentOrStudent={isParentOrStudent}
            staffList={staffList}
            leaveTypes={leaveTypes}
            handleDownloadFile={handleDownloadFile}
          />
)}
      </Modal>

      <DeleteConfirmationModal
        isOpen={confirmSaveOpen}
        onClose={() => { setConfirmSaveOpen(false); setModalOpen(true); }}
        onConfirm={async () => {
          setConfirmSaveOpen(false);
          await proceedApply();
        }}
        title={isParentOrStudent ? (isEditing ? t('humanResource.applyLeave.confirm.updateTitle') : t('humanResource.applyLeave.confirm.createTitle')) : t('humanResource.applyLeave.confirm.submitTitle')}
        message={isParentOrStudent ? (isEditing ? t('humanResource.applyLeave.confirm.updateMessage') : t('humanResource.applyLeave.confirm.createMessage')) : t('humanResource.applyLeave.confirm.submitMessage')}
        confirmLabel={isParentOrStudent ? (isEditing ? t('humanResource.common.yesUpdate') : t('humanResource.applyLeave.actions.yesCreate')) : t('humanResource.applyLeave.actions.yesSubmit')}
        cancelLabel={t('humanResource.common.cancel')}
        type="save"
      />

      {/* File Preview Modal */}
      <Modal
        isOpen={previewOpen}
        onClose={() => {
          if (previewUrl && previewUrl.startsWith("blob:")) {
            try { URL.revokeObjectURL(previewUrl); } catch (_) {}
          }
          setPreviewOpen(false);
        }}
        title={previewTitle || t('humanResource.applyLeave.previewTitle')}
        size="lg"
      >
        <div className="w-full h-[70vh] flex items-center justify-center bg-gray-50">
          {previewUrl ? (
            previewMime && previewMime.startsWith("image/") ? (
              <img src={previewUrl} alt={previewTitle || t('humanResource.applyLeave.previewTitle')} className="max-w-full max-h-full object-contain" />
            ) : (previewMime === "application/pdf" || (previewUrl && previewUrl.toLowerCase().endsWith(".pdf"))) ? (
              <PDFProxyViewer url={previewUrl} />
            ) : (
              <a href={previewUrl} target="_blank" rel="noreferrer" className="text-[#4E99AD] underline">{t('humanResource.applyLeave.openFile')}</a>
            )
          ) : (
            <span className="text-gray-500">{t('humanResource.applyLeave.noPreview')}</span>
          )}
        </div>
      </Modal>

      {/* Hidden PDF proxy viewer component to handle CORS by fetching as blob and rendering blob URL */}
      
    </Stack>
  );
}

function PDFProxyViewer({ url }: { url: string }) {
  const { t } = useTranslation();
  const [blobUrl, setBlobUrl] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let toRevoke: string | null = null;
    async function run() {
      try {
        setError(null);
        setBlobUrl(null);
        const res = await fetch(url, { mode: "cors" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        const local = URL.createObjectURL(blob);
        toRevoke = local;
        setBlobUrl(local);
      } catch (e: any) {
        setError(e?.message || t('humanResource.applyLeave.errors.loadPdfFailed'));
      }
    }
    run();
    return () => {
      if (toRevoke) {
        try { URL.revokeObjectURL(toRevoke); } catch (_) {}
      }
    };
  }, [url, t]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center gap-3">
        <span className="text-sm text-red-600">{error}</span>
        <a href={url} target="_blank" rel="noreferrer" className="text-[#4E99AD] underline">{t('humanResource.applyLeave.pdfViewer.openPdf')}</a>
      </div>
    );
  }

  if (!blobUrl) return <span className="text-gray-500">{t('humanResource.applyLeave.pdfViewer.loading')}</span>;

  return (
    <object data={blobUrl} type="application/pdf" className="w-full h-full">
      <a href={blobUrl} target="_blank" rel="noreferrer" className="text-[#4E99AD] underline">{t('humanResource.applyLeave.pdfViewer.openPdf')}</a>
    </object>
  );
}
