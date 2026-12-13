"use client";
import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import StudentForm from "@/components/forms/StudentForm";
import { readStudent, updateStudent } from "@/lib/api/student-info/student-details";
import Toast from "@/components/ui/Toast";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";


function formatDateField(dateObj: any): string {
  if (!dateObj) return "";
  if (typeof dateObj === "string") return dateObj;
  if (typeof dateObj === "object" && dateObj.__class__ === "date") {
    const y = dateObj.year;
    const m = String(dateObj.month).padStart(2, "0");
    const d = String(dateObj.day).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return "";
}

function mapStudentApiToForm(s: any): any {
  const siblingsRaw = s["siblings."] || s.siblings || [];
  const documentsRaw = s["documents."] || s.documents || [];
  const parentsRaw = s["parents."] || s.parents || [];

  // pick first parent if exists
  const parent = Array.isArray(parentsRaw) && parentsRaw.length > 0 ? parentsRaw[0] : {};

  return {
    admissionNo: s.admission_no || "",
    rollNumber: s.roll_number || "",
    selectedClass: s.class_ || null,
    selectedSection: s.section || null,
    firstName: s.first_name || "",
    lastName: s.last_name || "",
    gender: s.gender || "",
    dateOfBirth: formatDateField(s.date_of_birth),
    selectedCategory: s.category || null,
    religion: s.religion || "",
    caste: s.caste || "",
    mobileNumber: s.mobile_number || "",
    email: s.email || "",
    admission_date: formatDateField(s.admission_date),
    studentPhotoFilename: s.student_photo_filename || "",
    studentPhoto: s.student_photo_url || null,
    bloodGroup: s.blood_group || "",
    selectedHouse: s.house || null,
    height: s.height?.toString() || null,
    weight: s.weight?.toString() || null,
    measurementDate: formatDateField(s.measurement_date),
    routeList: s.route || "",
    pickupPoint: s.pickup_point || "",
    feesMonth: s.fees_month || "",
    hostel: s.hostel || "",
    room: s.room || "",
    medical_history: s.medical_history || "",

    // Parents (from parentsRaw array)
    fatherName: parent.father_name || "",
    fatherPhone: parent.father_phone || "",
    fatherOccupation: parent.father_occupation || "",
    fatherPhotoFilename: parent.father_photo_filename || "",
    fatherPhoto: parent.father_photo_url || null,

    motherName: parent.mother_name || "",
    motherPhone: parent.mother_phone || "",
    motherOccupation: parent.mother_occupation || "",
    motherPhotoFilename: parent.mother_photo_filename || "",
    motherPhoto: parent.mother_photo_url || null,

    guardianIs: parent.guardian_is || "",
    guardianName: parent.guardian_name || "",
    guardianRelation: parent.guardian_relation || "",
    guardianEmail: parent.guardian_email || "",
    guardianPhone: parent.guardian_phone || "",
    guardianOccupation: parent.guardian_occupation || "",
    guardianAddress: parent.guardian_address || "",
    guardianPhotoFilename: parent.guardian_photo_filename || "",
    guardianPhoto: parent.guardian_photo_url || null,

    currentAddress: s.current_address || "",
    permanentAddress: s.permanent_address || "",
    guardianAddressIsCurrent: !!s.guardian_address_is_current,
    permanentAddressIsCurrent: !!s.permanent_address_is_current,
    bankAccountNumber: s.bank_account_number || "",
    bankName: s.bank_name || "",
    ifscCode: s.ifsc_code || "",
    nationalIdNumber: s.national_id_number || "",
    localIdNumber: s.local_id_number || "",
    rte: !!s.rte,
    previousSchoolDetails: s.previous_school_details || "",
    note: s.note || "",
    status: s.status || "",
    selectedFees: Array.isArray(s["fees_detail."]) 
      ? s["fees_detail."].map((item: any) => item.fee_master).filter((id: any) => id !== undefined)
      : Array.isArray(s.fees_detail) 
        ? s.fees_detail.map((item: any) => item.fee_master || item).filter((id: any) => id !== undefined)
        : [],
    selectedDiscounts: Array.isArray(s["fees_discount_detail."]) 
      ? s["fees_discount_detail."].map((item: any) => item.fees_discount).filter((id: any) => id !== undefined)
      : Array.isArray(s.fees_discount_detail) 
        ? s.fees_discount_detail.map((item: any) => item.fees_discount || item).filter((id: any) => id !== undefined)
        : [],
    
    // Track the actual IDs for remove operations
    feesDetailIds: Array.isArray(s["fees_detail."]) 
      ? s["fees_detail."].map((item: any) => ({ fee_master: item.fee_master, id: item.id })).filter((item: any) => item.fee_master !== undefined && item.id !== undefined)
      : Array.isArray(s.fees_detail) 
        ? s.fees_detail.map((item: any) => ({ fee_master: item.fee_master || item, id: item.id })).filter((item: any) => item.fee_master !== undefined && item.id !== undefined)
        : [],
    feesDiscountDetailIds: Array.isArray(s["fees_discount_detail."]) 
      ? s["fees_discount_detail."].map((item: any) => ({ fees_discount: item.fees_discount, id: item.id })).filter((item: any) => item.fees_discount !== undefined && item.id !== undefined)
      : Array.isArray(s.fees_discount_detail) 
        ? s.fees_discount_detail.map((item: any) => ({ fees_discount: item.fees_discount || item, id: item.id })).filter((item: any) => item.fees_discount !== undefined && item.id !== undefined)
        : [],

    siblings: Array.isArray(siblingsRaw)
      ? siblingsRaw.map((sib) => ({
          ...sib,
          dob: formatDateField(sib.dob),
          admission_date: formatDateField(sib.admission_date),
        }))
      : siblingsRaw
      ? [
          {
            ...siblingsRaw,
            dob: formatDateField(siblingsRaw.dob),
            admission_date: formatDateField(siblingsRaw.admission_date),
          },
        ]
      : [],

    documents: Array.isArray(documentsRaw)
      ? documentsRaw.map((doc) => ({
          ...doc,
          issue_date: formatDateField(doc.issue_date),
          expiry_date: formatDateField(doc.expiry_date),
        }))
      : documentsRaw
      ? [
          {
            ...documentsRaw,
            issue_date: formatDateField(documentsRaw.issue_date),
            expiry_date: formatDateField(documentsRaw.expiry_date),
          },
        ]
      : [],
  };
}


const EditStudentPage = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useParams();
  const [initialValues, setInitialValues] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const studentId = Array.isArray(params.id) ? params.id[0] : params.id;
    if (studentId) {
      readStudent(Number(studentId)).then((res) => {
        let s = null;
        if (res && Array.isArray(res)) {
          s = res[0];
        } else if (res && res.result && Array.isArray(res.result)) {
          s = res.result[0];
        } else if (res && res.result) {
          s = res.result;
        }
        if (s) {
          const mapped = mapStudentApiToForm(s);
          setInitialValues(mapped);
          setNotFound(false);
        } else {
          setNotFound(true);
          setInitialValues({});
        }
      });
    } else {
      setNotFound(true);
      setInitialValues({});
    }
  }, [params.id]);

  const handleUpdate = async (data: any) => {
    setLoading(true);
    try {
      const res = await updateStudent(
        Number(Array.isArray(params.id) ? params.id[0] : params.id),
        data
      );
      if (!res || (typeof res === "object" && Object.keys(res).length === 0)) {
        toast.custom((tItem) => (
          <Toast
            type="success"
            message={t("studentInformation.studentDetails.Student updated!")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
        router.push("/school-admin/student-information/student-details");
      } else if (res && res.result) {
        toast.custom((tItem) => (
          <Toast
            type="success"
            message={t("studentInformation.studentDetails.Student updated!")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
        router.push("/school-admin/student-information/student-details");
      } else {
        throw new Error(res?.error?.message || "Update failed");
      }
    } catch (err: any) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.studentDetails.Failed to update student")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  if (initialValues === null && !notFound) {
    return <div className="p-8">{t("studentInformation.studentDetails.Loading...")}</div>;
  }

  return (
    <div className="max-w-screen-2xl mx-auto p-6">
      {notFound && (
        <div className="mb-4 text-red-600 font-semibold">
          {t("studentInformation.studentDetails.Student not found. You can still edit and save as new.")}
        </div>
      )}
      <StudentForm
        mode="edit"
        initialValues={initialValues || {}}
        onSubmit={handleUpdate}
        loading={loading}
      />
    </div>
  );
};

export default EditStudentPage;