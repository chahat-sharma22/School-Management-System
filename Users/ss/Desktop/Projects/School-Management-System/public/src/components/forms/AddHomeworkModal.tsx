"use client";

import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";

import Button from "@/components/ui/Button";
import PresentationEditor from "@/components/ui/Editor";
import Toast from "@/components/ui/Toast";
import {
  fetchClasses,
  fetchSections,
  fetchSubjectGroups,
  fetchSubjectsOriginal,
  createHomework
} from "@/lib/api/homework";
import { fileToBase64 } from "@/shared/lib/utils/helper";

// Helper to convert dd-mm-yyyy or mm/dd/yyyy to yyyy-mm-dd
function toInputDate(val: string): string {
  if (!val) return " ";
  // If already yyyy-mm-dd
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
  // If mm/dd/yyyy
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(val)) {
    const [mm, dd, yyyy] = val.split("/");
    return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
  }
  // If dd-mm-yyyy
  if (/^\d{2}-\d{2}-\d{4}$/.test(val)) {
    const [dd, mm, yyyy] = val.split("-");
    return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
  }
  // If dd/mm/yyyy
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(val)) {
    const [dd, mm, yyyy] = val.split("/");
    return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
  }
  return val;
}

interface AddHomeworkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onHomeworkCreated?: () => void; // Callback to refresh homework list
  editData?: any;
  onHomeworkUpdated?: (id: number, changedFields: any) => void;
}

interface DropdownOption {
  id: number;
  name: string;
}

interface HomeworkFormData {
  class: string;
  section: string;
  subjectGroup: string;
  subject: string;
  homeworkDate: string;
  submissionDate: string;
  maxMarks: string;
  description: string;
  attachment: File | null;
  attachment_url: string;
  document_upload: string;
  document_upload_filename: string;
}

