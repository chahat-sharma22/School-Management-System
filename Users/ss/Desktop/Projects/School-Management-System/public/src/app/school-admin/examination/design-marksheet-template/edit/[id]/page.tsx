"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { FormField } from "@/components/forms/FormField";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { trytonApiCall } from "@/lib/utils";
import { MdCardMembership } from "react-icons/md";
import {
  getMarksheetTemplate,
  updateMarksheetTemplateFull,
  updateMarksheetTemplateFiles,
  clearMarksheetTemplateFiles
} from "@/lib/api/examination/marksheet-template";
import { useTranslation } from "react-i18next";

export default function AdmitCardFormPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useParams();
  const id = params?.id ? parseInt(params.id as string) : undefined;
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    body_text: "",
    printing_date: "",
    exam_name: "",
    school_name: "",
    exam_center: "",
    footer_text: "",
    show_name: false,
    show_father_name: false,
    show_mother_name: false,
    show_exam_session: false,
    show_admission_no: false,
    show_division: false,
    show_rank: false,
    show_roll_number: false,
    show_photo: false,
    show_class: false,
    show_section: false,
    show_date_of_birth: false,
    show_remark: false,
    left_logo: null as File | null,
    left_logo_filename: "",
    right_logo: null as File | null,
    right_logo_filename: "",
    left_sign: null as File | null,
    left_sign_filename: "",
    middle_sign: null as File | null,
    middle_sign_filename: "",
    right_sign: null as File | null,
    right_sign_filename: "",
    background_image: null as File | null,
    background_image_filename: "",
    background_image_url: "",
    right_logo_url: "",
    left_logo_url: "",
    left_sign_url: "",
    middle_sign_url: "",
    right_sign_url: "",
    header_image_url: "",
    header_image: null as File | null,
    header_image_filename: "",
    active: false
  });
  const [originalFormData, setOriginalFormData] = useState({ ...formData });

  useEffect(() => {
    if (id) {
      loadAdmitCard(id);
    }
  }, [id]);

  const loadAdmitCard = async (id: number) => {
    setLoading(true);
    try {
      const result = await getMarksheetTemplate(id);
      const card = Array.isArray(result) && result.length > 0 ? result[0] : result;
      if (card) {
        const newFormData = {
          name: card.name || "",
          body_text: card.body_text || "",
          printing_date: card.printing_date || "",
          exam_name: card.exam_name || "",
          school_name: card.school_name || "",
          exam_center: card.exam_center || "",
          footer_text: card.footer_text || "",
          show_name: !!card.show_name,
          show_father_name: !!card.show_father_name,
          show_mother_name: !!card.show_mother_name,
          show_date_of_birth: !!card.show_date_of_birth,
          show_admission_no: !!card.show_admission_no,
          show_roll_number: !!card.show_roll_number,
          show_exam_session: !!card.show_exam_session,
          show_division: !!card.show_division,
          show_rank: !!card.show_rank,
          show_remark: !!card.show_remark,
          show_photo: !!card.show_photo,
          show_class: !!card.show_class,
          show_section: !!card.show_section,
          left_logo: null as File | null,
          left_logo_filename: card.left_logo_filename || "",
          left_logo_url: card.left_logo_url || "",
          right_logo_url: card.right_logo_url || "",
          right_logo: null as File | null,
          right_logo_filename: card.right_logo_filename || "",
          left_sign: null as File | null,
          left_sign_filename: card.left_sign_filename || "",
          left_sign_url: card.left_sign_url || "",
          middle_sign: null as File | null,
          middle_sign_filename: card.middle_sign_filename || "",
          middle_sign_url: card.middle_sign_url || "",
          right_sign: null as File | null,
          right_sign_filename: card.right_sign_filename || "",
          right_sign_url: card.right_sign_url || "",
          background_image: null as File | null,
          background_image_filename: card.header_image_filename || "",
          background_image_url: card.background_image_url || "",
          header_image: null as File | null,
          header_image_filename: card.header_image_filename || "",
          header_image_url: card.header_image_url || "",
          active: !!card.is_active
        };
        setFormData(newFormData);
        setOriginalFormData(newFormData);
      }
    } catch (err: any) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.designMarksheet.toast.loadFailed")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, type, checked, files } = e.target;
    if (type === "file" && files && files.length > 0) {
      setFormData((prev) => ({
        ...prev,
        [name]: files[0],
        ...(name === "left_logo" ? { left_logo_filename: files[0].name } : {}),
        ...(name === "right_logo" ? { right_logo_filename: files[0].name } : {}),
        ...(name === "left_sign" ? { left_sign_filename: files[0].name } : {}),
        ...(name === "right_sign" ? { right_sign_filename: files[0].name } : {}),
        ...(name === "middle_sign" ? { lmiddle_sign_filename: files[0].name } : {}),
        ...(name === "background_image" ? { background_image_filename: files[0].name } : {}),
        ...(name === "header_image" ? { header_image_filename: files[0].name } : {})
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: type === "checkbox" ? checked : e.target.value
      }));
    }
  };

  const hasChanges = () =>
    JSON.stringify(formData) !== JSON.stringify(originalFormData) ||
    formData.left_logo !== originalFormData.left_logo ||
    formData.right_logo !== originalFormData.right_logo ||
    formData.left_sign !== originalFormData.left_sign ||
    formData.right_sign !== originalFormData.right_sign ||
    formData.middle_sign !== originalFormData.middle_sign ||
    formData.background_image !== originalFormData.background_image;
    formData.header_image !== originalFormData.header_image;

  const handleSubmit = async () => {
    setLoading(true);
    try {
      if (id) {
        await updateMarksheetTemplateFull({
                id,
                name: formData.name,
                body_text: formData.body_text,
                printing_date: formData.printing_date,
                exam_name: formData.exam_name,
                school_name: formData.school_name,
                exam_center: formData.exam_center,
                footer_text: formData.footer_text,
                show_name: formData.show_name,
                show_father_name: formData.show_father_name,
                show_mother_name: formData.show_mother_name,
                show_date_of_birth: formData.show_date_of_birth,
                show_admission_no: formData.show_admission_no,
                show_roll_number: formData.show_roll_number,
                show_exam_session: formData.show_exam_session,
                show_division: formData.show_division,
                show_rank: formData.show_rank,
                show_remark: formData.show_remark,
                show_photo: formData.show_photo,
                show_class: formData.show_class,
          show_section: formData.show_section
        });

        const fileUpdates: any = { id };
        if (formData.left_logo) {
          fileUpdates.leftLogo = {
            content: await fileToBase64(formData.left_logo),
            filename: formData.left_logo_filename || formData.left_logo.name
          };
        }
        if (formData.right_logo) {
          fileUpdates.rightLogo = {
            content: await fileToBase64(formData.right_logo),
            filename: formData.right_logo_filename || formData.right_logo.name
          };
        }
        if (formData.left_sign) {
          fileUpdates.leftSign = {
            content: await fileToBase64(formData.left_sign),
            filename: formData.left_sign_filename || formData.left_sign.name
          };
        }
        if (formData.right_sign) {
          fileUpdates.rightSign = {
            content: await fileToBase64(formData.right_sign),
            filename: formData.right_sign_filename || formData.right_sign.name
          };
        }
        if (formData.middle_sign) {
          fileUpdates.middleSign = {
            content: await fileToBase64(formData.middle_sign),
            filename: formData.middle_sign_filename || formData.middle_sign.name
          };
        }
        if (formData.background_image) {
          fileUpdates.backgroundImage = {
            content: await fileToBase64(formData.background_image),
            filename: formData.background_image_filename || formData.background_image.name
          };
        }
        if (formData.header_image) {
          fileUpdates.headerImage = {
            content: await fileToBase64(formData.header_image),
            filename: formData.header_image_filename || formData.header_image.name
          };
        }
        if (fileUpdates.leftLogo || fileUpdates.rightLogo || fileUpdates.leftSign || fileUpdates.backgroundImage || fileUpdates.header_image || fileUpdates.middleSign || fileUpdates.rightSign || fileUpdates.leftSign) {
          await updateMarksheetTemplateFiles(fileUpdates);
        }
      } else {
      }
      toast.custom((toastId) => (
        <Toast
          type="success"
          message={id ? t("examination.designMarksheet.toast.updateSuccess") : t("examination.designMarksheet.toast.createSuccess")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      router.push("/school-admin/examination/design-marksheet-template");
    } catch (err: any) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={id ? t("examination.designMarksheet.toast.updateFailed") : t("examination.designMarksheet.toast.createFailed")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  // Placeholder function for fileToBase64 (assumed to be in your utils)
  const fileToBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (): void => {
        const result = reader.result as string;
        const base64Data = result.split(',')[1];
        resolve(base64Data);
      };
      reader.onerror = (error): void => reject(error);
    });

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
              <MdCardMembership size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {id ? t("examination.designMarksheet.form.editTitle") : t("examination.designMarksheet.form.addTitle")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("examination.designMarksheet.form.subtitle")}
              </div>
            </div>
          </div>
        </Flex>
        <div className="p-4">
          <div className="w-full">
            <div className="flex flex-wrap gap-4">
              <FormField label={t("examination.designMarksheet.form.certificateName")} className="flex-1 min-w-[200px]">
                <Input
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder={t("examination.designMarksheet.form.certificateNamePlaceholder")}
                  className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                />
              </FormField>
              <FormField label={t("examination.designMarksheet.form.examName")} className="flex-1 min-w-[200px]">
                <Input
                  name="exam_name"
                  value={formData.exam_name}
                  onChange={handleChange}
                  placeholder={t("examination.designMarksheet.form.examNamePlaceholder")}
                  className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                />
              </FormField>
            </div>
            <div className="flex flex-wrap gap-4 mt-4">
              <FormField label={t("examination.designMarksheet.form.schoolName")} className="flex-1 min-w-[200px]">
                <Input
                  name="school_name"
                  value={formData.school_name}
                  onChange={handleChange}
                  placeholder={t("examination.designMarksheet.form.schoolNamePlaceholder")}
                  className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                />
              </FormField>
              <FormField label={t("examination.designMarksheet.form.examCenter")} className="flex-1 min-w-[200px]">
                <Input
                  name="exam_center"
                  value={formData.exam_center}
                  onChange={handleChange}
                  placeholder={t("examination.designMarksheet.form.examCenterPlaceholder")}
                  className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                />
              </FormField>
            </div>
            <div className="flex flex-wrap gap-4 mt-4">
              <FormField label={t("examination.designMarksheet.form.printingDate")} className="flex-1 min-w-[200px]">
                <Input
                  type="date"
                  name="printing_date"
                  value={formData.printing_date}
                  onChange={handleChange}
                  placeholder={t("examination.designMarksheet.form.printingDatePlaceholder")}
                  className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                />
              </FormField>
              <FormField label={t("examination.designMarksheet.form.bodyText")} className="flex-1 min-w-[200px]">
                <Input
                  name="body_text"
                  value={formData.body_text}
                  onChange={handleChange}
                  placeholder={t("examination.designMarksheet.form.bodyTextPlaceholder")}
                  className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                />
              </FormField>
            </div>
            <div className="flex flex-wrap gap-4 mt-4">
              <FormField label={t("examination.designMarksheet.form.footerText")} className="flex-1 min-w-[200px]">
                <Input
                  name="footer_text"
                  value={formData.footer_text}
                  onChange={handleChange}
                  placeholder={t("examination.designMarksheet.form.footerTextPlaceholder")}
                  className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                />
              </FormField>
              <FormField label={t("examination.designMarksheet.form.leftLogo")} className="flex-1 min-w-[200px]">
                <Input
                  type="file"
                  name="left_logo"
                  onChange={handleChange}
                  className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                />
                {formData.left_logo_url && !formData.left_logo && (
                  <div className="mt-2 flex items-center gap-2">
                    <img src={formData.left_logo_url} alt="Left logo" className="h-12 w-auto rounded border" />
                    {id && (formData.left_logo || formData.left_logo_filename) ? (
                      <button
                        type="button"
                        className="text-red-600 cursor-pointer"
                        onClick={async () => {
                          if (!id) return;
                          await clearMarksheetTemplateFiles(id, { leftLogo: true });
                          setFormData((prev) => ({ ...prev, left_logo: null, left_logo_filename: "", left_logo_url: "" }));
                        }}
                      >
                        ×
                      </button>
                    ) : null}
                  </div>
                )}
              </FormField>
            </div>
            <div className="flex flex-wrap gap-4 mt-4">
              <FormField label={t("examination.designMarksheet.form.rightSign")} className="flex-1 min-w-[200px]">
                <Input
                  type="file"
                  name="right_sign"
                  onChange={handleChange}
                  className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                />
                {formData.right_logo_url && !formData.right_logo && (
                  <div className="mt-2 flex items-center gap-2">
                    <img src={formData.right_sign_url} alt="Right Sign" className="h-12 w-auto rounded border" />
                    {id && (formData.right_sign || formData.right_sign_filename) ? (
                      <button
                        type="button"
                        className="text-red-600 cursor-pointer"
                        onClick={async () => {
                          if (!id) return;
                          await clearMarksheetTemplateFiles(id, { rightSign: true });
                          setFormData((prev) => ({ ...prev, right_sign: null, right_sign_filename: "", right_sign_url: "" }));
                        }}
                      >
                        ×
                      </button>
                    ) : null}
                  </div>
                )}
              </FormField>
              <FormField label={t("examination.designMarksheet.form.middleSign")} className="flex-1 min-w-[200px]">
                <Input
                  type="file"
                  name="middle_sign"
                  onChange={handleChange}
                  className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                />
                {formData.left_sign_url && !formData.left_sign && (
                  <div className="mt-2 flex items-center gap-2">
                    <img src={formData.middle_sign_url} alt="Sign" className="h-12 w-auto rounded border" />
                    {id && (formData.middle_sign || formData.middle_sign_filename) ? (
                      <button
                        type="button"
                        className="text-red-600 cursor-pointer"
                        onClick={async () => {
                          if (!id) return;
                          await clearMarksheetTemplateFiles(id, { middleSign: true });
                          setFormData((prev) => ({ ...prev, middle_sign: null, middle_sign_filename: "", middle_sign_url: "" }));
                        }}
                      >
                        ×
                      </button>
                    ) : null}
                  </div>
                )}
              </FormField>
            </div>
            <div className="flex flex-wrap gap-4 mt-4">
              <FormField label={t("examination.designMarksheet.form.rightLogo")} className="flex-1 min-w-[200px]">
                <Input
                  type="file"
                  name="right_logo"
                  onChange={handleChange}
                  className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                />
                {formData.right_logo_url && !formData.right_logo && (
                  <div className="mt-2 flex items-center gap-2">
                    <img src={formData.right_logo_url} alt="Right logo" className="h-12 w-auto rounded border" />
                    {id && (formData.right_logo || formData.right_logo_filename) ? (
                      <button
                        type="button"
                        className="text-red-600 cursor-pointer"
                        onClick={async () => {
                          if (!id) return;
                          await clearMarksheetTemplateFiles(id, { rightLogo: true });
                          setFormData((prev) => ({ ...prev, right_logo: null, right_logo_filename: "", right_logo_url: "" }));
                        }}
                      >
                        ×
                      </button>
                    ) : null}
                  </div>
                )}
              </FormField>
              <FormField label={t("examination.designMarksheet.form.leftSign")} className="flex-1 min-w-[200px]">
                <Input
                  type="file"
                  name="left_sign"
                  onChange={handleChange}
                  className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                />
                {formData.left_sign_url && !formData.left_sign && (
                  <div className="mt-2 flex items-center gap-2">
                    <img src={formData.left_sign_url} alt="Sign" className="h-12 w-auto rounded border" />
                    {id && (formData.left_sign || formData.left_sign_filename) ? (
                      <button
                        type="button"
                        className="text-red-600 cursor-pointer"
                        onClick={async () => {
                          if (!id) return;
                          await clearMarksheetTemplateFiles(id, { leftSign: true });
                          setFormData((prev) => ({ ...prev, left_sign: null, left_sign_filename: "", left_sign_url: "" }));
                        }}
                      >
                        ×
                      </button>
                    ) : null}
                  </div>
                )}
              </FormField>
            </div>
            <div className="flex flex-wrap gap-4 mt-4">
              <FormField label={t("examination.designMarksheet.form.backgroundImage")} className="flex-1 min-w-[200px]">
                <Input
                  type="file"
                  name="background_image"
                  onChange={handleChange}
                  className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                />
                {formData.background_image_url && !formData.background_image && (
                  <div className="mt-2 flex items-center gap-2">
                    <img src={formData.background_image_url} alt="Background" className="h-12 w-auto rounded border" />
                    {id && (formData.background_image || formData.background_image_filename) ? (
                      <button
                        type="button"
                        className="text-red-600 cursor-pointer"
                        onClick={async () => {
                          if (!id) return;
                          await clearMarksheetTemplateFiles(id, { backgroundImage: true });
                          setFormData((prev) => ({ ...prev, background_image: null, background_image_filename: "", background_image_url: "" }));
                        }}
                      >
                        ×
                      </button>
                    ) : null}
                  </div>
                )}
              </FormField>
              <FormField label={t("examination.designMarksheet.form.headerImage")} className="flex-1 min-w-[200px]">
                <Input
                  type="file"
                  name="header_image"
                  onChange={handleChange}
                  className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                />
                {formData.header_image_url && !formData.header_image && (
                  <div className="mt-2 flex items-center gap-2">
                    <img src={formData.header_image_url} alt="Background" className="h-12 w-auto rounded border" />
                    {id && (formData.header_image || formData.header_image_filename) ? (
                      <button
                        type="button"
                        className="text-red-600 cursor-pointer"
                        onClick={async () => {
                          if (!id) return;
                          await clearMarksheetTemplateFiles(id, { headerImage: true });
                          setFormData((prev) => ({ ...prev, header_image: null, header_image_filename: "", header_image_url: "" }));
                        }}
                      >
                        ×
                      </button>
                    ) : null}
                  </div>
                )}
              </FormField>
            </div>
            <div className="mt-4">
              <label className="text-sm font-medium text-gray-700">{t("examination.designMarksheet.form.fieldsToDisplay")}</label>
              <div className="flex flex-wrap gap-4 mt-2">
                {[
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
                  "show_section"
                ].map((field) => (
                  <div key={field} className="flex items-center">
                    <input
                      type="checkbox"
                      name={field}
                      checked={formData[field as keyof typeof formData] as boolean}
                      onChange={handleChange}
                      className="mr-2"
                    />
                    <label className="text-sm capitalize">{t(`examination.designMarksheet.form.fieldLabels.${field.replace("show_", "")}`)}</label>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex justify-end mt-6">
              <Button
                text={id ? t("examination.designMarksheet.form.buttons.update") : t("examination.designMarksheet.form.buttons.save")}
                onClick={handleSubmit}
                className="px-3 py-1.5 bg-[#4E99AD] text-white rounded"
                disabled={loading || ((id && !hasChanges()) as boolean)}
              />
              <Button
                text={id && !hasChanges() ? t("examination.designMarksheet.form.buttons.back") : t("examination.designMarksheet.form.buttons.cancel")}
                onClick={() => router.push("/school-admin/examination/design-marksheet-template")}
                className="ml-4 px-3 py-1.5 bg-gray-300 hover:bg-gray-400 text-black rounded"
                disabled={loading}
              />
            </div>
          </div>
        </div>
      </section>
    </Stack>
  );
}
