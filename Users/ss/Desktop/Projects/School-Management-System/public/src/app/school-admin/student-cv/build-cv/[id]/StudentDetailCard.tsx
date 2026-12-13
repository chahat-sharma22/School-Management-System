/* eslint-disable @typescript-eslint/explicit-function-return-type */
"use client";
import React, { useEffect, useState } from "react";
import Image from "next/image";
import { Person } from "@mui/icons-material";
import { readStudent } from "@/lib/api/student-info/student-details";
import { trytonApiCall } from "@/lib/utils";

interface DateOfBirth {
  day: number;
  month: number;
  year: number;
}

interface StudentDetails {
  first_name: string;
  last_name: string;
  email: string;
  class_: { name: string };
  section: { name: string };
  gender: string;
  date_of_birth: string | DateOfBirth;
  category?: string | { name: string };
  ["category."]?: { name: string };
  religion: string;
  caste: string;
  mobile_number: string;
  blood_group: string;
  height: string;
  weight: string;
  admission_no: string;
  roll_number: string;

  father_name: string;
  father_phone: string;
  father_occupation: string;
  mother_name: string;
  mother_phone: string;
  mother_occupation: string;
  guardian_name: string;
  guardian_relation: string;
  guardian_email: string;
  guardian_phone: string;
  guardian_occupation: string;
  guardian_address: string;

  // Address fields
  current_address: string;
  permanent_address: string;

  national_id_number: string;
  local_id_number: string;

  student_photo_url?: string;
}

interface CVSettings {
  last_name: boolean;
  gender: boolean;
  date_of_birth: boolean;
  category: boolean;
  religion: boolean;
  caste: boolean;
  mobile_number: boolean;
  email: boolean;
  student_photo: boolean;
  blood_group: boolean;
  height: boolean;
  weight: boolean;
  father_name: boolean;
  father_phone: boolean;
  father_occupation: boolean;
  father_photo: boolean;
  mother_name: boolean;
  mother_phone: boolean;
  mother_occupation: boolean;
  mother_photo: boolean;
  guardian_is: boolean;
  guardian_name: boolean;
  guardian_relation: boolean;
  guardian_email: boolean;
  guardian_photo: boolean;
  guardian_phone: boolean;
  guardian_occupation: boolean;
  guardian_address: boolean;
  guardian_address_is_current: boolean;
  permanent_address_is_current: boolean;
  national_id_number: boolean;
  local_id_number: boolean;
  personal_details: boolean;
  parent_guardian_detail: boolean;
}

interface Props {
  studentId: number;
}