const AddHomeworkModal: React.FC<AddHomeworkModalProps> = ({
  isOpen,
  onClose,
  editData,
  onHomeworkUpdated,
  onHomeworkCreated,
}) => {
  // All hooks must be called unconditionally at the top
  const [formData, setFormData] = useState<HomeworkFormData>({
    class: "",
    section: "",
    subjectGroup: "",
    subject: "",
    homeworkDate: "",
    submissionDate: "",
    maxMarks: "",
    description: "",
    attachment: null,
    attachment_url: "",
    document_upload: "",
    document_upload_filename: ""
  });
  const [originalData, setOriginalData] = useState<HomeworkFormData | null>(null);
  const [classOptions, setClassOptions] = useState<DropdownOption[]>([]);
  const [sectionOptions, setSectionOptions] = useState<DropdownOption[]>([]);
  const [filteredSectionOptions, setFilteredSectionOptions] = useState<DropdownOption[]>([]);
  const [subjectGroupOptions, setSubjectGroupOptions] = useState<DropdownOption[]>([]);
  const [filteredSubjectGroupOptions, setFilteredSubjectGroupOptions] = useState<DropdownOption[]>([]);
  const [subjectOptions, setSubjectOptions] = useState<DropdownOption[]>([]);
  const [allSubjects, setAllSubjects] = useState<DropdownOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Filter sections by selected class using proper relationship
  useEffect(() => {
    if (!formData || !sectionOptions || !classOptions) return;
    if (formData.class) {
      const selectedClassObj = classOptions.find((cls) => String(cls.id) === formData.class);
      const classWithSections = selectedClassObj as any;
      const filteredSections =
        classWithSections && Array.isArray(classWithSections.sections)
          ? sectionOptions.filter((sec) => classWithSections.sections.includes(Number(sec.id)))
          : [];
      setFilteredSectionOptions(filteredSections);
    } else {
      setFilteredSectionOptions([]);
    }
  }, [formData, sectionOptions, classOptions]);

  const resetForm = () => {
    setFormData({
      class: "",
      section: "",
      subjectGroup: "",
      subject: "",
      homeworkDate: "",
      submissionDate: "",
      maxMarks: "",
      description: "",
      attachment: null,
      document_upload: "",
      attachment_url: "",
      document_upload_filename: ""
    });
    const fileInput = document.getElementById("modal-attachment") as HTMLInputElement;
    if (fileInput) fileInput.value = "";
  };
  function normalizePhotoForApi(photo: any) {
  if (!photo) return null;
  if (typeof photo === 'string') {
    if (photo.startsWith('data:')) {
      return photo.split(',').pop() || '';
    }
    // If it's already base64, just return it
    return photo;
  }
  return null;
}

  // Filter subject groups by selected class and section using proper relationship
  useEffect(() => {
    if (!formData || !subjectGroupOptions || !classOptions) return;
    if (formData.class && formData.section) {
      const selectedClassObj = classOptions.find((cls) => String(cls.id) === formData.class);
      const filteredSubjectGroups = selectedClassObj
        ? subjectGroupOptions.filter((sg) => {
            const sgWithRelations = sg as any;
            return (
              sgWithRelations.class_ === selectedClassObj.id &&
              Array.isArray(sgWithRelations.sections) &&
              sgWithRelations.sections.includes(Number(formData.section))
            );
          })
        : [];
      setFilteredSubjectGroupOptions(filteredSubjectGroups);
    } else {
      setFilteredSubjectGroupOptions([]);
    }
  }, [formData, subjectGroupOptions, classOptions]);

  // Load initial data when modal opens
  useEffect(() => {
    if (isOpen) {
      loadInitialData();
    }
  }, [isOpen]);

  // Prefill form only when editData and dropdowns are ready
  useEffect(() => {
    if (
      isOpen &&
      editData &&
      classOptions.length &&
      sectionOptions.length &&
      subjectGroupOptions.length &&
      allSubjects.length
    ) {
      let classId = "";
      let sectionId = "";
      let subjectGroupId = "";
      let subjectId = "";
      if (editData.class) {
        const found = classOptions.find((c) => c.name === editData.class);
        if (found) classId = String(found.id);
      }
      let filteredSections: DropdownOption[] = [];
      if (classId) {
        const selectedClassObj = classOptions.find((cls) => String(cls.id) === classId);
        const classWithSections = selectedClassObj as any;
        filteredSections =
          classWithSections && Array.isArray(classWithSections.sections)
            ? sectionOptions.filter((sec) => classWithSections.sections.includes(Number(sec.id)))
            : [];
      }
      if (editData.section) {
        const found = sectionOptions.find((s) => s.name === editData.section);
        if (found) sectionId = String(found.id);
      }
      let filteredGroups: DropdownOption[] = [];
      if (classId && sectionId) {
        const selectedClassObj = classOptions.find((cls) => String(cls.id) === classId);
        filteredGroups = selectedClassObj
          ? subjectGroupOptions.filter((sg) => {
              const sgWithRelations = sg as any;
              return (
                sgWithRelations.class_ === selectedClassObj.id &&
                Array.isArray(sgWithRelations.sections) &&
                sgWithRelations.sections.includes(Number(sectionId))
              );
            })
          : [];
      }
      if (editData.subjectGroup) {
        const found = subjectGroupOptions.find((sg) => sg.name === editData.subjectGroup);
        if (found) subjectGroupId = String(found.id);
      }
      if (editData.subject) {
        const subjectNameMatch = editData.subject.match(/^(.*?)(?:\s\(.+?\))?$/);
        const baseSubjectName = subjectNameMatch ? subjectNameMatch[1].trim() : editData.subject;
        if (subjectGroupId && allSubjects.length > 0) {
          const selectedSubjectGroupObj = filteredGroups.find((sg) => String(sg.id) === subjectGroupId);
          if (selectedSubjectGroupObj && Array.isArray((selectedSubjectGroupObj as any).subjects)) {
            const subjectOptionsForGroup = (selectedSubjectGroupObj as any).subjects
              .map((subjId: number) => allSubjects.find((s) => s.id === subjId) || null)
              .filter(Boolean);
            setSubjectOptions(subjectOptionsForGroup);
            const foundSubject = subjectOptionsForGroup.find((s: any) => s.name === baseSubjectName);
            if (foundSubject) subjectId = String(foundSubject.id);
          } else {
            const foundSubject = allSubjects.find((s) => s.name === baseSubjectName);
            if (foundSubject) subjectId = String(foundSubject.id);
          }
        } else {
          const foundSubject = allSubjects.find((s) => s.name === baseSubjectName);
          if (foundSubject) subjectId = String(foundSubject.id);
        }
      }
      setFormData({
        class: classId,
        section: sectionId,
        subjectGroup: subjectGroupId,
        subject: subjectId,
        homeworkDate: toInputDate(editData.homeworkDate || ""),
        submissionDate: toInputDate(editData.submissionDate || ""),
        maxMarks: editData.maxMarks || "",
        description: editData.description || "",
        attachment: null,
        attachment_url: "",
        document_upload: editData.attachment_url || "",
        document_upload_filename: editData.attachment_filename || ""
      });
      setTimeout(() => {
        setFilteredSectionOptions(filteredSections);
        setFilteredSubjectGroupOptions(filteredGroups);
      }, 0);
      setOriginalData({
        ...editData,
        class: classId,
        section: sectionId,
        subjectGroup: subjectGroupId,
        subject: subjectId,
        homeworkDate: toInputDate(editData.homeworkDate || ""),
        submissionDate: toInputDate(editData.submissionDate || "")
      });
    } else if (isOpen && !editData) {
      resetForm();
      setOriginalData(null);
    }
  }, [isOpen, editData, classOptions, sectionOptions, subjectGroupOptions, allSubjects]);

  // Load classes, sections, subject groups, and subjects
  const loadInitialData = async () => {
    setLoading(true);
    try {
      const [classesData, sectionsData, subjectGroupsData, subjectsData] = await Promise.all([
        fetchClasses(),
        fetchSections(),
        fetchSubjectGroups(),
        fetchSubjectsOriginal()
      ]);

      let classesArray: any[] = [];
      if (classesData && typeof classesData === "object" && "result" in classesData) {
        classesArray = Array.isArray(classesData.result) ? classesData.result : [];
      } else if (Array.isArray(classesData)) {
        classesArray = classesData;
      }
      setClassOptions(classesArray || []);

      let sectionsArray: any[] = [];
      if (sectionsData && typeof sectionsData === "object" && "sections" in sectionsData) {
        sectionsArray = (sectionsData as { sections: any[] }).sections || [];
      } else if (sectionsData && typeof sectionsData === "object" && "result" in sectionsData) {
        const result = (sectionsData as { result: unknown }).result;
        sectionsArray = Array.isArray(result) ? result : [];
      } else if (Array.isArray(sectionsData)) {
        sectionsArray = sectionsData as any[];
      }
      setSectionOptions(sectionsArray);

      const subjectGroupsArray = Array.isArray(subjectGroupsData?.result)
        ? subjectGroupsData.result
        : subjectGroupsData;
      setSubjectGroupOptions(subjectGroupsArray || []);

      let subjectsArray: any[] = [];
      if (subjectsData && typeof subjectsData === "object" && "result" in subjectsData) {
        subjectsArray = Array.isArray(subjectsData.result) ? subjectsData.result : [];
      } else if (Array.isArray(subjectsData)) {
        subjectsArray = subjectsData;
      }
      setAllSubjects(subjectsArray || []);
    } catch (error) {
      console.error("Failed to load initial data:", error);
      toast.custom((t) => (
        <Toast type="error" message="Failed to load form data" onClose={() => toast.dismiss(t.id)} />
      ));
    } finally {
      setLoading(false);
    }
  };

  // Filter subjects based on selected subject group using proper relationship
  useEffect(() => {
    if (formData.subjectGroup && allSubjects.length > 0) {
      const selectedSubjectGroupObj = filteredSubjectGroupOptions.find((sg) => String(sg.id) === formData.subjectGroup);
      if (selectedSubjectGroupObj && Array.isArray((selectedSubjectGroupObj as any).subjects)) {
        const subjectOptionsForGroup = (selectedSubjectGroupObj as any).subjects
          .map((subjId: number) => allSubjects.find((s) => s.id === subjId) || null)
          .filter(Boolean);
        setSubjectOptions(subjectOptionsForGroup);
      } else {
        setSubjectOptions(allSubjects);
      }
    } else {
      setSubjectOptions([]);
    }
  }, [formData.subjectGroup, allSubjects, filteredSubjectGroupOptions]);

  if (!isOpen) return null;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === "class") {
      setFormData((prev) => ({ ...prev, section: "", subjectGroup: "", subject: "" }));
    } else if (name === "section") {
      setFormData((prev) => ({ ...prev, subjectGroup: "", subject: "" }));
    } else if (name === "subjectGroup") {
      setFormData((prev) => ({ ...prev, subject: "" }));
    }
  };

  const handleDescriptionChange = (value: string) => {
    setFormData((prev) => ({ ...prev, description: value }));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (file) {
      const allowedTypes = [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "image/jpeg",
        "image/png",
        "image/jpg",
        "image/webp",
        "image/x-webp",
        "text/plain",
        "application/vnd.ms-powerpoint",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      ];
      if (!allowedTypes.includes(file.type)) {
        toast.custom((t) => (
          <Toast type="error" message={`File type '${file.type}' is not allowed`} onClose={() => toast.dismiss(t.id)} />
        ));
        setFormData((prev) => ({ ...prev, attachment: null, document_upload: "", document_upload_filename: "" }));
        return;
      }
      const base64Full = await fileToBase64(file);
      const base64 = normalizePhotoForApi(base64Full) || "";
      setFormData((prev) => ({
        ...prev,
        attachment: file,
        document_upload: base64,
        document_upload_filename: file.name
      }));
    } else {
      setFormData((prev) => ({ ...prev, attachment: null, document_upload: "", document_upload_filename: "" }));
    }
  };

  const removeFile = () => {
    setFormData((prev) => ({
      ...prev,
      attachment: null,
      document_upload: "",
      document_upload_filename: ""
    }));
    const fileInput = document.getElementById("modal-attachment") as HTMLInputElement;
    if (fileInput) fileInput.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !formData.class ||
      !formData.section ||
      !formData.subjectGroup ||
      !formData.subject ||
      !formData.homeworkDate ||
      !formData.submissionDate ||
      !formData.description
    ) {
      toast.custom((t) => (
        <Toast type="error" message="Please fill in all required fields" onClose={() => toast.dismiss(t.id)} />
      ));
      return;
    }
    setSubmitting(true);
    try {
      if (editData && onHomeworkUpdated && originalData) {
        const changedFields: any = {};
        if (formData.class !== originalData.class) changedFields.class_ = parseInt(formData.class);
        if (formData.section !== originalData.section) changedFields.section = parseInt(formData.section);
        if (formData.subjectGroup !== originalData.subjectGroup) {
          changedFields.subject_group = parseInt(formData.subjectGroup);
        }
        if (formData.subject !== originalData.subject) changedFields.subject = parseInt(formData.subject);
        if (formData.homeworkDate !== originalData.homeworkDate) changedFields.homework_date = formData.homeworkDate;
        if (formData.submissionDate !== originalData.submissionDate) {
          changedFields.submission_date = formData.submissionDate;
        }
        if (formData.maxMarks !== originalData.maxMarks) {
          changedFields.max_marks = formData.maxMarks ? parseInt(formData.maxMarks) : undefined;
        }
        if (formData.description !== originalData.description) changedFields.description = formData.description;
        if (formData.document_upload !== originalData.document_upload || formData.document_upload_filename !== originalData.document_upload_filename) {
          changedFields.document_upload = formData.document_upload || null;
          changedFields.document_upload_filename = formData.document_upload_filename || null;
        }
        if (formData.document_upload === originalData.attachment_url) {
          delete changedFields.document_upload;
          delete changedFields.document_upload_filename
        }
        if (Object.keys(changedFields).length === 0) {
          toast.custom((t) => <Toast type="info" message="No changes to update" onClose={() => toast.dismiss(t.id)} />);
          setSubmitting(false);
          return;
        }
        await onHomeworkUpdated(editData.id, changedFields);
        toast.custom((t) => (
          <Toast type="success" message="Homework updated successfully" onClose={() => toast.dismiss(t.id)} />
        ));
      } else {
        const payload = {
          class_: parseInt(formData.class),
          section: parseInt(formData.section),
          subject_group: parseInt(formData.subjectGroup),
          subject: parseInt(formData.subject),
          homework_date: formData.homeworkDate,
          submission_date: formData.submissionDate,
          max_marks: formData.maxMarks ? parseInt(formData.maxMarks) : undefined,
          description: formData.description,
          document_upload: formData.document_upload || null,
          document_upload_filename: formData.document_upload_filename || null
        };
        await createHomework(payload);
        toast.custom((t) => (
          <Toast type="success" message="Homework created successfully" onClose={() => toast.dismiss(t.id)} />
        ));
        if (typeof onHomeworkCreated === "function") {
          onHomeworkCreated();
        }
        resetForm();
        onClose();
      }
    } catch (error) {
      console.error("Failed to save homework:", error);
      toast.custom((t) => (
        <Toast
          type="error"
          message={error && typeof error === "object" && "message" in error ? String(error.message) : "Failed to save homework"}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 backdrop-blur-sm bg-black/20 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-[1200px] h-[90vh] max-h-[98vh] overflow-visible flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800">
            {editData ? "Edit Homework" : "Add Homework"}{" "}
            {loading && <span className="text-sm text-gray-500">(Loading...)</span>}
          </h2>
          <button
            onClick={() => {
              resetForm();
              onClose();
            }}
            className="text-gray-400 hover:text-gray-600 text-2xl font-bold"
            disabled={submitting}
          >
            ×
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 flex-1 overflow-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block font-semibold mb-2 text-gray-700" htmlFor="modal-class">
                Class <span className="text-red-500">*</span>
              </label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white disabled:bg-gray-100"
                name="class"
                id="modal-class"
                value={formData.class}
                onChange={handleInputChange}
                disabled={loading || submitting}
                required
              >
                <option value="">Select</option>
                {classOptions.map((classItem) => (
                  <option key={classItem.id} value={classItem.id}>
                    {classItem.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-2 text-gray-700" htmlFor="modal-section">
                Section <span className="text-red-500">*</span>
              </label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white disabled:bg-gray-100"
                name="section"
                id="modal-section"
                value={formData.section}
                onChange={handleInputChange}
                disabled={loading || submitting || !formData.class}
                required
              >
                <option value="">Select</option>
                {filteredSectionOptions.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-2 text-gray-700" htmlFor="modal-subjectGroup">
                Subject Group <span className="text-red-500">*</span>
              </label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white disabled:bg-gray-100"
                name="subjectGroup"
                id="modal-subjectGroup"
                value={formData.subjectGroup}
                onChange={handleInputChange}
                disabled={loading || submitting || !formData.class || !formData.section}
                required
              >
                <option value="">Select</option>
                {filteredSubjectGroupOptions.map((subjectGroup) => (
                  <option key={subjectGroup.id} value={subjectGroup.id}>
                    {subjectGroup.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block font-semibold mb-2 text-gray-700" htmlFor="modal-subject">
                Subject <span className="text-red-500">*</span>
              </label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white disabled:bg-gray-100"
                name="subject"
                id="modal-subject"
                value={formData.subject}
                onChange={handleInputChange}
                disabled={loading || submitting || !formData.class || !formData.section || !formData.subjectGroup}
                required
              >
                <option value="">Select</option>
                {subjectOptions.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-2 text-gray-700" htmlFor="modal-homeworkDate">
                Homework Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white disabled:bg-gray-100"
                name="homeworkDate"
                id="modal-homeworkDate"
                value={formData.homeworkDate}
                onChange={handleInputChange}
                disabled={loading || submitting}
                required
              />
            </div>
            <div>
              <label className="block font-semibold mb-2 text-gray-700" htmlFor="modal-submissionDate">
                Submission Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white disabled:bg-gray-100"
                name="submissionDate"
                id="modal-submissionDate"
                value={formData.submissionDate}
                onChange={handleInputChange}
                disabled={loading || submitting}
                min={formData.homeworkDate}
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block font-semibold mb-2 text-gray-700" htmlFor="modal-maxMarks">
                Max Marks
              </label>
              <input
                type="number"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white disabled:bg-gray-100"
                name="maxMarks"
                id="modal-maxMarks"
                value={formData.maxMarks}
                onChange={handleInputChange}
                disabled={loading || submitting}
                placeholder="Enter max marks"
                min="0"
                max="1000"
              />
            </div>
            <div>
              <label className="block font-semibold mb-2 text-gray-700" htmlFor="modal-attachment">
                Attach Document
              </label>
              <input
                type="file"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white disabled:bg-gray-100"
                name="attachment"
                id="modal-attachment"
                onChange={handleFileChange}
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.txt,.ppt,.pptx,.xls,.xlsx"
                disabled={loading || submitting}
              />
              {(formData.attachment || (editData && formData.document_upload_filename)) && (
                <div className="flex items-center mt-2">
                  <span className="text-sm text-gray-700 truncate">
                    {formData.attachment ? formData.attachment.name : formData.document_upload_filename}
                  </span>
                  <button
                    type="button"
                    onClick={removeFile}
                    className="text-red-500 hover:text-red-700 ml-2"
                    disabled={loading || submitting}
                  >
                    ×
                  </button>
                </div>
              )}
            </div>
          </div>
          <div className="mb-4">
            <label className="block font-semibold mb-2 text-gray-700" htmlFor="modal-description">
              Description <span className="text-red-500">*</span>
            </label>
            <div className="w-full">
              <PresentationEditor value={formData.description} onChange={handleDescriptionChange} height={220} />
            </div>
          </div>
          <div className="flex justify-end gap-4 pt-4 border-t border-gray-200 mt-6">
            <Button
              variant="outlined"
              bgColor="bg-transparent"
              textColor="text-gray-600"
              className="px-6 py-2 border border-gray-300 hover:bg-gray-50"
              onClick={() => {
                resetForm();
                onClose();
              }}
              type="button"
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              bgColor="bg-[#4E99AD]"
              textColor="text-white"
              className="px-6 py-2 hover:bg-[#4E99AD]/80 disabled:opacity-50"
              type="submit"
              disabled={submitting || loading}
            >
              {submitting ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddHomeworkModal;