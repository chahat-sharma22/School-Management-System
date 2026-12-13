/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Stack from "@/components/ui/Stack";
import { Modal } from "@/components/ui/Modal";
import { trytonApiCall } from "@/lib/utils";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { useTranslation } from "react-i18next";

export default function AdmitCardViewPage(): React.ReactNode {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useParams();
  const [cardData, setCardData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) {
      toast.custom((toastId) => <Toast type="error" message={t("examination.designAdmitTemplate.toast.invalidId")} onClose={() => toast.dismiss(toastId.id)} />);
      router.push("/school-admin/examination/design-admit-template");
      return;
    }
    loadAdmitCardFromId();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadAdmitCardFromId = async (): Promise<void> => {
    setLoading(true);
    try {
      const result = await trytonApiCall({
        method: "model.school.admit.card.template.search_read",
        params: [
          [["id", "=", id]],
          0,
          1,
          null,
          [
            "id",
            "name",
            "heading",
            "title",
            "exam_name",
            "school_name",
            "exam_center",
            "footer_text",
            "show_name",
            "show_father_name",
            "show_mother_name",
            "show_date_of_birth",
            "show_admission_no",
            "show_roll_number",
            "show_address",
            "show_gender",
            "show_photo",
            "show_class",
            "show_section",
            "left_logo",
            "right_logo",
            "sign",
            "background_image"
          ],
          {}
        ]
      });
      const card = Array.isArray(result) && result.length > 0 ? result[0] : null;
      if (card) {
        setCardData(card);
      } else {
        toast.custom((toastId) => <Toast type="error" message={t("examination.designAdmitTemplate.toast.notFound")} onClose={() => toast.dismiss(toastId.id)} />);
        router.push("/school-admin/examination/design-admit-template");
      }
    } catch (err: any) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.designAdmitTemplate.toast.loadFailed")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center min-h-screen">{t("examination.designAdmitTemplate.list.loading")}</div>;
  }

  if (!cardData) {
    return null;
  }

  // Demo data for fields where show_* is true
  const demoData = {
    name: "EDWARD THOMAS",
    father_name: "OLIVIER THOMAS",
    mother_name: "CAROLINE THOMAS",
    date_of_birth: "8/10/2002",
    admission_no: "185168375",
    roll_number: "161066",
    address: "123 Demo Street, City, State",
    gender: "MALE",
    class: "1",
    section: "A",
    school_name: "MOUNT CARMEL SCHOOL",
    exam_center: "TEST DMIT CARD2"
  };

  return (
    <Stack gap={4} className="min-h-screen items-center justify-center bg-gray-100">
      <Modal isOpen={true} onClose={() => router.push("/school-admin/examination/design-admit-template")} size="full">
        <div
          className="relative w-full h-[297mm] bg-white border border-gray-300 p-8"
          style={{ minWidth: "210mm", aspectRatio: "210 / 297" }}
        >
          {/* Background Image */}
          {cardData.background_image && (
            <img
              src={cardData.background_image}
              alt="Background"
              className="absolute top-0 left-0 w-full h-full object-cover opacity-50"
            />
          )}

          {/* Left Logo */}
          {cardData.left_logo && (
            <img src={cardData.left_logo} alt="Left Logo" className="absolute top-8 left-8 w-12 h-12 object-contain" />
          )}

          {/* Right Logo */}
          {cardData.right_logo && (
            <img
              src={cardData.right_logo}
              alt="Right Logo"
              className="absolute top-8 right-8 w-12 h-12 object-contain"
            />
          )}

          {/* Heading */}
          <div className="text-center mt-4 relative z-10">
            <h1 className="text-2xl font-bold uppercase">{cardData.heading || "Demo Heading"}</h1>
            <h2 className="text-xl font-bold mt-1">{cardData.title || "Demo Title"}</h2>
            <p className="text-lg mt-2">{cardData.exam_name || "May-June 2025 Examinations"}</p>
          </div>

          {/* Student Details */}
          <div className="mt-6 flex justify-between items-start relative z-10 px-4">
            <div className="w-[60%] space-y-1 text-sm">
              {cardData.show_roll_number && (
                <span className="flex items-center gap-2">
                  <p className="w-[160px]">ROLL NUMBER </p>
                  <strong>{cardData.roll_number || demoData.roll_number}</strong>
                </span>
              )}
              {cardData.show_name && (
                <span className="flex items-center gap-2">
                  <p className="w-[160px]">CANDIDATE'S NAME </p>
                  <strong>{cardData.name || demoData.name}</strong>
                </span>
              )}
              {cardData.show_date_of_birth && (
                <span className="flex items-center gap-2">
                  <p className="w-[160px]">DATE OF BIRTH </p>
                  <strong>{cardData.date_of_birth || demoData.date_of_birth}</strong>
                </span>
              )}
              {cardData.show_father_name && (
                <span className="flex items-center gap-2">
                  <p className="w-[160px]">FATHER'S NAME </p>
                  <strong>{cardData.father_name || demoData.father_name}</strong>
                </span>
              )}
              {cardData.school_name && (
                <span className="flex items-center gap-2">
                  <p className="w-[160px]">SCHOOL NAME </p>
                  <strong>{cardData.school_name || demoData.school_name}</strong>
                </span>
              )}
              {cardData.exam_center && (
                <span className="flex items-center gap-2">
                  <p className="w-[160px]">EXAM CENTER </p>
                  <strong>{cardData.exam_center || demoData.exam_center}</strong>
                </span>
              )}
              {cardData.show_address && (
                <span className="flex items-center gap-2">
                  <p className="w-[160px]">ADDRESS </p>
                  <strong>{cardData.address || demoData.address}</strong>
                </span>
              )}
            </div>
            <div className="w-[40%] space-y-1 text-sm">
              {cardData.show_admission_no && (
                <span className="flex items-center gap-2">
                  <p className="w-[160px]">ADMISSION NO </p>
                  <strong>{cardData.admission_no || demoData.admission_no}</strong>
                </span>
              )}
              {cardData.show_class && (
                <span className="flex items-center gap-2">
                  <p className="w-[160px]">CLASS </p>
                  <strong>{cardData.class || demoData.class}</strong>
                </span>
              )}
              {cardData.show_gender && (
                <span className="flex items-center gap-2">
                  <p className="w-[160px]">GENDER </p>
                  <strong>{cardData.gender || demoData.gender}</strong>
                </span>
              )}
              {cardData.show_mother_name && (
                <span className="flex items-center gap-2">
                  <p className="w-[160px]">MOTHER'S NAME </p>
                  <strong>{cardData.mother_name || demoData.mother_name}</strong>
                </span>
              )}
              {cardData.show_section && (
                <span className="flex items-center gap-2">
                  <p className="w-[160px]">SECTION </p>
                  <strong>{cardData.section || demoData.section}</strong>
                </span>
              )}
            </div>
            {cardData.show_photo && (
              <div className="ml-8">
                {/* eslint-disable-next-line max-len */}
                <div className="w-20 h-20 bg-gray-200 flex items-center justify-center text-center text-xs border border-gray-300 rounded">
                  NO IMAGE AVAILABLE
                </div>
              </div>
            )}
          </div>

          {/* Exam Table */}
          <div className="mt-12 relative z-10 px-4">
            <table className="w-full border border-gray-400 text-sm">
              <thead>
                <tr className="border-b border-gray-400">
                  <th className="p-1 text-left border-r border-gray-400">THEORY EXAM DATE & TIME</th>
                  <th className="p-1 text-left border-r border-gray-400">PAPER CODE</th>
                  <th className="p-1 text-left border-r border-gray-400">SUBJECT</th>
                  <th className="p-1 text-left">OBTAINED BY STUDENT</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-gray-400">
                  <td className="p-1 border-r border-gray-400">03-Jun-2025 2 P.M. - 5 P.M.</td>
                  <td className="p-1 border-r border-gray-400">7713</td>
                  <td className="p-1 border-r border-gray-400">Mathematics</td>
                  <td className="p-1">TH</td>
                </tr>
                <tr className="border-b border-gray-400">
                  <td className="p-1 border-r border-gray-400">03-Jun-2025 2 P.M. - 5 P.M.</td>
                  <td className="p-1 border-r border-gray-400">7714</td>
                  <td className="p-1 border-r border-gray-400">Science</td>
                  <td className="p-1">TH</td>
                </tr>
                <tr className="border-b border-gray-400">
                  <td className="p-1 border-r border-gray-400">03-Jun-2025 2 P.M. - 5 P.M.</td>
                  <td className="p-1 border-r border-gray-400">7715</td>
                  <td className="p-1 border-r border-gray-400">English</td>
                  <td className="p-1">TH</td>
                </tr>
                <tr>
                  <td className="p-1 border-r border-gray-400">03-Jun-2025 2 P.M. - 5 P.M.</td>
                  <td className="p-1 border-r border-gray-400">7716</td>
                  <td className="p-1 border-r border-gray-400">Social Science</td>
                  <td className="p-1">TH</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Sign */}
          {cardData.sign && (
            <img src={cardData.sign} alt="Sign" className="absolute bottom-12 right-8 w-24 h-12 object-contain" />
          )}

          {/* Footer Text */}
          {cardData.footer_text && (
            <div className="text-center text-sm mt-10 relative z-10">{cardData.footer_text}</div>
          )}
        </div>
        <div className="mt-4 flex justify-end">
          <Button
            text={t("examination.designAdmitTemplate.form.buttons.back")}
            onClick={() => router.push("/school-admin/examination/design-admit-template")}
            className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-black rounded"
          />
        </div>
      </Modal>
    </Stack>
  );
}
