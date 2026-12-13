"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Flex from "@/components/ui/Flex";
import { listRoles } from "@/lib/api/system-settings/staff-roles";
import { listDepartments } from "@/lib/api/human-resource/deparments";
import { listDesignations } from "@/lib/api/human-resource/designation";
import { createStaff, readStaff, updateStaff } from "@/lib/api/human-resource/staff-directory";
import { getCurrentBusiness, trytonApiCall, fileToBase64 } from "@/lib/utils";
import { fetchBusinesses } from "@/lib/api/super-admin/business";
import { RiShieldUserLine } from "react-icons/ri";
import Toast from "@/components/ui/Toast";
import { toast } from "react-hot-toast";
import { useTranslation } from "react-i18next";

// Move initialForm above its first use and update type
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
  documents: Array<{ title: string; document: File | null; document_filename: string }>;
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
  documents: [
    { title: "resume", document: null, document_filename: "" },
    { title: "joiningLetter", document: null, document_filename: "" },
    { title: "resignationLetter", document: null, document_filename: "" },
    { title: "otherDocuments", document: null, document_filename: "" }
  ]
};

export default function CreateStaffPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const [form, setForm] = useState(initialForm);
  const [roles, setRoles] = useState<{ id: number; name: string }[]>([]);
  const [departments, setDepartments] = useState<{ id: number; name: string }[]>([]);
  const [designations, setDesignations] = useState<{ id: number; name: string }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [currentBusinessId, setCurrentBusinessId] = useState<number | null>(null);
  const [currentBusinessError, setCurrentBusinessError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ [key: string]: string }>({});

  // Handler for phone number fields (allows digits, +, -, spaces)
  const handlePhoneInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const filteredValue = value.replace(/[^0-9+\-\s]/g, "");
    setForm((prev) => ({ ...prev, [name]: filteredValue }));
    if (name in fieldErrors) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  // Handler for strictly numeric fields (allows only digits)
  const handleNumericInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const filteredValue = value.replace(/[^0-9]/g, "") || null;
    setForm((prev) => ({ ...prev, [name]: filteredValue }));
    if (name in fieldErrors) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  useEffect(() => {
    async function fetchData() {
      const rolesRes = await listRoles();
      const departmentsRes = await listDepartments();
      const designationsRes = await listDesignations();
      const institutionsRes = await fetchBusinesses();
      let rolesList = [];
      let departmentsList = [];
      let designationsList = [];
      let institutionsList = [];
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
      if (Array.isArray(institutionsRes?.result)) {
        institutionsList = institutionsRes.result;
      } else if (Array.isArray(institutionsRes)) {
        institutionsList = institutionsRes;
      }
      setRoles(rolesList);
      setDepartments(departmentsList);
      setDesignations(designationsList);

      const userEmail = localStorage.getItem("userEmail");
      

      if (userEmail) {
        const business = institutionsList.find((b: any) => b.email === userEmail);
        // if (business) {
        //   setCurrentBusinessId(business.id);
        // } else {
        //   setCurrentBusinessError(t('humanResource.staffCreate.errors.schoolNotFound'));
        // }
      } else {
        setCurrentBusinessError(t('humanResource.staffCreate.errors.noSchoolContext'));
      }
    }
    fetchData();
  }, []);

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
          docs[docIdx] = { ...docs[docIdx], document: file, document_filename: file ? file.name : "" };
          return { ...prev, documents: docs };
        });
      } else {
        setForm((prev) => ({ ...prev, [name]: file }));
      }
    } else {
      if (docIdx !== undefined) {
        setForm((prev) => {
          const docs = [...prev.documents];
          docs[docIdx] = { ...docs[docIdx], [name]: value };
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
      { key: "staff_id", label: t('humanResource.staffCreate.form.staffId') || "Staff ID" },
      { key: "role", label: t('humanResource.staffCreate.form.role') || "Role" },
      { key: "first_name", label: t('humanResource.staffCreate.form.firstName') || "First Name" },
      { key: "email", label: t('humanResource.staffCreate.form.email') || "Email" },
      { key: "gender", label: t('humanResource.staffCreate.form.gender') || "Gender" },
      { key: "date_of_birth", label: t('humanResource.staffCreate.form.dob') || "Date of Birth" },
      { key: "pan_number", label: t('humanResource.staffCreate.form.panNumber') || "PAN Number" }
    ];

    requiredFields.forEach(({ key, label }) => {
      if (!form[key as keyof typeof form]) {
        const keyMap: any = {
          staff_id: 'staffIdRequired',
          role: 'roleRequired',
          first_name: 'firstNameRequired',
          email: 'emailRequired',
          gender: 'genderRequired',
          date_of_birth: 'dobRequired',
          pan_number: 'panNumberRequired',
        };
        const msgKey = keyMap[key] || 'fieldRequired';
        errors[key] = t(`humanResource.staffCreate.validation.${msgKey}`, { field: label });
      }
    });

    // Validate IFSC code format
    if (form.ifsc_code && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(form.ifsc_code)) {
      errors.ifsc_code = t('humanResource.staffCreate.validation.ifscInvalid');
    }

    // Validate bank account number
    if (form.bank_account_number && !/^\d+$/.test(form.bank_account_number)) {
      errors.bank_account_number = t('humanResource.staffCreate.validation.bankAccountNumberDigits');
    }

    // Validate numeric fields
    const numericFields = [
      { key: "basic_salary", label: t('humanResource.staffCreate.form.basicSalary') || "Basic Salary", errKey: 'basicSalaryInvalid' },
      { key: "medical_leave", label: t('humanResource.staffCreate.form.medicalLeave') || "Medical Leave", errKey: 'medicalLeaveInvalid' },
      { key: "casual_leave", label: t('humanResource.staffCreate.form.casualLeave') || "Casual Leave", errKey: 'casualLeaveInvalid' },
      { key: "maternity_leave", label: t('humanResource.staffCreate.form.maternityLeave') || "Maternity Leave", errKey: 'maternityLeaveInvalid' },
      { key: "sick_leave", label: t('humanResource.staffCreate.form.sickLeave') || "Sick Leave", errKey: 'sickLeaveInvalid' }
    ];
    numericFields.forEach(({ key, label }) => {
      const value = form[key as keyof typeof form];
      if (value && isNaN(Number(value))) {
        const f = numericFields.find((n) => n.key === key);
        errors[key] = t(`humanResource.staffCreate.validation.${f?.errKey || 'numericInvalid'}`, { field: label });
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

    try {
      let userEmail = localStorage.getItem("userEmail");
     

      if (!userEmail) {
        const userId = localStorage.getItem("userId");
        if (userId && userId !== "null") {
          try {
            const body = {
              jsonrpc: "2.0",
              method: "model.res.user.read",
              id: 3,
              params: [[parseInt(userId, 10)], ["id", "name", "email", "login", "user_type", "role"], {}]
            };
            const userResponse = await trytonApiCall(body);
            const user = userResponse && userResponse.length > 0 ? userResponse[0] : null;

            if (user) {
              userEmail = user.email || user.login || "";
              if (userEmail) {
                localStorage.setItem("userEmail", userEmail);
              }
            }
          } catch (error) {
          }
        }
      }

      if (!userEmail) {
        setError(t('humanResource.staffCreate.errors.userEmailMissing'));
        return;
      }

      // Skip fetching businesses during save; proceed to create staff directly

      let staffPhoto = null;
      let staffPhotoFilename = null;
      if (form.photo instanceof File) {
        const base64 = await fileToBase64(form.photo);
        staffPhoto = { __class__: "bytes", base64 };
        staffPhotoFilename = form.photo.name;
      }

      const documents = await Promise.all(
        form?.documents
          .filter((doc): doc is typeof doc & { document: File } => doc.document instanceof File)
          .map(async (doc) => {
            const base64 = await fileToBase64(doc.document);
            return {
              title: doc.title,
              document: { __class__: "bytes", base64 },
              document_filename: doc.document.name
            };
          })
      );

      const staffPayload = {
        staff_id: form.staff_id,
        role: Number(form.role),
        designation: form.designation ? Number(form.designation) : null,
        department: form.department ? Number(form.department) : null,
        first_name: form.first_name,
        last_name: form.last_name,
        father_name: form.father_name || "",
        mother_name: form.mother_name || "",
        email: form.email,
        gender: form.gender.toLowerCase() || "male",
        date_of_birth: form.date_of_birth || "1990-01-01",
        date_of_joining: form.date_of_joining || "2020-01-01",
        phone: form.phone || "",
        emergency_contact: form.emergency_contact || "",
        marital_status: form.marital_status.toLowerCase() || "single",
        photo: staffPhoto,
        photo_filename: staffPhotoFilename,
        address: form.address || "",
        permanent_address: form.permanent_address || "",
        qualification: form.qualification || "",
        work_experience: form.work_experience || "",
        note: form.note || "",
        pan_number: form.pan_number || "",
        ...(form.epf_no && { epf_no: form.epf_no }),
        basic_salary: form.basic_salary || null,
        contract_type: form.contract_type,
        work_shift: form.work_shift,
        work_location: form.work_location,
        medical_leave: form.medical_leave ? Number(form.medical_leave) : null,
        casual_leave: form.casual_leave ? Number(form.casual_leave) : null,
        maternity_leave: form.maternity_leave ? Number(form.maternity_leave) : null,
        sick_leave: form.sick_leave ? Number(form.sick_leave) : null,
        account_title:
          form.account_title ||
          (form.first_name && form.last_name ? `${form.first_name} ${form.last_name}` : "Account Title"),
        ...(form.bank_account_number && { bank_account_number: form.bank_account_number }),
        ...(form.bank_name && { bank_name: form.bank_name }),
        ...(form.ifsc_code && { ifsc_code: form.ifsc_code }),
        ...(form.bank_branch_name && { bank_branch_name: form.bank_branch_name }),
        facebook_url: form.facebook_url || "",
        twitter_url: form.twitter_url || "",
        linkedin_url: form.linkedin_url || "",
        instagram_url: form.instagram_url || "",
        is_disabled: false,
        ...(documents.length > 0 && { documents: [["create", documents]] })
      };


      const response = await createStaff(staffPayload);
      toast.custom((toastItem) => (
        <Toast
          type="info"
          message={t('humanResource.staffCreate.toast.created')}
          subText={form.first_name + " " + form.last_name}
          onClose={() => toast.dismiss(toastItem.id)}
        />
      ));
      router.push("/school-admin/human-resource/staff-directory?showList=1");
    } catch (err: unknown) {
      console.error("Error creating staff:", err);
      setError(err instanceof Error ? err.message : t('humanResource.staffCreate.toast.createFailed'));
    }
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
              {t('humanResource.staffCreate.title') || "Create Staff"}
            </h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
              {t('humanResource.staffCreate.subtitle') || "Add staff details"}
            </div>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="flex flex-col gap-6 p-6 bg-white rounded-lg shadow-md max-w-6xl mx-auto"
        noValidate
      >
        {currentBusinessError && <div className="text-red-600 mb-2">{currentBusinessError}</div>}

        {/* Personal Information (GRID: 1 / 2 / 4) */}
        <div>
          <h3 className="text-lg font-semibold mb-4 border-b border-gray-200 pb-2">
            {t('humanResource.staffCreate.sections.personal') || "Personal Information"}
          </h3>

          {/* Grid row 1 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.staffId') || "Staff ID"} className="flex-1"><span className="text-red-500">*</span>
              <Input name="staff_id" value={form.staff_id} onChange={handleChange} />
              {fieldErrors.staff_id && <div className="text-red-600 text-xs mt-1">{fieldErrors.staff_id}</div>}
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.role') || "Role"} className="flex-1"><span className="text-red-500">*</span>
              <select name="role" value={form.role} onChange={handleChange} className="w-full border border-gray-300 rounded p-2">
                <option value="">{t('humanResource.common.select') || "Select"}</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
              {fieldErrors.role && <div className="text-red-600 text-xs mt-1">{fieldErrors.role}</div>}
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.designation') || "Designation"} className="flex-1">
              <select name="designation" value={form.designation} onChange={handleChange} className="w-full border border-gray-300 rounded p-2">
                <option value="">{t('humanResource.common.select') || "Select"}</option>
                {designations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.department') || "Department"} className="flex-1">
              <select name="department" value={form.department} onChange={handleChange} className="w-full border border-gray-300 rounded p-2">
                <option value="">{t('humanResource.common.select') || "Select"}</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          {/* Grid row 2 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.firstName') || "First Name"} className="flex-1"><span className="text-red-500">*</span>
              <Input name="first_name" value={form.first_name} onChange={handleChange} />
              {fieldErrors.first_name && <div className="text-red-600 text-xs mt-1">{fieldErrors.first_name}</div>}
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.lastName') || "Last Name"} className="flex-1">
              <Input name="last_name" value={form.last_name} onChange={handleChange} />
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.fatherName') || "Father Name"} className="flex-1">
              <Input name="father_name" value={form.father_name} onChange={handleChange} />
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.motherName') || "Mother Name"} className="flex-1">
              <Input name="mother_name" value={form.mother_name} onChange={handleChange} />
            </FormField>
          </div>

          {/* Grid row 3 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.email') || "Email"} className="flex-1"><span className="text-red-500">*</span>
              <Input name="email" value={form.email} onChange={handleChange} />
              {fieldErrors.email && <div className="text-red-600 text-xs mt-1">{fieldErrors.email}</div>}
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.gender') || "Gender"} className="flex-1"><span className="text-red-500">*</span>
              <select name="gender" value={form.gender} onChange={handleChange} className="w-full border border-gray-300 rounded p-2">
                <option value="">{t('humanResource.common.select') || "Select"}</option>
                <option value="Male">{t('humanResource.staffCreate.form.genderMale') || "Male"}</option>
                <option value="Female">{t('humanResource.staffCreate.form.genderFemale') || "Female"}</option>
                <option value="Other">{t('humanResource.staffCreate.form.genderOther') || "Other"}</option>
              </select>
              {fieldErrors.gender && <div className="text-red-600 text-xs mt-1">{fieldErrors.gender}</div>}
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.dob') || "Date of Birth"} className="flex-1"><span className="text-red-500">*</span>
              <Input type="date" name="date_of_birth" value={form.date_of_birth} onChange={handleChange} />
              {fieldErrors.date_of_birth && <div className="text-red-600 text-xs mt-1">{fieldErrors.date_of_birth}</div>}
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.doj') || "Date of Joining"} className="flex-1">
              <Input type="date" name="date_of_joining" value={form.date_of_joining} onChange={handleChange} />
            </FormField>
          </div>

          {/* Grid row 4 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.phone') || "Phone"} className="flex-1">
              <Input
                type="text"
                name="phone"
                value={form.phone}
                onChange={handlePhoneInput}
                pattern="[0-9+\-\s]*"
                placeholder={t('humanResource.staffCreate.form.phonePlaceholder') || "Phone"}
              />
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.emergencyContact') || "Emergency Contact"} className="flex-1">
              <Input
                type="text"
                name="emergency_contact"
                value={form.emergency_contact}
                onChange={handlePhoneInput}
                pattern="[0-9+\-\s]*"
                placeholder={t('humanResource.staffCreate.form.phonePlaceholder') || "Phone"}
              />
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.maritalStatus') || "Marital Status"} className="flex-1">
              <select name="marital_status" value={form.marital_status} onChange={handleChange} className="w-full border border-gray-300 rounded p-2">
                <option value="">{t('humanResource.common.select') || "Select"}</option>
                <option value="Single">{t('humanResource.staffCreate.form.statusSingle') || "Single"}</option>
                <option value="Married">{t('humanResource.staffCreate.form.statusMarried') || "Married"}</option>
                <option value="Other">{t('humanResource.staffCreate.form.statusOther') || "Other"}</option>
              </select>
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.photo') || "Photo"} className="flex-1">
              <Input type="file" name="photo" onChange={handleChange} />
            </FormField>
          </div>

          {/* Grid row 5 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.address') || "Address"} className="flex-1">
              <Input name="address" value={form.address} onChange={handleChange} />
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.permanentAddress') || "Permanent Address"} className="flex-1">
              <Input name="permanent_address" value={form.permanent_address} onChange={handleChange} />
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.qualification') || "Qualification"} className="flex-1">
              <Input name="qualification" value={form.qualification} onChange={handleChange} />
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.workExperience') || "Work Experience"} className="flex-1">
              <Input name="work_experience" value={form.work_experience} onChange={handleChange} />
            </FormField>
          </div>

          {/* Grid row 6 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.note') || "Note"} className="flex-1">
              <Input name="note" value={form.note} onChange={handleChange} />
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.panNumber') || "PAN Number"} className="flex-1"><span className="text-red-500">*</span>
              <Input name="pan_number" value={form.pan_number} onChange={handleChange} />
              {fieldErrors.pan_number && <div className="text-red-600 text-xs mt-1">{fieldErrors.pan_number}</div>}
            </FormField>

            <div /> {/* blank to preserve 4 columns if needed */}
            <div />
          </div>
        </div>

        {/* Payroll Section */}
        <div>
          <h3 className="text-lg font-semibold mb-4 border-b border-gray-200 pb-2">
            {t('humanResource.staffCreate.sections.payroll') || "Payroll"}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.epf') || "EPF No"} className="flex-1">
              <Input name="epf_no" value={form.epf_no} onChange={handleChange} />
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.basicSalary') || "Basic Salary"} className="flex-1">
              <Input
                type="number"
                name="basic_salary"
                value={form.basic_salary ?? ""}
                onChange={handleNumericInput}
                placeholder={t('humanResource.staffCreate.form.basicSalaryPlaceholder') || ""}
              />
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.contractType') || "Contract Type"} className="flex-1">
              <select name="contract_type" value={form.contract_type} onChange={handleChange} className="w-full border border-gray-300 rounded p-2">
                <option value="">{t('humanResource.common.select') || "Select"}</option>
                <option value="permanent">{t('humanResource.staffCreate.form.contractPermanent') || "Permanent"}</option>
                <option value="part_time">{t('humanResource.staffCreate.form.contractPartTime') || "Part-time"}</option>
                <option value="contract">{t('humanResource.staffCreate.form.contractContract') || "Contract"}</option>
              </select>
            </FormField>

            <div />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.workShift') || "Work Shift"} className="flex-1">
              <Input name="work_shift" value={form.work_shift} onChange={handleChange} />
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.workLocation') || "Work Location"} className="flex-1">
              <Input name="work_location" value={form.work_location} onChange={handleChange} />
            </FormField>

            <div />
            <div />
          </div>
        </div>

        {/* Leaves Section */}
        <div>
          <h3 className="text-lg font-semibold mb-4 border-b border-gray-200 pb-2">
            {t('humanResource.staffCreate.sections.leaves') || "Leaves"}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.medicalLeave') || "Medical Leave"} className="flex-1">
              <Input type="number" name="medical_leave" value={form.medical_leave ?? ""} onChange={handleNumericInput} placeholder={t('humanResource.staffCreate.form.leavesPlaceholder') || ""} />
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.casualLeave') || "Casual Leave"} className="flex-1">
              <Input type="number" name="casual_leave" value={form.casual_leave ?? ""} onChange={handleNumericInput} placeholder={t('humanResource.staffCreate.form.leavesPlaceholder') || ""} />
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.maternityLeave') || "Maternity Leave"} className="flex-1">
              <Input type="number" name="maternity_leave" value={form.maternity_leave ?? ""} onChange={handleNumericInput} placeholder={t('humanResource.staffCreate.form.leavesPlaceholder') || ""} />
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.sickLeave') || "Sick Leave"} className="flex-1">
              <Input type="number" name="sick_leave" value={form.sick_leave ?? ""} onChange={handleNumericInput} placeholder={t('humanResource.staffCreate.form.leavesPlaceholder') || ""} />
            </FormField>
          </div>
        </div>

        {/* Bank Account Details */}
        <div>
          <h3 className="text-lg font-semibold mb-4 border-b border-gray-200 pb-2">
            {t('humanResource.staffCreate.sections.bank') || "Bank Details"}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.accountTitle') || "Account Title"} className="flex-1">
              <Input name="account_title" value={form.account_title} onChange={handleChange} />
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.bankAccountNumber') || "Bank Account Number"} className="flex-1">
              <Input type="text" name="bank_account_number" value={form.bank_account_number} onChange={handleNumericInput} pattern="[0-9]*" placeholder={t('humanResource.staffCreate.form.bankAccountPlaceholder') || ""} />
              {fieldErrors.bank_account_number && <div className="text-red-600 text-xs mt-1">{fieldErrors.bank_account_number}</div>}
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.bankName') || "Bank Name"} className="flex-1">
              <Input name="bank_name" value={form.bank_name} onChange={handleChange} />
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.ifsc') || "IFSC Code"} className="flex-1">
              <Input name="ifsc_code" value={form.ifsc_code} onChange={handleChange} />
              {fieldErrors.ifsc_code && <div className="text-red-600 text-xs mt-1">{fieldErrors.ifsc_code}</div>}
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.bankBranchName') || "Bank Branch"} className="flex-1">
              <Input name="bank_branch_name" value={form.bank_branch_name} onChange={handleChange} />
            </FormField>
            <div />
            <div />
            <div />
          </div>
        </div>

        {/* Social URLs */}
        <div>
          <h3 className="text-lg font-semibold mb-4 border-b border-gray-200 pb-2">
            {t('humanResource.staffCreate.sections.social') || "Social"}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-4">
            <FormField label={t('humanResource.staffCreate.form.facebook') || "Facebook"} className="flex-1">
              <Input name="facebook_url" value={form.facebook_url} onChange={handleChange} />
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.twitter') || "Twitter"} className="flex-1">
              <Input name="twitter_url" value={form.twitter_url} onChange={handleChange} />
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.linkedin') || "LinkedIn"} className="flex-1">
              <Input name="linkedin_url" value={form.linkedin_url} onChange={handleChange} />
            </FormField>

            <FormField label={t('humanResource.staffCreate.form.instagram') || "Instagram"} className="flex-1">
              <Input name="instagram_url" value={form.instagram_url} onChange={handleChange} />
            </FormField>
          </div>
        </div>

        {/* Documents */}
        <div>
          <h3 className="text-lg font-semibold mb-4 border-b border-gray-200 pb-2">{t('humanResource.staffCreate.sections.documents') || "Documents"}</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {form.documents.map((doc, idx) => (
              <div key={doc.title} className="flex items-center gap-4">
                <div className="w-40 font-medium">
                  {idx + 1}. {t(`humanResource.staffCreate.documents.${doc.title}`)}
                </div>
                <Input type="file" name="document" onChange={(e) => handleChange(e as any, idx)} className="flex-1" />
                {doc.document_filename && <span className="ml-2 text-xs text-gray-500">{doc.document_filename}</span>}
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <Flex justify="end" gap={4}>
          <Button
            type="button"
            text={t('humanResource.common.back') || "Back"}
            className="w-40 h-12 text-lg bg-gray-500 text-gray-800 hover:bg-gray-400"
            onClick={() => router.push("/school-admin/human-resource/staff-directory?showList=1")}
          />
          <Button type="submit" text={t('humanResource.common.save') || "Save"} className="w-40 h-12 text-lg" />
        </Flex>
      </form>
    </section>
  );
}