const StudentDetailCard: React.FC<Props> = ({ studentId }) => {
  const [student, setStudent] = useState<StudentDetails | null>(null);
  const [cvSettings, setCvSettings] = useState<CVSettings | null>(null);
  const [loading, setLoading] = useState(true);

  // Safely get tenantId
  const getTenantId = (): number => {
    if (typeof window === "undefined") return 0;
    return parseInt(localStorage.getItem("tenantIDs") ?? "0");
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const tenantId = getTenantId();

        // Fetch student data
        const studentRes = await readStudent(studentId);
        setStudent(studentRes[0]);

        // Fetch CV settings
        if (tenantId) {
          const readPayload = {
            jsonrpc: "2.0",
            method: "model.school.cv.settings.search_read",
            params: [
              [["tenant", "=", tenantId]],
              0,
              1,
              null,
              [
                "last_name",
                "gender",
                "date_of_birth",
                "category",
                "religion",
                "caste",
                "mobile_number",
                "email",
                "student_photo",
                "blood_group",
                "height",
                "weight",
                "father_name",
                "father_phone",
                "father_occupation",
                "father_photo",
                "mother_name",
                "mother_phone",
                "mother_occupation",
                "mother_photo",
                "guardian_is",
                "guardian_name",
                "guardian_relation",
                "guardian_email",
                "guardian_photo",
                "guardian_phone",
                "guardian_occupation",
                "guardian_address",
                "guardian_address_is_current",
                "permanent_address_is_current",
                "national_id_number",
                "local_id_number",
                "personal_details",
                "parent_guardian_detail"
              ],
              {}
            ]
          };

          const settingsResponse = await trytonApiCall(readPayload);
          if (settingsResponse && settingsResponse.length > 0) {
            setCvSettings(settingsResponse[0]);
          }
        }
      } catch (err) {
        console.error("Failed to fetch data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [studentId]);

  // Helper function to format date of birth
  const formatDateOfBirth = (dob: string | DateOfBirth): string => {
    if (typeof dob === "string") {
      try {
        const date = new Date(dob);
        return date.toLocaleDateString();
      } catch {
        return dob;
      }
    } else {
      return `${dob.day}/${dob.month}/${dob.year}`;
    }
  };

  // Helper function to check if field should be shown
  const shouldShowField = (fieldKey: keyof CVSettings): boolean => {
    if (!cvSettings) return true; // Show all fields if no settings loaded
    return cvSettings[fieldKey] !== false; // Show field unless explicitly false
  };

  if (loading) {
    return <div className="text-center py-8 text-gray-500">Loading student details...</div>;
  }

  if (!student) {
    return <div className="text-center py-8 text-gray-500">Student not found</div>;
  }

  const categoryName = student["category."];

  return (
    <div className="flex flex-col items-center w-full p-4 h-auto">
      {/* Profile Image / Icon - Controlled by student_photo setting */}
      {shouldShowField("student_photo") && (
        <div className="w-24 h-24 rounded-full overflow-hidden bg-blue-300 flex items-center justify-center text-6xl">
          {student.student_photo_url ? (
            <Image
              src={student.student_photo_url}
              alt={`${student.first_name} ${student.last_name}`}
              width={144}
              height={144}
              className="object-cover w-full h-full"
            />
          ) : (
            <Person fontSize="inherit" className="text-white" />
          )}
        </div>
      )}

      {/* Name - Always show first name, last name controlled by setting */}
      <h2 className="mt-4 text-2xl font-semibold text-center">
        {student.first_name} {shouldShowField("last_name") && student.last_name}
      </h2>

      {/* Student Details */}
      <div className="w-full max-w-md mt-4 space-y-4 divide-y divide-gray-200 text-sm">
        {/* Always show basic identification */}
        <DetailRow label="Admission No" value={student.admission_no} />
        <DetailRow label="Roll Number" value={student.roll_number} />
        <DetailRow label="Class" value={student.class_?.name} />
        <DetailRow label="Section" value={student.section?.name} />

        {/* Personal Details - Controlled by settings */}
        {shouldShowField("gender") && <DetailRow label="Gender" value={student.gender} />}
        {shouldShowField("date_of_birth") && (
          <DetailRow label="Date Of Birth" value={formatDateOfBirth(student.date_of_birth)} />
        )}
        {shouldShowField("category") && <DetailRow label="Category" value={categoryName?.name} />}
        {shouldShowField("religion") && <DetailRow label="Religion" value={student.religion} />}
        {shouldShowField("caste") && <DetailRow label="Caste" value={student.caste} />}
        {shouldShowField("mobile_number") && <DetailRow label="Mobile Number" value={student.mobile_number} />}
        {shouldShowField("email") && <DetailRow label="Email" value={student.email} />}
        {shouldShowField("blood_group") && <DetailRow label="Blood Group" value={student.blood_group} />}
        {shouldShowField("height") && <DetailRow label="Height" value={student.height} />}
        {shouldShowField("weight") && <DetailRow label="Weight" value={student.weight} />}

        {/* Parents Information */}
        {shouldShowField("father_name") && <DetailRow label="Father Name" value={student.father_name} />}
        {shouldShowField("father_phone") && <DetailRow label="Father Phone" value={student.father_phone} />}
        {shouldShowField("father_occupation") && (
          <DetailRow label="Father Occupation" value={student.father_occupation} />
        )}
        {shouldShowField("mother_name") && <DetailRow label="Mother Name" value={student.mother_name} />}
        {shouldShowField("mother_phone") && <DetailRow label="Mother Phone" value={student.mother_phone} />}
        {shouldShowField("mother_occupation") && (
          <DetailRow label="Mother Occupation" value={student.mother_occupation} />
        )}

        {/* Guardian Information */}
        {shouldShowField("guardian_name") && <DetailRow label="Guardian Name" value={student.guardian_name} />}
        {shouldShowField("guardian_relation") && (
          <DetailRow label="Guardian Relation" value={student.guardian_relation} />
        )}
        {shouldShowField("guardian_email") && <DetailRow label="Guardian Email" value={student.guardian_email} />}
        {shouldShowField("guardian_phone") && <DetailRow label="Guardian Phone" value={student.guardian_phone} />}
        {shouldShowField("guardian_occupation") && (
          <DetailRow label="Guardian Occupation" value={student.guardian_occupation} />
        )}
        {shouldShowField("guardian_address") && <DetailRow label="Guardian Address" value={student.guardian_address} />}

        {/* Address Information */}
        {shouldShowField("guardian_address_is_current") && (
          <DetailRow label="Current Address" value={student.current_address} />
        )}
        {shouldShowField("permanent_address_is_current") && (
          <DetailRow label="Permanent Address" value={student.permanent_address} />
        )}

        {/* ID Numbers */}
        {shouldShowField("national_id_number") && <DetailRow label="National ID" value={student.national_id_number} />}
        {shouldShowField("local_id_number") && <DetailRow label="Local ID" value={student.local_id_number} />}
      </div>
    </div>
  );
};

const DetailRow: React.FC<{ label: string; value?: string | number }> = ({ label, value }) => {
  if (!value) return null;
  return (
    <div className="flex justify-between py-2">
      <strong>{label}:</strong> <span>{value}</span>
    </div>
  );
};

export default StudentDetailCard;
