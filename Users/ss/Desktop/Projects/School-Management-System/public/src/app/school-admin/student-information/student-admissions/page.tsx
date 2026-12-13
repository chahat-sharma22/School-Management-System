"use client";

import React from "react";
import { useRouter } from "next/navigation";
import StudentForm from "@/components/forms/StudentForm";
import { createStudent } from "@/lib/api/student-info/student-details";
import Toast from "@/components/ui/Toast";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

const StudentAdmissionPage = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  const handleCreate = async (data: any) => {
    setLoading(true);
    try {
      const res = await createStudent(data);
      if (
        (typeof res === 'number' && res > 0) ||
        (Array.isArray(res) && res.length > 0 && typeof res[0] === 'number') ||
        (res && typeof res === 'object' && 'result' in res)
      ) {
        toast.custom((tItem) => (
          <Toast
            type="success"
            message={t("studentInformation.studentAdmission.Student created!")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
        router.push("/school-admin/student-information/student-details");
      } else {
        throw new Error(res?.error?.message || "Create failed");
      }
    } catch (err: any) {
      // toast.custom((tItem) => (
      //   <Toast
      //     type="error"
      //     message={t("studentInformation.studentAdmission.Failed to create student")}
      //     subText={err?.message || ""}
      //     onClose={() => toast.dismiss(tItem.id)}
      //   />
      // ));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-screen-2xl mx-auto p-6">
      <StudentForm
        mode="add"
        onSubmit={handleCreate}
        loading={loading}
      />
    </div>
  );
};

export default StudentAdmissionPage;
