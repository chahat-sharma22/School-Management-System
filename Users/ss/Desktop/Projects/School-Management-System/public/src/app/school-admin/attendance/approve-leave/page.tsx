"use client";

import React, { useEffect, useState, useRef } from "react";
import { fetchClasses, fetchSectionIdsForClass, readClassSectionsByIds } from "@/lib/api/academics/classes";
import {
  fetchStudentLeaveRequests,
  getStudentLeaveRequestsByIds,
  updateStudentLeaveStatus,
  createStudentLeaveRequest,
  deleteStudentLeaveRequest,
  fetchAllStudentLeaveRequests,
  updateStudentLeaveRequest
} from "@/lib/api/attendance";
import { fetchStudentsByClassAndSection } from "@/lib/api/student-info/student-details";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import CommonTable from "@/components/ui/CommonTable";
import Toast from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { FaEdit, FaTrash, FaEye, FaUser } from 'react-icons/fa';
import toast from 'react-hot-toast';
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next"; 
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";

interface Class {
  id: number;
  name: string;
  code?: string;
  description?: string;
}

interface Section {
  id: number;
  name: string;
}

interface Student {
  id: number;
  admission_no: string;
  first_name: string;
  last_name: string;
  roll_number?: string;
  class_: number | string;
  section: number | string;
  gender?: string;
  date_of_birth?: string;
  category?: string;
  mobile_number?: string;
  parents_name?: string;
  status?: string;
  email?: string;
}

