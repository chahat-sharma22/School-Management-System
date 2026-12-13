"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Flex from "@/components/ui/Flex";
import { listRoles } from "@/lib/api/system-settings/staff-roles";
import { listDepartments } from "@/lib/api/human-resource/deparments";
import { listDesignations } from "@/lib/api/human-resource/designation";
import { readStaff, updateStaff } from "@/lib/api/human-resource/staff-directory";
import { fileToBase64 } from "@/lib/utils";
import { RiShieldUserLine } from "react-icons/ri";
import { FiEye, FiX } from "react-icons/fi";
import { Modal } from "@/components/ui/Modal";
import Toast from '@/components/ui/Toast';
import ConfirmModal from "@/components/ui/ConfirmModal";
import { toast } from 'react-hot-toast';
import { useTranslation } from "react-i18next";

type StaffDocument = {
  title: string;
  document: File | { __class__: string; base64: string } | null;
  document_filename: string;
  id?: number;
};

const defaultDocuments: StaffDocument[] =  [
  { title: "Resume", document: null, document_filename: "" },
  { title: "Joining Letter", document: null, document_filename: "" },
  { title: "Resignation Letter", document: null, document_filename: "" },
  { title: "Other Documents", document: null, document_filename: "" },
];

const initialForm: {
  staff_id: string;
  role: string;
  designation: string;
  department: string;
  first_name: string;
  last_name: string;
  father_name: string;
  mother_name: string;
  email: string;
  gender: string;
  date_of_birth: string;
  date_of_joining: string;
  phone: string;
  emergency_contact: string;
  marital_status: string;
  photo: File | null;
  address: string;
  permanent_address: string;
  qualification: string;
  work_experience: string;
  note: string;
  pan_number: string;
  epf_no: string;
  basic_salary: string | null;
  work_location: string;
  work_shift: string;
  contract_type: string;
  medical_leave: string | null;
  casual_leave: string | null;
  maternity_leave: string | null;
  sick_leave: string | null;
  account_title: string;
  bank_account_number: string;
  bank_name: string;
  ifsc_code: string;
  bank_branch_name: string;
  facebook_url: string;
  twitter_url: string;
  linkedin_url: string;
  instagram_url: string;
  documents: StaffDocument[];
} = {
  staff_id: "",
  role: "",
  designation: "",
  department: "",
  first_name: "",
  last_name: "",
  father_name: "",
  mother_name: "",
  email: "",
  gender: "",
  date_of_birth: "",
  date_of_joining: "",
  phone: "",
  emergency_contact: "",
  marital_status: "",
  photo: null,
  address: "",
  permanent_address: "",
  qualification: "",
  work_experience: "",
  note: "",
  pan_number: "",
  epf_no: "",
  basic_salary: null,
  work_location: "",
  work_shift: "",
  contract_type: "",
  medical_leave: null,
  casual_leave: null,
  maternity_leave: null,
  sick_leave: null,
  account_title: "",
  bank_account_number: "",
  bank_name: "",
  ifsc_code: "",
  bank_branch_name: "",
  facebook_url: "",
  twitter_url: "",
  linkedin_url: "",
  instagram_url: "",
  documents: defaultDocuments,
};

// Utility functions for parsing special fields
function parseTrytonDate(dateObj: any) {
  if (dateObj && dateObj.__class__ === "date") {
    const m = String(dateObj.month).padStart(2, "0");
    const d = String(dateObj.day).padStart(2, "0");
    return `${dateObj.year}-${m}-${d}`;
  }
  return "";
}
function parseTrytonDecimal(decimalObj: any) {
  if (decimalObj && decimalObj.__class__ === "Decimal") {
    return decimalObj.decimal;
  }
  return decimalObj || null;
}
function getPhotoUrl(photoObj: any) {
  if (photoObj && photoObj.__class__ === "bytes" && photoObj.base64) {
    return `data:image/*;base64,${photoObj.base64}`;
  }
  return null;
}

// Utility type guard for File
function isFile(val: any): val is File {
  return typeof File !== 'undefined' && val instanceof File;
}
// Utility type guard for API bytes object
function isApiBytes(val: any): val is { __class__: string; base64: string } {
  return val && typeof val === 'object' && val.__class__ === 'bytes' && typeof val.base64 === 'string';
}

