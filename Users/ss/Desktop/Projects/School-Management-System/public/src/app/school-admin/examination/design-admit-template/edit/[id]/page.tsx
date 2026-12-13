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
  getAdmitCardTemplate,
  updateAdmitCardTemplateFull,
  updateAdmitCardTemplateFiles,
  clearAdmitCardTemplateFiles
} from "@/lib/api/examination/admit-card-template";
import { useTranslation } from "react-i18next";

export default function AdmitCardFormPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useParams();
  const id = params?.id ? parseInt(params.id as string) : undefined;
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    heading: "",
    title: "",
    exam_name: "",
    school_name: "",
    exam_center: "",
    footer_text: "",
    show_name: false,
    show_father_name: false,
    show_mother_name: false,
    show_date_of_birth: false,
    show_admission_no: false,
    show_roll_number: false,
    show_address: false,
    show_gender: false,
    show_photo: false,
    show_class: false,
    show_section: false,
    left_logo: null as File | null,
    left_logo_url: "",
    left_logo_filename: "",
    right_logo: null as File | null,
    right_logo_url: "",
    right_logo_filename: "",
    sign: null as File | null,
    sign_url: "",
    sign_filename: "",
    background_image: null as File | null,
    background_image_filename: "",
    background_image_url: "",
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
      const result = await getAdmitCardTemplate(id);
      const card = Array.isArray(result) && result.length > 0 ? result[0] : result;
      if (card) {
        const newFormData = {
          name: card.name || "",
          heading: card.heading || "",
          title: card.title || "",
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
          show_address: !!card.show_address,
          show_gender: !!card.show_gender,
          show_photo: !!card.show_photo,
          show_class: !!card.show_class,
          show_section: !!card.show_section,
          left_logo: null as File | null,
          left_logo_url: card.left_logo_url || "",
          left_logo_filename: card.left_logo_filename || "",
          right_logo: null as File | null,
          right_logo_url: card.right_logo_url || "",
          right_logo_filename: card.right_logo_filename || "",
          sign: null as File | null,
          sign_url: card.sign_url || "",
          sign_filename: card.sign_filename || "",
          background_image: null as File | null,
          background_image_filename: card.background_image_filename || "",
          background_image_url: card.background_image_url || "",
          active: !!card.is_active
        };
        setFormData(newFormData);
        setOriginalFormData(newFormData);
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, type, checked, files } = e.target;
    if (type === "file" && files && files.length > 0) {
      setFormData((prev) => ({
        ...prev,
        [name]: files[0],
        ...(name === "left_logo" ? { left_logo_filename: files[0].name } : {}),
        ...(name === "right_logo" ? { right_logo_filename: files[0].name } : {}),
        ...(name === "sign" ? { sign_filename: files[0].name } : {}),
        ...(name === "background_image" ? { background_image_filename: files[0].name } : {})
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
    formData.sign !== originalFormData.sign ||
    formData.background_image !== originalFormData.background_image;

  const handleSubmit = async () => {
    setLoading(true);
    try {
      if (id) {
        await updateAdmitCardTemplateFull({
          id,
                name: formData.name,
                heading: formData.heading,
                title: formData.title,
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
                show_address: formData.show_address,
                show_gender: formData.show_gender,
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
        if (formData.sign) {
          fileUpdates.sign = {
            content: await fileToBase64(formData.sign),
            filename: formData.sign_filename || formData.sign.name
          };
        }
        if (formData.background_image) {
          fileUpdates.backgroundImage = {
            content: await fileToBase64(formData.background_image),
            filename: formData.background_image_filename || formData.background_image.name
          };
        }
        if (fileUpdates.leftLogo || fileUpdates.rightLogo || fileUpdates.sign || fileUpdates.backgroundImage) {
          await updateAdmitCardTemplateFiles(fileUpdates);
        }
      } else {
        // For add flow, keep existing create via backend existing path
        await trytonApiCall({
            jsonrpc: "2.0",
            method: "model.school.admit.card.template.create",
            id: 1,
            params: [
              [
                {
                  name: formData.name,
                  heading: formData.heading,
                  title: formData.title,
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
                  show_address: formData.show_address,
                  show_gender: formData.show_gender,
                  show_photo: formData.show_photo,
                  show_class: formData.show_class,
                  show_section: formData.show_section,
                  left_logo: formData.left_logo ? await fileToBase64(formData.left_logo) : null,
                  right_logo: formData.right_logo ? await fileToBase64(formData.right_logo) : null,
                  sign: formData.sign ? await fileToBase64(formData.sign) : null,
                  background_image: formData.background_image ? await fileToBase64(formData.background_image) : null
                }
              ],
              {}
            ]
        });
      }
      toast.custom((toastId) => (
        <Toast
          type="success"
          message={id ? t("examination.designAdmitTemplate.toast.updateSuccess") : t("examination.designAdmitTemplate.toast.createSuccess")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      router.push("/school-admin/examination/design-admit-template");
    } catch (err: any) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={id ? t("examination.designAdmitTemplate.toast.updateFailed") : t("examination.designAdmitTemplate.toast.createFailed")}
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
                {id ? t("examination.designAdmitTemplate.form.editTitle") : t("examination.designAdmitTemplate.form.addTitle")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("examination.designAdmitTemplate.form.subtitle")}
              </div>
            </div>
          </div>
        </Flex>
        <div className="p-4">
          <div className="w-full">
            <div className="flex flex-wrap gap-4">
              <FormField label={t("examination.designAdmitTemplate.form.certificateName")} className="flex-1 min-w-[200px]">
                <Input
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder={t("examination.designAdmitTemplate.form.certificateNamePlaceholder")}
                  className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                />
              </FormField>
              <FormField label={t("examination.designAdmitTemplate.form.heading")} className="flex-1 min-w-[200px]">
                <Input
                  name="heading"
                  value={formData.heading}
                  onChange={handleChange}
                  placeholder={t("examination.designAdmitTemplate.form.headingPlaceholder")}
                  className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                />
              </FormField>
            </div>
            <div className="flex flex-wrap gap-4 mt-4">
              <FormField label={t("examination.designAdmitTemplate.form.title")} className="flex-1 min-w-[200px]">
                <Input
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder={t("examination.designAdmitTemplate.form.titlePlaceholder")}
                  className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                />
              </FormField>
              <FormField label={t("examination.designAdmitTemplate.form.examName")} className="flex-1 min-w-[200px]">
                <Input
                  name="exam_name"
                  value={formData.exam_name}
                  onChange={handleChange}
                  placeholder={t("examination.designAdmitTemplate.form.examNamePlaceholder")}
                  className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                />
              </FormField>
            </div>
            <div className="flex flex-wrap gap-4 mt-4">
              <FormField label={t("examination.designAdmitTemplate.form.schoolName")} className="flex-1 min-w-[200px]">
                <Input
                  name="school_name"
                  value={formData.school_name}
                  onChange={handleChange}
                  placeholder={t("examination.designAdmitTemplate.form.schoolNamePlaceholder")}
                  className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                />
              </FormField>
              <FormField label={t("examination.designAdmitTemplate.form.examCenter")} className="flex-1 min-w-[200px]">
                <Input
                  name="exam_center"
                  value={formData.exam_center}
                  onChange={handleChange}
                  placeholder={t("examination.designAdmitTemplate.form.examCenterPlaceholder")}
                  className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                />
              </FormField>
            </div>
            <div className="flex flex-wrap gap-4 mt-4">
              <FormField label={t("examination.designAdmitTemplate.form.footerText")} className="flex-1 min-w-[200px]">
                <Input
                  name="footer_text"
                  value={formData.footer_text}
                  onChange={handleChange}
                  placeholder={t("examination.designAdmitTemplate.form.footerTextPlaceholder")}
                  className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                />
              </FormField>
              <FormField label={t("examination.designAdmitTemplate.form.leftLogo")} className="flex-1 min-w-[200px]">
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
                          await clearAdmitCardTemplateFiles(id, { leftLogo: true });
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
              <FormField label={t("examination.designAdmitTemplate.form.rightLogo")} className="flex-1 min-w-[200px]">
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
                          await clearAdmitCardTemplateFiles(id, { rightLogo: true });
                          setFormData((prev) => ({ ...prev, right_logo: null, right_logo_filename: "", right_logo_url: "" }));
                        }}
                      >
                        ×
                      </button>
                    ) : null}
                  </div>
                )}
              </FormField>
              <FormField label={t("examination.designAdmitTemplate.form.sign")} className="flex-1 min-w-[200px]">
                <Input
                  type="file"
                  name="sign"
                  onChange={handleChange}
                  className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                />
                {formData.sign_url && !formData.sign && (
                  <div className="mt-2 flex items-center gap-2">
                    <img src={formData.sign_url} alt="Sign" className="h-12 w-auto rounded border" />
                    {id && (formData.sign || formData.sign_filename) ? (
                      <button
                        type="button"
                        className="text-red-600 cursor-pointer"
                        onClick={async () => {
                          if (!id) return;
                          await clearAdmitCardTemplateFiles(id, { sign: true });
                          setFormData((prev) => ({ ...prev, sign: null, sign_filename: "", sign_url: "" }));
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
              <FormField label={t("examination.designAdmitTemplate.form.backgroundImage")} className="flex-1 min-w-[200px]">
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
                          await clearAdmitCardTemplateFiles(id, { backgroundImage: true });
                          setFormData((prev) => ({ ...prev, background_image: null, background_image_filename: "", background_image_url: "" }));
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
              <label className="text-sm font-medium text-gray-700">{t("examination.designAdmitTemplate.form.fieldsToDisplay")}</label>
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
                    <label className="text-sm capitalize">{t(`examination.designAdmitTemplate.form.fieldLabels.${field.replace("show_", "")}`)}</label>
                  </div>
                ))}
              </div>
            </div>
            {/* <div className="flex items-center mt-4">
              <input type="checkbox" name="active" checked={formData.active} onChange={handleChange} className="mr-2" />
              <label className="text-sm">{t("examination.designAdmitTemplate.form.active")}</label>
            </div> */}
            <div className="flex justify-end mt-6">
              <Button
                text={id ? t("examination.designAdmitTemplate.form.buttons.update") : t("examination.designAdmitTemplate.form.buttons.save")}
                onClick={handleSubmit}
                className="px-3 py-1.5 bg-[#4E99AD] text-white rounded"
                disabled={loading || ((id && !hasChanges()) as boolean)}
              />
              <Button
                text={id && !hasChanges() ? t("examination.designAdmitTemplate.form.buttons.back") : t("examination.designAdmitTemplate.form.buttons.cancel")}
                onClick={() => router.push("/school-admin/examination/design-admit-template")}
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