// Helper to format Tryton date objects
function formatDate(dateObj: any) {
  if (!dateObj || typeof dateObj !== 'object') return '';
  const { year, month, day } = dateObj;
  if (year && month && day) {
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
  return '';
}

function formatDateForInput(dateObj: any) {
  return formatDate(dateObj);
}

function capitalizeStatus(status: string) {
  if (!status) return '';
  return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
}

// Inline Modal
function InlineModal({
  isOpen,
  onClose,
  title,
  children,
  size = "md",
}: {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "full";
}) {
  if (!isOpen) return null;

  const sizeClasses = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
    xl: "max-w-4xl",
    full: "max-w-7xl",
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50 z-[1000]" onClick={onClose} />
      <div
        className={`relative z-[1010] w-full p-4 bg-white rounded-lg shadow-lg ${sizeClasses[size]}`}
        style={{ maxHeight: "90vh", overflowY: "auto", width: size === "full" ? "95%" : undefined }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          {title && <h2 className="text-xl font-semibold text-gray-800">{title}</h2>}
          <button
            className="absolute right-4 top-4 flex items-center justify-center w-10 h-10 rounded-full hover:bg-gray-300"
            onClick={onClose}
            type="button"
          >
            <span className="text-2xl">&times;</span>
          </button>
        </div>
        <div className="flex flex-col overflow-y-auto max-h-[calc(100vh-8rem)]">
          {children}
        </div>"
      </div>
    </div>
  );
}

const ApproveLeavePage = () => {
  const { t } = useTranslation();
  const [classes, setClasses] = useState<Class[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [selectedClass, setSelectedClass] = useState<number | null>(null);
  const [selectedSection, setSelectedSection] = useState<number | null>(null);
  const [leaveRequests, setLeaveRequests] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [sectionLoading, setSectionLoading] = useState(false);
  const [error, setError] = useState("");
  const [showTable, setShowTable] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<null | { type: 'approve' | 'reject' | 'delete'; id: number }>(null);
  const [previewData, setPreviewData] = useState<{ dataUrl: string; mimeType: string; filename: string } | null>(null);
  const [editData, setEditData] = useState<any | null>(null);
  const [editForm, setEditForm] = useState<any>({
    class_: '', section: '', student: '', apply_date: '', from_date: '', to_date: '',
    reason: '', status: 'Pending', approved_by: null, attachment_url: '', attachment_filename: '',
  });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('edit');
  const [modalSections, setModalSections] = useState<Section[]>([]);
  const [modalStudents, setModalStudents] = useState<Student[]>([]);
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Attendance", "Approve Leave");

  const statusOptions = [
    { label: t("Attendance.approveLeave.Pending"), value: "Pending" },
    { label: t("Attendance.approveLeave.Approved"), value: "Approved" },
    { label: t("Attendance.approveLeave.Disapproved"), value: "Disapproved" }
  ];

  // Fetch Classes
  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const cls = await fetchClasses();
        setClasses(Array.isArray(cls) ? cls : cls?.result || []);
      } catch {
        toast.custom((tItem) => (
          <Toast type="error" message= {t("Attendance.approveLeave.Failed to load classes")} onClose={() => toast.dismiss(tItem.id)} />
        ));
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  // Fetch All Leaves on Mount
  useEffect(() => {
    async function fetchAllLeaves() {
      setLoading(true);
      try {
        const res = await fetchAllStudentLeaveRequests();
        const idData = Array.isArray(res) ? res : res?.result || [];
        const ids = idData.map((item: any) => item.id).filter(Boolean);
        if (!ids.length) {
          setLeaveRequests([]);
          setShowTable(true);
          return;
        }
        const detailsRes = await getStudentLeaveRequestsByIds(ids);
        const details = Array.isArray(detailsRes) ? detailsRes : detailsRes?.result || [];
        setLeaveRequests(details.map((item: any) => ({
          ...item,
          student_name: `${item["student."]?.first_name || ''} ${item["student."]?.last_name || ''}`.trim(),
          class_name: item["class_."]?.name || '',
          section_name: item["section."]?.name || '',
          approved_by_name: item["approved_by."]?.name || '', // Enrich name
        })));
        setShowTable(true);
      } catch {
        toast.custom((tItem) => (
          <Toast type="error" message={t("Attendance.approveLeave.Failed to load leave requests")} onClose={() => toast.dismiss(tItem.id)} />
        ));
      } finally {
        setLoading(false);
      }
    }
    fetchAllLeaves();
  }, []);

  // Fetch Sections for Class
  useEffect(() => {
    async function fetchSectionsForClass() {
      if (!selectedClass) {
        setSections([]);
        setSelectedSection(null);
        return;
      }
      setSectionLoading(true);
      try {
        const idsRes = await fetchSectionIdsForClass(selectedClass);
        const ids = Array.isArray(idsRes) ? idsRes : idsRes?.result || [];
        if (!ids.length) {
          setSections([]);
          return;
        }
        const detailsRes = await readClassSectionsByIds(ids);
        const details = Array.isArray(detailsRes) ? detailsRes : detailsRes?.result || [];
        const uniqueSections = Array.from(
          new Map(details.map((cs: any) => [cs.section, { id: cs.section, name: cs["section."]?.name || "" }])).values()
        ) as Section[];
        setSections(uniqueSections);
        setSelectedSection(uniqueSections[0]?.id || null);
      } catch {
        toast.custom((tItem) => (
          <Toast type="error" message={t("Attendance.approveLeave.Failed to load sections")} onClose={() => toast.dismiss(tItem.id)} />
        ));
      } finally {
        setSectionLoading(false);
      }
    }
    fetchSectionsForClass();
  }, [selectedClass]);

  // Handle Search
  const handleSearch = async () => {
    setLoading(true);
    setShowTable(false);
    try {
      let ids: number[] = [];
      if (selectedClass && selectedSection) {
        const res = await fetchStudentLeaveRequests({ classId: selectedClass, sectionId: selectedSection });
        ids = (Array.isArray(res) ? res : res?.result || []).map((x: any) => x.id).filter(Boolean);
      } else {
        const res = await fetchAllStudentLeaveRequests();
        ids = (Array.isArray(res) ? res : res?.result || []).map((x: any) => x.id).filter(Boolean);
      }
      if (!ids.length) {
        setLeaveRequests([]);
        setShowTable(true);
        return;
      }
      const detailsRes = await getStudentLeaveRequestsByIds(ids);
      const details = Array.isArray(detailsRes) ? detailsRes : detailsRes?.result || [];
      setLeaveRequests(details.map((item: any) => ({
        ...item,
        student_name: `${item["student."]?.first_name || ''} ${item["student."]?.last_name || ''}`.trim(),
        class_name: item["class_."]?.name || '',
        section_name: item["section."]?.name || '',
        approved_by_name: item["approved_by."]?.name || '',
      })));
      setShowTable(true);
    } catch {
      toast.custom((tItem) => (
        <Toast type="error" message={t("Attendance.approveLeave.Failed to fetch leave requests")} onClose={() => toast.dismiss(tItem.id)} />
      ));
    } finally {
      setLoading(false);
    }
  };

  // Approve / Reject
  const handleApprove = (id: number) => { setConfirmAction({ type: 'approve', id }); setConfirmModalOpen(true); };
  const handleReject = (id: number) => { setConfirmAction({ type: 'reject', id }); setConfirmModalOpen(true); };
  const handleDelete = (id: number) => { setConfirmAction({ type: 'delete', id }); setConfirmModalOpen(true); };

  const handleConfirmApprove = async () => {
    if (!confirmAction?.id) return;
    setLoading(true);
    try {
      await updateStudentLeaveStatus([{ id: confirmAction.id, status: "Approved" }]);
      setLeaveRequests(prev => prev.map(r => r.id === confirmAction.id ? { ...r, status: "Approved", "approved_by.": { id: Number(localStorage.getItem("userId")), name: "You" } } : r));
      toast.custom((tItem) => <Toast type="success" message={t("Attendance.approveLeave.Leave approved!")} onClose={() => toast.dismiss(tItem.id)} />);
    } catch { toast.custom((tItem) => <Toast type="error" message={t("Attendance.approveLeave.Failed to approve" )}onClose={() => toast.dismiss(tItem.id)} />); }
    finally { setLoading(false); setConfirmModalOpen(false); setConfirmAction(null); }
  };

  const handleConfirmReject = async () => {
    if (!confirmAction?.id) return;
    setLoading(true);
    try {
      await updateStudentLeaveStatus([{ id: confirmAction.id, status: "Rejected" }]);
      setLeaveRequests(prev => prev.map(r => r.id === confirmAction.id ? { ...r, status: "Rejected" } : r));
      toast.custom((tItem) => <Toast type="success" message={t("Attendance.approveLeave.Leave rejected!")} onClose={() => toast.dismiss(tItem.id)} />);
    } catch { toast.custom((tItem) => <Toast type="error" message={t("Attendance.approveLeave.Failed to reject" )}onClose={() => toast.dismiss(tItem.id)} />); }
    finally { setLoading(false); setConfirmModalOpen(false); setConfirmAction(null); }
  };

  const handleConfirmDelete = async () => {
    if (!confirmAction?.id) return;
    setLoading(true);
    try {
      await deleteStudentLeaveRequest(confirmAction.id);
      setLeaveRequests(prev => prev.filter(r => r.id !== confirmAction.id));
      toast.custom((tItem) => <Toast type="error" message={t("Attendance.approveLeave.Leave deleted!")} onClose={() => toast.dismiss(tItem.id)} />);
    } catch { toast.custom((tItem) => <Toast type="error" message={t("Attendance.approveLeave.Failed to delete")} onClose={() => toast.dismiss(tItem.id)} />); }
    finally { setLoading(false); setConfirmModalOpen(false); setConfirmAction(null); }
  };

  // Edit / Add
  const handleAdd = () => {
    setModalMode('add');
    setEditData(null);
    setEditForm({ class_: '', section: '', student: '', apply_date: '', from_date: '', to_date: '', reason: '', status: 'Pending', approved_by: null, document: '', document_filename: '' });
    setEditModalOpen(true);
  };

  const handleEdit = async (row: any) => {
    setModalMode('edit');
    setEditData(row);
    const classId = row.class_?.id || row["class_."]?.id || row.class_;
   let uniqueSections: Section[] = [];

if (classId) {
  try {
    const idsRes = await fetchSectionIdsForClass(classId);
    const ids = Array.isArray(idsRes) ? idsRes : idsRes?.result || [];

    if (ids.length) {
      const detailsRes = await readClassSectionsByIds(ids);
      const details = Array.isArray(detailsRes)
        ? detailsRes
        : detailsRes?.result || [];

      // 👇 Explicitly tell TypeScript this is a Section[]
      uniqueSections = Array.from(
        new Map(
          (details as any[]).map((cs: any) => [
            cs.section,
            { id: cs.section, name: cs["section."]?.name || "" } as Section,
          ])
        ).values()
      ) as Section[];
    }
  } catch (error) {
    console.error("Error fetching sections:", error);
  }
    }
    const sectionId = row.section?.id || row["section."]?.id || row.section;
    if (sectionId && !uniqueSections.find(s => s.id === Number(sectionId))) {
      uniqueSections.push({ id: Number(sectionId), name: row["section."]?.name || `Section ${sectionId}` });
    }
    setModalSections(uniqueSections);
    setEditForm({
      class_: classId,
      section: sectionId,
      student: row.student?.id || row["student."]?.id || '',
      apply_date: formatDateForInput(row.apply_date),
      from_date: formatDateForInput(row.from_date),
      to_date: formatDateForInput(row.to_date),
      reason: row.reason || '',
      status: capitalizeStatus(row.status),
      approved_by: null,
      document: row.document?.base64 || '',
      document_filename: row.document_filename || '',
    });
    setEditModalOpen(true);
  };

  const handleEditFormChange = (field: string, value: any) => {
    setEditForm((prev: any) => ({ ...prev, [field]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast.custom((tItem) => <Toast type="error" message={t("Attendance.approveLeave.File > 5MB")} onClose={() => toast.dismiss(tItem.id)} />);
    const allowed = ['application/pdf', 'image/jpeg', 'image/png'];
    if (!allowed.includes(file.type)) return toast.custom((tItem) => <Toast type="error" message={t("Attendance.approveLeave.Only PDF/JPEG/PNG")} onClose={() => toast.dismiss(tItem.id)} />);
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = (reader.result as string).split(',')[1];
      setEditForm((prev: any) => ({ ...prev, document: base64, document_filename: file.name }));
    };
    reader.readAsDataURL(file);
  };

  const handlePreviewDocument = () => {
    if (editForm.document) {
      const mime = editForm.document_filename.endsWith('.pdf') ? 'application/pdf' : editForm.document_filename.endsWith('.png') ? 'image/png' : 'image/jpeg';
      setPreviewData({ dataUrl: `data:${mime};base64,${editForm.document}`, mimeType: mime, filename: editForm.document_filename });
      setPreviewModalOpen(true);
    }
  };

  const handleRemoveDocument = () => {
    setEditForm((prev: any) => ({ ...prev, document: null, document_filename: '' }));
  };

  const handleEditSave = async () => {
    setEditLoading(true);
    setEditError("");
    try {
      const required = ['class_', 'section', 'student', 'apply_date', 'from_date', 'to_date', 'status'];
      if (required.some(f => !editForm[f])) throw new Error(t("Attendance.approveLeave.Fill all required fields"));

      const datesValid = !(
        (editForm.from_date < editForm.apply_date) ||
        (editForm.to_date < editForm.apply_date) ||
        (editForm.to_date < editForm.from_date)
      );
      if (!datesValid) throw new Error("Invalid dates");

      if (modalMode === 'edit') {
        await updateStudentLeaveRequest(editData.id, {
          class_: Number(editForm.class_),
          section: Number(editForm.section),
          student: Number(editForm.student),
          apply_date: editForm.apply_date,
          from_date: editForm.from_date,
          to_date: editForm.to_date,
          reason: editForm.reason,
          status: editForm.status.toLowerCase(),
          document_upload: editForm.document,
          document_upload_filename: editForm.document_filename,
        });
        handleSearch(); // Refresh
      } else {
        const res = await createStudentLeaveRequest({
          student: Number(editForm.student),
          class_: Number(editForm.class_),
          section: Number(editForm.section),
          apply_date: editForm.apply_date,
          from_date: editForm.from_date,
          to_date: editForm.to_date,
          reason: editForm.reason,
          status: 'pending',
          document_upload: editForm.document || null,
          document_upload_filename: editForm.document_filename || null,
        });
        const newId = res?.result?.[0]?.id;
        if (newId) handleSearch();
      }
      setEditModalOpen(false);
      toast.custom((tItem) => <Toast type="success" message={modalMode === 'add' ? t("Attendance.approveLeave.Leave added!"): t("Attendance.approveLeave.Leave updated!")} onClose={() => toast.dismiss(tItem.id)} />);
    } catch (err: any) {
      setEditError(err.message || "Failed to save");
      toast.custom((tItem) => <Toast type="error" message={err.message || t("Attendance.approveLeave.Failed")} onClose={() => toast.dismiss(tItem.id)} />);
    } finally {
      setEditLoading(false);
    }
  };

  
  // Filter
  const filteredRequests = leaveRequests.filter((req) => {
    const term = search.toLowerCase().trim();
    if (!term) return true;
    return [
      req.student_name,
      req.status,
      req.approved_by_name,
      req.class_name,
      req.section_name,
      formatDate(req.from_date),
      formatDate(req.to_date)
    ].some(field => field?.toLowerCase().includes(term));
  });
  const buildExportFilters = (search = "") => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;
    if (tenantId) filters.push(["tenant", "=", Number(tenantId)]);
    if (selectedClass) filters.push(["class_", "=", Number(selectedClass)]);
    if (selectedSection) filters.push(["section", "=", Number(selectedSection)]);
    if (search) {
      filters.push(["OR",
        ["student.first_name", "ilike", `%${search}%`],
        ["student.last_name", "ilike", `%${search}%`],
        ["status", "ilike", `%${search}%`],
        ["approved_by.name", "ilike", `%${search}%`],
        ["class_.name", "ilike", `%${search}%`],
        ["section.name", "ilike", `%${search}%`],
      ]);
    }
    return filters;
  };

  useEffect(() => {
    if (!editModalOpen) return;
    async function loadSections() {
      const classId = editForm.class_ ? Number(editForm.class_) : null;
      if (!classId) { setModalSections([]); return; }
      try {
        const ids = await fetchSectionIdsForClass(classId);
        const details = ids.length ? await readClassSectionsByIds(ids) : [];
        const data = Array.isArray(details) ? details : details?.result || [];
        const secs = Array.from(new Map(data.map((cs: any) => [cs.section, { id: cs.section, name: cs["section."]?.name || "" }])).values());
        setModalSections(secs as Section[]);
      } catch { setModalSections([]); }
    }
    loadSections();
  }, [editForm.class_, editModalOpen]);

  useEffect(() => {
    if (!editModalOpen) return;
    async function loadStudents() {
      const classId = editForm.class_ ? Number(editForm.class_) : null;
      const sectionId = editForm.section ? Number(editForm.section) : null;
      if (!classId || !sectionId) { setModalStudents([]); return; }
      try {
        const res = await fetchStudentsByClassAndSection(classId, sectionId);
        setModalStudents(Array.isArray(res) ? res : res?.result || []);
      } catch { setModalStudents([]); }
    }
    loadStudents();
  }, [editForm.class_, editForm.section, editModalOpen]);

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
              <FaUser size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t("Attendance.approveLeave.Approve Student Leave")}</h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">{t("Attendance.approveLeave.Approve or reject student leave requests")}</div>
            </div>
          </div>
          <div className="w-full md:w-auto max-w-lg">
            <Flex gap={4} className="items-end">
              <Input placeholder={t("Attendance.approveLeave.Search...")} value={search} onChange={e => setSearch(e.target.value)} className="w-[182px] h-10" />
              {actions?.includes("ADD") && <Button onClick={handleAdd} className="bg-[#4E99AD] text-white px-4 py-1.5 rounded-md flex items-center gap-2">{t("Attendance.approveLeave.Add")}</Button>}
            </Flex>
          </div>
        </Flex>

        <div className="p-4">
          <div className="bg-white rounded-lg shadow-none p-0 mb-6 w-full">
            <div className="text-lg font-semibold mb-2">{t("Attendance.approveLeave.Select Criteria")}</div>
            <form onSubmit={e => e.preventDefault()}>
              <div className="flex flex-wrap gap-6 items-end">
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">{t("Attendance.approveLeave.Class")}</label>
                  <select className="w-full px-3 py-2 border border-gray-300 rounded-md" value={selectedClass ?? ''} onChange={e => setSelectedClass(e.target.value ? Number(e.target.value) : null)}>
                    <option value="">{t("Attendance.approveLeave.All Classes")}</option>
                    {classes.map(cls => <option key={cls.id} value={cls.id}>{cls.name}</option>)}
                  </select>
                </div>
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">{t("Attendance.approveLeave.Section")}</label>
                  <select className="w-full px-3 py-2 border border-gray-300 rounded-md" value={selectedSection ?? ''} onChange={e => setSelectedSection(e.target.value ? Number(e.target.value) : null)} disabled={!selectedClass || sectionLoading}>
                    <option value="">{t("Attendance.approveLeave.All Sections")}</option>
                    {sections.map(sec => <option key={sec.id} value={sec.id}>{sec.name}</option>)}
                  </select>
                </div>
                <button className="bg-[#4E99AD] text-white px-6 py-2 rounded" onClick={handleSearch} disabled={loading}>
                  {loading ? t("Attendance.approveLeave.Searching...") : t("Attendance.approveLeave.Search")}
                </button>
                <ExportMenu
                  model="school.student.leave"
                  userId={Number(localStorage.getItem("userId")) || 1}
                  fields={["class_.name", "section.name", "student.first_name", "student.last_name", "apply_date", "from_date", "to_date", "reason", "status", "approved_by.name"]}
                  options={["csv", "excel", "pdf", "print"]}
                  tableRef={tableRef}
                  filters={buildExportFilters(search)}
                  disabled={loading || filteredRequests.length === 0}
                />
              </div>
            </form>
          </div>

          <div className="w-full overflow-x-auto">
            {error && <div className="text-red-600 mb-4">{error}</div>}
            <div ref={tableRef}>
              <CommonTable
                columns={[
                  { header: <span className="text-xs whitespace-nowrap">{t("Attendance.approveLeave.Student Name")}</span>, accessor: "student_name", className: "text-xs font-medium text-gray-800 min-w-[180px]" },
                  { header: <span className="text-xs whitespace-nowrap">{t("Attendance.approveLeave.Class")}</span>, accessor: "class_name", className: "text-xs text-gray-700 min-w-[120px]" },
                  { header: <span className="text-xs whitespace-nowrap">{t("Attendance.approveLeave.Section")}</span>, accessor: "section_name", className: "text-xs text-gray-700 min-w-[100px]" },
                  { header: <span className="text-xs whitespace-nowrap">{t("Attendance.approveLeave.Apply Date")}</span>, accessor: "apply_date", cell: v => formatDate(v), className: "text-xs text-gray-700" },
                  { header: <span className="text-xs whitespace-nowrap">{t("Attendance.approveLeave.From Date")}</span>, accessor: "from_date", cell: v => formatDate(v), className: "text-xs text-gray-700" },
                  { header: <span className="text-xs whitespace-nowrap">{t("Attendance.approveLeave.To Date")}</span>, accessor: "to_date", cell: v => formatDate(v), className: "text-xs text-gray-700" },
                  {
                    header: <span className="text-xs whitespace-nowrap">{t("Attendance.approveLeave.Status")}</span>,
                    accessor: "status",
                    cell: (value:any) => {
                      const color = value === "approved" ? "bg-green-100 text-green-800" :
                                   value === "pending" ? "bg-yellow-100 text-yellow-800" :
                                   value === "disapproved" ? "bg-red-100 text-red-800" : "text-gray-700";
                      return <span className={`inline-block px-2 py-1 rounded-full text-xs font-semibold ${color}`}>{capitalizeStatus(value)}</span>;
                    },
                    className: "text-xs"
                  },
                  {
                    header: <span className="text-xs whitespace-nowrap">{t("Attendance.approveLeave.Approval by")}</span>,
                    accessor: "approved_by.",
                    cell: (value: any) => value?.name || "-",
                    className: "text-xs text-gray-700"
                  },
                  {
                    header: <span className="text-xs whitespace-nowrap">{t("Attendance.approveLeave.Action")}</span>,
                    accessor: "id",
                    cell: (_, row) => (
                      <div className="flex gap-4 items-center">
                        {actions?.includes("EDIT") && <button onClick={() => handleEdit(row)} title={t("Attendance.approveLeave.Edit")}><FaEdit size={22} className="text-gray-400 hover:text-green-600" /></button>}
                        {actions?.includes("DELETE") && <button onClick={() => handleDelete(row.id)} title={t("Attendance.approveLeave.Delete")}><FaTrash size={22} className="text-gray-400 hover:text-red-700" /></button>}
                      </div>
                    ),
                    className: "text-xs"
                  }
                ]}
                data={filteredRequests}
                loading={loading}
                pageSize={10}
                totalItems={filteredRequests.length}
                className="min-w-[900px] divide-y divide-gray-200 text-xs sm:text-sm"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Edit/Add Modal */}
      <InlineModal isOpen={editModalOpen} onClose={() => setEditModalOpen(false)} title={modalMode === 'add' ? t("Attendance.approveLeave.Add Leave") :  t("Attendance.approveLeaveEdit Leave")} size="xl">
        <form onSubmit={e => { e.preventDefault(); handleEditSave(); }} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
           <div>
  <label>{t("Attendance.approveLeave.Class")}<span className="text-red-500">*</span></label>
  <select
    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
    value={editForm.class_}
    onChange={e => handleEditFormChange('class_', e.target.value)}
  >
    <option value="">{t("Attendance.approveLeave.Select")}</option>
    {classes.map(c => (
      <option key={c.id} value={c.id}>{c.name}</option>
    ))}
  </select>
</div>

<div>
  <label>{t("Attendance.approveLeave.Section")}<span className="text-red-500">*</span></label>
  <select
    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD] disabled:bg-gray-100"
    value={editForm.section}
    onChange={e => handleEditFormChange('section', e.target.value)}
    disabled={!editForm.class_}
  >
    <option value="">{t("Attendance.approveLeave.Select")}</option>
    {modalSections.map(s => (
      <option key={s.id} value={s.id}>{s.name}</option>
    ))}
  </select>
</div>

<div>
  <label>{t("Attendance.approveLeave.Student")} <span className="text-red-500">*</span></label>
  <select
    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD] disabled:bg-gray-100"
    value={editForm.student}
    onChange={e => handleEditFormChange('student', e.target.value)}
    disabled={!editForm.section}
  >
    <option value="">{t("Attendance.approveLeave.Select")}</option>
    {modalStudents.map(s => (
      <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>
    ))}
  </select>
</div>

<div>
  <label>{t("Attendance.approveLeave.Apply Date")}<span className="text-red-500">*</span></label>
  <Input
    type="date"
    value={editForm.apply_date}
    onChange={e => handleEditFormChange('apply_date', e.target.value)}
  />
</div>

            <div><label>{t("Attendance.approveLeave.From Date")} <span className="text-red-500">*</span></label><Input type="date" value={editForm.from_date} onChange={e => handleEditFormChange('from_date', e.target.value)} min={editForm.apply_date} /></div>
            <div><label>{t("Attendance.approveLeave.To Date")}<span className="text-red-500">*</span></label><Input type="date" value={editForm.to_date} onChange={e => handleEditFormChange('to_date', e.target.value)} min={editForm.from_date || editForm.apply_date} /></div>
          </div>
          <div><label>{t("Attendance.approveLeave.Reason")}</label><textarea className="w-full px-3 py-2 border border-gray-400 rounded-md focus:outline-none focus:ring-1 focus:ring-[#4E99AD]" value={editForm.reason} onChange={e => handleEditFormChange('reason', e.target.value)} rows={2} /></div>
          <div><label>{t("Attendance.approveLeave.Status")}<span className="text-red-500">*</span></label>
            <div className="flex gap-6">
              {statusOptions.map(s => (
                <label key={s.value} className="flex items-center"><input type="radio" name="status" checked={editForm.status === s.value} onChange={() => handleEditFormChange('status', s.value)} className="mr-1" /><span className="ml-2">{s.label}</span></label>
              ))}
            </div>
          </div>
          <div>
            <label>{t("Attendance.approveLeave.Attach Document")}</label>
            <div className="border-2 border-gray-400 border-dashed rounded-md p-6 text-center">
              {editForm.document_filename ? (
                <div className="flex justify-center items-center gap-2">
                  <span className="text-[#4E99AD] truncate max-w-[200px]">{editForm.document_filename}</span>
                  <button type="button" onClick={handlePreviewDocument}><FaEye /></button>
                  <button type="button" onClick={handleRemoveDocument} className="text-red-500">&times;</button>
                </div>
              ) : (
                <input type="file" accept=".pdf,image/jpeg,image/png" onChange={handleFileChange} className="block w-full" />
              )}
            </div>
          </div>
          {editError && <div className="text-red-500">{editError}</div>}
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={() => setEditModalOpen(false)} className="bg-gray-400 text-white">{t("Attendance.approveLeave.Cancel")}</Button>
            <Button type="submit" disabled={editLoading} className="bg-[#4E99AD] text-white">{editLoading ? t("Attendance.approveLeave.Saving...") : t("Attendance.approveLeave.Save")}</Button>
          </div>
        </form>
      </InlineModal>

      {/* Preview Modal */}
      <InlineModal isOpen={previewModalOpen} onClose={() => { setPreviewModalOpen(false); setPreviewData(null); }} title={previewData?.filename || "Preview"} size="lg">
        {previewData && (previewData.mimeType === 'application/pdf' ? 
          <iframe src={previewData.dataUrl} className="w-full h-[60vh]" /> : 
          <img src={previewData.dataUrl} alt="" className="max-h-[60vh] mx-auto" />
        )}
      </InlineModal>

      {/* Confirm Modal */}
      <ConfirmModal
        isOpen={confirmModalOpen}
        onClose={() => { setConfirmModalOpen(false); setConfirmAction(null); }}
        onConfirm={() => {
          if (confirmAction?.type === 'approve') handleConfirmApprove();
          else if (confirmAction?.type === 'reject') handleConfirmReject();
          else if (confirmAction?.type === 'delete') handleConfirmDelete();
        }}
        title={t("Attendance.approveLeave.Confirm Action")}
        message={confirmAction?.type === t("Attendance.approveLeave.approve") ?  t("Attendance.approveLeave.Approve this leave?" ): confirmAction?.type ===  t("Attendance.approveLeave.reject") ?  t("Attendance.approveLeave.Reject this leave?") :  t("Attendance.approveLeave.Delete this leave?")}
        confirmLabel={confirmAction?.type === t("Attendance.approveLeave.approve") ?  t("Attendance.approveLeave.Approve") : confirmAction?.type === t("Attendance.approveLeave.reject") ?  t("Attendance.approveLeave.Reject") :  t("Attendance.approveLeave.Delete")}
        cancelLabel= {t("Attendance.approveLeave.Cancel")}
        type={confirmAction?.type === 'delete' ? 'delete' : 'save'}
      />
    </Stack>
  );
};

export default ApproveLeavePage;