// Enhanced getImagePreviewSrc utility
function getImagePreviewSrc(base64: string | undefined | null): string | null {
  if (!base64) {
    console.warn("getImagePreviewSrc: No base64 data provided");
    return null;
  }
  try {
    if (base64.startsWith('data:image/')) return base64;
    if (base64.startsWith('data:application/pdf')) return base64;
    if (base64.startsWith('dataimage/')) {
      console.log("getImagePreviewSrc: Fixing malformed dataimage/ prefix");
      return base64.replace(/^dataimage\//, 'data:image/').replace('base64', ';base64,');
    }
    console.log("getImagePreviewSrc: Attempting raw base64 as image");
    return `data:image/jpeg;base64,${base64}`;
  } catch (e) {
    console.error("getImagePreviewSrc: Error processing base64", e);
    return null;
  }
}

export default function EditStaffPage() {
  const router = useRouter();
  const params = useParams();
  const { t } = useTranslation();
  const staffId = Number(params.id);
  const [form, setForm] = useState(initialForm);
  const [initialFormState, setInitialFormState] = useState(initialForm);
  const [roles, setRoles] = useState<{ id: number; name: string }[]>([]);
  const [departments, setDepartments] = useState<{ id: number; name: string }[]>([]);
  const [designations, setDesignations] = useState<{ id: number; name: string }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ [key: string]: string }>({});
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [deletedDocumentIds, setDeletedDocumentIds] = useState<number[]>([]);
  const [pendingForm, setPendingForm] = useState<any>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Handler for phone number fields (allows digits, +, -, spaces)
  const handlePhoneInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const filteredValue = value.replace(/[^0-9+\-\s]/g, "");
    setForm((prev) => ({ ...prev, [name]: filteredValue }));
    if (name in fieldErrors) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  // Handler for strictly numeric fields (allows only digits or null)
  const handleNumericInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const filteredValue = value.replace(/[^0-9]/g, "") || null;
    setForm((prev) => ({ ...prev, [name]: filteredValue }));
    if (name in fieldErrors) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  // Handler for Back/Cancel button
  const handleCancel = () => {
    const hasChanges = JSON.stringify(form) !== JSON.stringify(initialFormState) || deletedDocumentIds.length > 0;
    if (hasChanges) {
      setForm(initialFormState);
      setDeletedDocumentIds([]);
      setPhotoPreview(initialFormState.photo ? getPhotoUrl(initialFormState.photo) : null);
      toast.custom((toastItem) => (
        <Toast
          type="info"
          message={t('humanResource.common.reset')}
          onClose={() => toast.dismiss(toastItem.id)}
        />
      ));
    } else {
      router.push("/school-admin/human-resource/staff-directory?showList=1");
    }
  };

  useEffect(() => {
    async function fetchData() {
      try {
        const rolesRes = await listRoles();
        const departmentsRes = await listDepartments();
        const designationsRes = await listDesignations();
        let rolesList = [];
        let departmentsList = [];
        let designationsList = [];
        if (Array.isArray(rolesRes)) {
          rolesList = rolesRes;
        } else if (rolesRes && rolesRes.result && Array.isArray(rolesRes.result)) {
          rolesList = rolesRes.result;
        }
        if (Array.isArray(departmentsRes)) {
          departmentsList = departmentsRes;
        } else if (departmentsRes && departmentsRes.result && Array.isArray(departmentsRes.result)) {
          departmentsList = departmentsRes.result;
        }
        if (Array.isArray(designationsRes)) {
          designationsList = designationsRes;
        } else if (designationsRes && designationsRes.result && Array.isArray(designationsRes.result)) {
          designationsList = designationsRes.result;
        }
        setRoles(rolesList);
        setDepartments(departmentsList);
        setDesignations(designationsList);
      } catch (e) {
        console.error("Error fetching roles, departments, or designations:", e);
        setError(t('humanResource.common.loadFailed'));
      }
    }
    fetchData();
  }, []);

  useEffect(() => {
    async function fetchStaffForEdit() {
      if (staffId) {
        try {
          const res = await readStaff(staffId);
          let staffData = null;
          if (Array.isArray(res)) staffData = res[0];
          else if (res && res.result && Array.isArray(res.result)) staffData = res.result[0];
          else if (res && res.length) staffData = res[0];
          if (staffData) {
            // Initialize documents with default slots
            const documents = [...defaultDocuments];
            // Map backend documents to corresponding slots
            if (Array.isArray(staffData["documents."])) {
              staffData["documents."].forEach((doc: any) => {
                const title = doc.title || ["Resume", "Joining Letter", "Resignation Letter", "Other Documents"][documents.findIndex(d => !d.id)] || "Other Documents";
                const docIndex = documents.findIndex(d => d.title === title && !d.id);
                if (docIndex !== -1) {
                  documents[docIndex] = {
                    title,
                    document: doc.document || null,
                    document_filename: doc.document_filename || `Document_${doc.id}`,
                    id: doc.id,
                  };
                }
              });
            }
            const newForm = {
              staff_id: staffData.staff_id || "",
              role: staffData.role || "",
              designation: staffData.designation || "",
              department: staffData.department || "",
              first_name: staffData.first_name || "",
              last_name: staffData.last_name || "",
              father_name: staffData.father_name || "",
              mother_name: staffData.mother_name || "",
              email: staffData.email || "",
              gender: staffData.gender ? staffData.gender.charAt(0).toUpperCase() + staffData.gender.slice(1).toLowerCase() : "",
              date_of_birth: parseTrytonDate(staffData.date_of_birth),
              date_of_joining: parseTrytonDate(staffData.date_of_joining),
              phone: staffData.phone || "",
              emergency_contact: staffData.emergency_contact || "",
              marital_status: staffData.marital_status ? staffData.marital_status.charAt(0).toUpperCase() + staffData.marital_status.slice(1).toLowerCase() : "",
              photo: null,
              address: staffData.address || "",
              permanent_address: staffData.permanent_address || "",
              qualification: staffData.qualification || "",
              work_experience: staffData.work_experience || "",
              note: staffData.note || "",
              pan_number: staffData.pan_number || "",
              epf_no: staffData.epf_no || "",
              basic_salary: parseTrytonDecimal(staffData.basic_salary),
              work_location: staffData.work_location || "",
              work_shift: staffData.work_shift || "",
              contract_type: staffData.contract_type || "",
              medical_leave: parseTrytonDecimal(staffData.medical_leave),
              casual_leave: parseTrytonDecimal(staffData.casual_leave),
              maternity_leave: parseTrytonDecimal(staffData.maternity_leave),
              sick_leave: parseTrytonDecimal(staffData.sick_leave),
              account_title: staffData.account_title || "",
              bank_account_number: staffData.bank_account_number || "",
              bank_name: staffData.bank_name || "",
              ifsc_code: staffData.ifsc_code || "",
              bank_branch_name: staffData.bank_branch_name || "",
              facebook_url: staffData.facebook_url || "",
              twitter_url: staffData.twitter_url || "",
              linkedin_url: staffData.linkedin_url || "",
              instagram_url: staffData.instagram_url || "",
              documents,
            };
            setForm(newForm);
            setInitialFormState(newForm);
            if (staffData.photo && staffData.photo.__class__ === "bytes" && staffData.photo.base64) {
              const photoUrl = getPhotoUrl(staffData.photo);
              console.log("Setting photo preview:", photoUrl);
              setPhotoPreview(photoUrl);
            } else {
              setPhotoPreview(null);
            }
            setDeletedDocumentIds([]);
          } else {
            setError("No staff data returned from API");
          }
        } catch (e) {
          console.error("Error fetching staff data:", e);
          setError("Failed to fetch staff data for editing");
        }
      }
    }
    fetchStaffForEdit();
  }, [staffId]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
    docIdx?: number
  ) => {
    const { name, value, type } = e.target;
    if (type === "file" && e.target instanceof HTMLInputElement) {
      const file = e.target.files && e.target.files[0];
      if (docIdx !== undefined) {
        setForm((prev) => {
          const docs = [...prev.documents];
          if (docIdx < docs.length) {
            docs[docIdx] = { ...docs[docIdx], document: file || null, document_filename: file ? file.name : "" };
          }
          return { ...prev, documents: docs };
        });
      } else {
        setForm((prev) => ({ ...prev, [name]: file }));
        if (name === "photo" && file) {
          const reader = new FileReader();
          reader.onload = () => {
            console.log("Setting photo preview from file:", reader.result);
            setPhotoPreview(reader.result as string);
          };
          reader.readAsDataURL(file);
        }
      }
    } else {
      if (docIdx !== undefined) {
        setForm((prev) => {
          const docs = [...prev.documents];
          if (docIdx < docs.length) {
            docs[docIdx] = { ...docs[docIdx], [name]: value };
          }
          return { ...prev, documents: docs };
        });
      } else {
        setForm((prev) => ({ ...prev, [name]: value }));
      }
    }
    if (name in fieldErrors) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = () => {
    const errors: { [key: string]: string } = {};
    const requiredFields = [
      { key: "staff_id", label: "Staff ID" },
      { key: "role", label: "Role" },
      { key: "first_name", label: "First Name" },
      { key: "email", label: "Email" },
      { key: "gender", label: "Gender" },
      { key: "date_of_birth", label: "Date of Birth" },
      { key: "pan_number", label: "PAN Number" },
    ];

    requiredFields.forEach(({ key, label }) => {
      if (!form[key as keyof typeof form]) {
        errors[key] = `${label} is required`;
      }
    });

    if (form.ifsc_code && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(form.ifsc_code)) {
      errors.ifsc_code = "IFSC code must be 11 characters (e.g., SBIN0001234)";
    }

    if (form.bank_account_number && !/^\d+$/.test(form.bank_account_number)) {
      errors.bank_account_number = "Bank account number must contain only digits";
    }

    const numericFields = [
      { key: "basic_salary", label: "Basic Salary" },
      { key: "medical_leave", label: "Medical Leave" },
      { key: "casual_leave", label: "Casual Leave" },
      { key: "maternity_leave", label: "Maternity Leave" },
      { key: "sick_leave", label: "Sick Leave" },
    ];
    numericFields.forEach(({ key, label }) => {
      const value = form[key as keyof typeof form];
      if (value && isNaN(Number(value))) {
        errors[key] = `${label} must be a valid number`;
      }
    });

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validateForm()) {
      return;
    }

    setPendingForm(form);
    setConfirmOpen(true);
  };

  const handleConfirmUpdate = async () => {
    setConfirmOpen(false);
    try {
      let staffPhoto = null;
      let staffPhotoFilename = null;
      if (isFile(pendingForm.photo)) {
        const base64 = await fileToBase64(pendingForm.photo);
        staffPhoto = { __class__: 'bytes', base64 };
        staffPhotoFilename = pendingForm.photo.name;
      }

      const documents = await Promise.all(
        pendingForm.documents.map(async (doc: any) => {
          let document = doc.document;
          if (isFile(doc.document)) {
            const base64 = await fileToBase64(doc.document);
            document = { __class__: 'bytes', base64 };
          }
          return {
            id: doc.id,
            title: doc.title,
            document: document || null,
            document_filename: doc.document_filename || null,
          };
        })
      );

      const staffPayload = {
        staff_id: pendingForm.staff_id,
        role: Number(pendingForm.role),
        designation: pendingForm.designation ? Number(pendingForm.designation) : null,
        department: pendingForm.department ? Number(pendingForm.department) : null,
        first_name: pendingForm.first_name,
        last_name: pendingForm.last_name,
        email: pendingForm.email,
        gender: pendingForm.gender.toLowerCase() || "male",
        date_of_birth: pendingForm.date_of_birth || "1990-01-01",
        date_of_joining: pendingForm.date_of_joining || "2020-01-01",
        phone: pendingForm.phone || "",
        emergency_contact: pendingForm.emergency_contact || "",
        marital_status: pendingForm.marital_status.toLowerCase() || "single",
        photo: staffPhoto,
        photo_filename: staffPhotoFilename,
        address: pendingForm.address || "",
        permanent_address: pendingForm.permanent_address || "",
        qualification: pendingForm.qualification || "",
        work_experience: pendingForm.work_experience || "",
        note: pendingForm.note || "",
        pan_number: pendingForm.pan_number || "",
        ...(pendingForm.epf_no && { epf_no: pendingForm.epf_no }),
        basic_salary: pendingForm.basic_salary ? Number(pendingForm.basic_salary) : null,
        contract_type: pendingForm.contract_type || "permanent",
        work_shift: pendingForm.work_shift || "Morning",
        work_location: pendingForm.work_location || "Campus A",
        medical_leave: pendingForm.medical_leave ? Number(pendingForm.medical_leave) : null,
        casual_leave: pendingForm.casual_leave ? Number(pendingForm.casual_leave) : null,
        maternity_leave: pendingForm.maternity_leave ? Number(pendingForm.maternity_leave) : null,
        sick_leave: pendingForm.sick_leave ? Number(pendingForm.sick_leave) : null,
        account_title: pendingForm.account_title || pendingForm.first_name || "Account Title",
        ...(pendingForm.bank_account_number && { bank_account_number: pendingForm.bank_account_number }),
        ...(pendingForm.bank_name && { bank_name: pendingForm.bank_name }),
        ...(pendingForm.ifsc_code && { ifsc_code: pendingForm.ifsc_code }),
        ...(pendingForm.bank_branch_name && { bank_branch_name: pendingForm.bank_branch_name }),
        facebook_url: pendingForm.facebook_url || "",
        twitter_url: pendingForm.twitter_url || "",
        linkedin_url: pendingForm.linkedin_url || "",
        instagram_url: pendingForm.instagram_url || "",
        is_disabled: false,
        documents,
        deletedDocumentIds,
      };

      console.log("Staff payload being sent:", JSON.stringify(staffPayload, null, 2));
      const response = await updateStaff(staffId, staffPayload);
      toast.custom((t) => (
        <Toast
          type="info"
          message="Staff updated!"
          subText={pendingForm.first_name + ' ' + pendingForm.last_name}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      router.push("/school-admin/human-resource/staff-directory?showList=1");
    } catch (err: unknown) {
      console.error("Error updating staff:", JSON.stringify(err, null, 2));
      setError(err instanceof Error ? err.message : "Failed to update staff");
    }
    setPendingForm(null);
  };

  const handleRemovePhoto = () => {
    setForm((prev) => ({ ...prev, photo: null }));
    setPhotoPreview(null);
  };

  const handlePreviewPhoto = () => {
    console.log("Previewing photo:", { photo: form.photo, photoPreview });
    if (isFile(form.photo)) {
      const reader = new FileReader();
      reader.onload = () => {
        console.log("Photo preview from file:", reader.result);
        setPreviewSrc(reader.result as string);
        setPreviewOpen(true);
      };
      reader.onerror = () => console.error("Error reading photo file");
      reader.readAsDataURL(form.photo);
    } else if (photoPreview) {
      console.log("Photo preview from API:", photoPreview);
      setPreviewSrc(getImagePreviewSrc(photoPreview));
      setPreviewOpen(true);
    } else {
      console.warn("No photo available for preview");
    }
  };

  const handlePreviewDocument = (doc: StaffDocument) => {
    console.log("Previewing document:", doc);
    if (isFile(doc.document)) {
      const reader = new FileReader();
      reader.onload = () => {
        console.log("Document preview from file:", reader.result);
        setPreviewSrc(reader.result as string);
        setPreviewOpen(true);
      };
      reader.onerror = () => console.error("Error reading document file");
      reader.readAsDataURL(doc.document);
    } else if (isApiBytes(doc.document)) {
      const src = getImagePreviewSrc(doc.document.base64);
      console.log("Document preview from API:", src);
      setPreviewSrc(src);
      setPreviewOpen(true);
    } else {
      console.warn("No document available for preview");
    }
  };

  const handleRemoveDocument = (idx: number) => {
    setForm((prev) => {
      const docs = [...prev.documents];
      if (idx < docs.length) {
        const removedDoc = docs[idx];
        if (removedDoc.id) {
          setDeletedDocumentIds((prevIds) => [...prevIds, removedDoc.id as number]);
        }
        docs[idx] = { ...docs[idx], document: null, document_filename: "", id: undefined };
      }
      return { ...prev, documents: docs };
    });
  };

  return (
    <section className="gap-4 mx-auto rounded-lg bg-white shadow max-w-screen-2xl w-full">
      <div className="flex items-center p-4 justify-between">
        <div className="flex items-center">
          <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
            <RiShieldUserLine size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {t('humanResource.staffEdit.title')}
            </h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
              {t('humanResource.staffEdit.subtitle')}
            </div>
          </div>
        </div>
      </div>
      <form onSubmit={handleSave} className="flex flex-col gap-6 p-6 bg-white rounded-lg shadow-md max-w-6xl mx-auto" noValidate>

        {/* Personal Information */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-4 border-b border-gray-200 pb-2">{t('humanResource.staffCreate.sections.personal')}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.staffId')} className="flex-1 min-w-[250px]"><span className="text-red-500">*</span>
              <Input name="staff_id" value={form.staff_id} onChange={handleChange} required />
              {fieldErrors.staff_id && <div className="text-red-600 text-xs mt-1">{fieldErrors.staff_id}</div>}
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.role')} className="flex-1 min-w-[250px]"><span className="text-red-500">*</span>
              <select name="role" value={form.role} onChange={handleChange} required className="w-full border border-gray-300 rounded p-2">
                <option value="">{t('humanResource.common.select')}</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
              {fieldErrors.role && <div className="text-red-600 text-xs mt-1">{fieldErrors.role}</div>}
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.designation')} className="flex-1 min-w-[250px]">
              <select name="designation" value={form.designation} onChange={handleChange} className="w-full border border-gray-300 rounded p-2">
                <option value="">{t('humanResource.common.select')}</option>
                {designations.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.department')} className="flex-1 min-w-[250px]">
              <select name="department" value={form.department} onChange={handleChange} className="w-full border border-gray-300 rounded p-2">
                <option value="">{t('humanResource.common.select')}</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </FormField>
          </div>
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.firstName')} className="flex-1 min-w-[250px]"><span className="text-red-500">*</span>
              <Input name="first_name" value={form.first_name} onChange={handleChange} required />
              {fieldErrors.first_name && <div className="text-red-600 text-xs mt-1">{fieldErrors.first_name}</div>}
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.lastName')} className="flex-1 min-w-[250px]">
              <Input name="last_name" value={form.last_name} onChange={handleChange} />
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.fatherName')} className="flex-1 min-w-[250px]">
              <Input name="father_name" value={form.father_name} onChange={handleChange} />
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.motherName')} className="flex-1 min-w-[250px]">
              <Input name="mother_name" value={form.mother_name} onChange={handleChange} />
            </FormField>
</div>
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.email')} className="flex-1 min-w-[250px]"><span className="text-red-500">*</span>
              <Input name="email" value={form.email} onChange={handleChange} required />
              {fieldErrors.email && <div className="text-red-600 text-xs mt-1">{fieldErrors.email}</div>}
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.gender')} className="flex-1 min-w-[250px]"><span className="text-red-500">*</span>
              <select name="gender" value={form.gender} onChange={handleChange} required className="w-full border border-gray-300 rounded p-2">
                <option value="">{t('humanResource.common.select')}</option>
                <option value="Male">{t('humanResource.staffCreate.form.genderMale')}</option>
                <option value="Female">{t('humanResource.staffCreate.form.genderFemale')}</option>
                <option value="Other">{t('humanResource.staffCreate.form.genderOther')}</option>
              </select>
              {fieldErrors.gender && <div className="text-red-600 text-xs mt-1">{fieldErrors.gender}</div>}
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.dob')} className="flex-1 min-w-[250px]"><span className="text-red-500">*</span>
              <Input type="date" name="date_of_birth" value={form.date_of_birth} onChange={handleChange} required />
              {fieldErrors.date_of_birth && <div className="text-red-600 text-xs mt-1">{fieldErrors.date_of_birth}</div>}
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.doj')} className="flex-1 min-w-[250px]">
              <Input type="date" name="date_of_joining" value={form.date_of_joining} onChange={handleChange} />
            </FormField>
          </div>
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.phone')} className="flex-1 min-w-[250px]">
              <Input
                type="text"
                name="phone"
                value={form.phone}
                onChange={handlePhoneInput}
                pattern="[0-9+\-\s]*"
                placeholder={t('humanResource.staffCreate.form.phonePlaceholder')}
              />
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.emergencyContact')} className="flex-1 min-w-[250px]">
              <Input
                type="text"
                name="emergency_contact"
                value={form.emergency_contact}
                onChange={handlePhoneInput}
                pattern="[0-9+\-\s]*"
                placeholder={t('humanResource.staffCreate.form.phonePlaceholder')}
              />
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.maritalStatus')} className="flex-1 min-w-[250px]">
              <select name="marital_status" value={form.marital_status} onChange={handleChange} className="w-full border border-gray-300 rounded p-2">
                <option value="">{t('humanResource.common.select')}</option>
                <option value="Single">{t('humanResource.staffCreate.form.statusSingle')}</option>
                <option value="Married">{t('humanResource.staffCreate.form.statusMarried')}</option>
                <option value="Other">{t('humanResource.staffCreate.form.statusOther')}</option>
              </select>
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.photo')} className="flex-1 min-w-[250px]">
              {photoPreview || isFile(form.photo) ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500">{isFile(form.photo) ? form.photo.name : "Existing Photo"}</span>
                  <button type="button" title="Preview" onClick={handlePreviewPhoto} className="p-1"><FiEye size={20} /></button>
                  <button type="button" title="Remove" onClick={handleRemovePhoto} className="p-1 text-red-500"><FiX size={20} /></button>
                </div>
              ) : (
                <Input type="file" name="photo" onChange={handleChange} accept="image/*" />
              )}
            </FormField>
          </div>
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.address')} className="flex-1 min-w-[250px]">
              <Input name="address" value={form.address} onChange={handleChange} />
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.permanentAddress')} className="flex-1 min-w-[250px]">
              <Input name="permanent_address" value={form.permanent_address} onChange={handleChange} />
            </FormField>
          </div>
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.qualification') || "Qualification"} className="flex-1 min-w-[250px]">
              <Input name="qualification" value={form.qualification} onChange={handleChange} />
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.workExperience') || "Work Experience"} className="flex-1 min-w-[250px]">
              <Input name="work_experience" value={form.work_experience} onChange={handleChange} />
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.note') || "Note"} className="flex-1 min-w-[250px]">
              <Input name="note" value={form.note} onChange={handleChange} />
            </FormField>
          </div>
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.panNumber')} className="flex-1 min-w-[250px]"><span className="text-red-500">*</span>
              <Input name="pan_number" value={form.pan_number} onChange={handleChange} />
              {fieldErrors.pan_number && <div className="text-red-600 text-xs mt-1">{fieldErrors.pan_number}</div>}
            </FormField>
          </div>
        </div>

        {/* Payroll Section */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-4 border-b border-gray-200 pb-2">{t('humanResource.staffCreate.sections.payroll')}</h3>
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.epf')} className="flex-1 min-w-[250px]">
              <Input name="epf_no" value={form.epf_no} onChange={handleChange} />
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.basicSalary')} className="flex-1 min-w-[250px]">
              <Input
                type="number"
                name="basic_salary"
                value={form.basic_salary ?? ""}
                onChange={handleNumericInput}
                placeholder={t('humanResource.staffCreate.form.basicSalaryPlaceholder')}
              />
              {fieldErrors.basic_salary && <div className="text-red-600 text-xs mt-1">{fieldErrors.basic_salary}</div>}
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.contractType')} className="flex-1 min-w-[250px]">
              <select name="contract_type" value={form.contract_type} onChange={handleChange} className="w-full border border-gray-300 rounded p-2">
                <option value="">{t('humanResource.common.select')}</option>
                <option value="permanent">{t('humanResource.staffCreate.form.contractPermanent')}</option>
                <option value="part_time">{t('humanResource.staffCreate.form.contractPartTime')}</option>
                <option value="contract">{t('humanResource.staffCreate.form.contractContract')}</option>
              </select>
            </FormField>
          </div>
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.workShift')} className="flex-1 min-w-[250px]">
              <Input name="work_shift" value={form.work_shift} onChange={handleChange} />
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.workLocation')} className="flex-1 min-w-[250px]">
              <Input name="work_location" value={form.work_location} onChange={handleChange} />
            </FormField>
          </div>
        </div>

        {/* Leaves Section */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-4 border-b border-gray-200 pb-2">{t('humanResource.staffCreate.sections.leaves')}</h3>
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.medicalLeave')} className="flex-1 min-w-[250px]">
              <Input
                type="number"
                name="medical_leave"
                value={form.medical_leave ?? ""}
                onChange={handleNumericInput}
                placeholder={t('humanResource.staffCreate.form.leavesPlaceholder')}
              />
              {fieldErrors.medical_leave && <div className="text-red-600 text-xs mt-1">{fieldErrors.medical_leave}</div>}
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.casualLeave')} className="flex-1 min-w-[250px]">
              <Input
                type="number"
                name="casual_leave"
                value={form.casual_leave ?? ""}
                onChange={handleNumericInput}
                placeholder={t('humanResource.staffCreate.form.leavesPlaceholder')}
              />
              {fieldErrors.casual_leave && <div className="text-red-600 text-xs mt-1">{fieldErrors.casual_leave}</div>}
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.maternityLeave')} className="flex-1 min-w-[250px]">
              <Input
                type="number"
                name="maternity_leave"
                value={form.maternity_leave ?? ""}
                onChange={handleNumericInput}
                placeholder={t('humanResource.staffCreate.form.leavesPlaceholder')}
              />
              {fieldErrors.maternity_leave && <div className="text-red-600 text-xs mt-1">{fieldErrors.maternity_leave}</div>}
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.sickLeave')} className="flex-1 min-w-[250px]">
              <Input
                type="number"
                name="sick_leave"
                value={form.sick_leave ?? ""}
                onChange={handleNumericInput}
                placeholder={t('humanResource.staffCreate.form.leavesPlaceholder')}
              />
              {fieldErrors.sick_leave && <div className="text-red-600 text-xs mt-1">{fieldErrors.sick_leave}</div>}
            </FormField>
          </div>
        </div>

        {/* Bank Account Details Section */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-4 border-b border-gray-200 pb-2">{t('humanResource.staffCreate.sections.bank')}</h3>
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.accountTitle')} className="flex-1 min-w-[250px]">
              <Input name="account_title" value={form.account_title} onChange={handleChange} />
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.bankAccountNumber')} className="flex-1 min-w-[250px]">
              <Input
                type="text"
                name="bank_account_number"
                value={form.bank_account_number}
                onChange={handleNumericInput}
                pattern="[0-9]*"
                placeholder={t('humanResource.staffCreate.form.bankAccountPlaceholder')}
              />
              {fieldErrors.bank_account_number && (
                <div className="text-red-600 text-xs mt-1">{fieldErrors.bank_account_number}</div>
              )}
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.bankName')} className="flex-1 min-w-[250px]">
              <Input name="bank_name" value={form.bank_name} onChange={handleChange} />
            </FormField>
          </div>
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.ifsc')} className="flex-1 min-w-[250px]">
              <Input name="ifsc_code" value={form.ifsc_code} onChange={handleChange} />
              {fieldErrors.ifsc_code && (
                <div className="text-red-600 text-xs mt-1">{fieldErrors.ifsc_code}</div>
              )}
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.bankBranchName')} className="flex-1 min-w-[250px]">
              <Input name="bank_branch_name" value={form.bank_branch_name} onChange={handleChange} />
            </FormField>
          </div>
        </div>

        {/* Social URLs Section */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-4 border-b border-gray-200 pb-2">{t('humanResource.staffCreate.sections.social')}</h3>
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.facebook')} className="flex-1 min-w-[250px]">
              <Input name="facebook_url" value={form.facebook_url} onChange={handleChange} />
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.twitter')} className="flex-1 min-w-[250px]">
              <Input name="twitter_url" value={form.twitter_url} onChange={handleChange} />
            </FormField>
          </div>
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.linkedin')} className="flex-1 min-w-[250px]">
              <Input name="linkedin_url" value={form.linkedin_url} onChange={handleChange} />
            </FormField>
            <FormField label={t('humanResource.staffCreate.form.instagram')} className="flex-1 min-w-[250px]">
              <Input name="instagram_url" value={form.instagram_url} onChange={handleChange} />
            </FormField>
          </div>
        </div>

        {/* Upload Documents Section */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-4 border-b border-gray-200 pb-2">{t('humanResource.staffEdit.sections.documents')}</h3>
          {form.documents.every(doc => doc.document === null) && (
            <div className="text-gray-500 mb-2">{t('humanResource.staffEdit.documents.empty')}</div>
          )}
          <div className="grid grid-cols-2 gap-6">
            {form.documents.map((doc, idx) => (
              <Flex key={doc.title} gap={4} className="items-center mb-2">
                <div className="w-40 font-medium">{idx + 1}. {doc.title}</div>
                {(isFile(doc.document) || isApiBytes(doc.document)) ? (
                  <>
                    <span className="text-xs text-gray-500">{doc.document_filename}</span>
                    <button type="button" title={t('humanResource.staffEdit.documents.preview')} onClick={() => handlePreviewDocument(doc)} className="p-1"><FiEye size={20} /></button>
                    <button type="button" title={t('humanResource.staffEdit.documents.remove')} onClick={() => handleRemoveDocument(idx)} className="p-1 text-red-500"><FiX size={20} /></button>
                  </>
                ) : (
                  <Input
                    type="file"
                    name="document"
                    onChange={(e) => handleChange(e, idx)}
                    className="flex-1 min-w-[250px]"
                    accept="image/*,application/pdf"
                  />
                )}
              </Flex>
            ))}
          </div>
        </div>

        <Flex justify="end" gap={4}>
          <Button
            type="button"
            text={JSON.stringify(form) === JSON.stringify(initialFormState) && deletedDocumentIds.length === 0 ? t('humanResource.common.back') : t('humanResource.common.cancel')}
            className="w-40 h-12 text-lg bg-gray-600 text-gray-800 hover:bg-gray-400"
            onClick={handleCancel}
          />
          <Button
            type="submit"
            text={t('humanResource.common.save')}
            className="w-40 h-12 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={JSON.stringify(form) === JSON.stringify(initialFormState) && deletedDocumentIds.length === 0}
          />
        </Flex>
      </form>

      <Modal isOpen={previewOpen} onClose={() => setPreviewOpen(false)} title={t('humanResource.staffEdit.documents.previewTitle')} size="xl">
        <div className="flex justify-center items-center w-full h-full min-h-[80vh] p-4">
          {previewSrc ? (
            previewSrc.startsWith('data:application/pdf') ? (
              <iframe
                src={previewSrc}
                title={t('humanResource.staffEdit.documents.previewTitle')}
                className="w-full h-full min-h-[80vh]"
              >
                <p>{t('humanResource.staffEdit.documents.pdfNotSupported')} <a href={previewSrc} target="_blank" rel="noopener noreferrer" className="text-[#4E99AD] hover:underline">{t('humanResource.staffEdit.documents.downloadPdf')}</a></p>
              </iframe>
            ) : (
              <img
                src={previewSrc}
                alt={t('humanResource.staffEdit.documents.previewTitle')}
                className="max-w-full max-h-[80vh] object-contain"
                onError={() => console.error("Error loading image preview:", previewSrc)}
              />
            )
          ) : (
            <p className="text-red-600">{t('humanResource.staffEdit.documents.previewError')}</p>
          )}
        </div>
      </Modal>

      <ConfirmModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmUpdate}
        title={t('humanResource.common.confirmUpdateTitle')}
        message={t('humanResource.staffEdit.confirmUpdateMessage')}
        confirmLabel={t('humanResource.common.yesUpdate')}
        cancelLabel={t('humanResource.common.cancel')}
        type="save"
      />
    </section>
  );
}