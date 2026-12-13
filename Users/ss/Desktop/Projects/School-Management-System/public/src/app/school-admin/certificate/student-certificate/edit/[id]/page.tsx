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
import { createStudentCertificateTemplate, getStudentCertificateTemplate, updateStudentCertificateTemplate } from "@/lib/api/certificate/student-certificate";
import { useTranslation } from "react-i18next";

export default function StudentCertificatePage() {
    const { t } = useTranslation();
    const router = useRouter();
    const params = useParams();
    const id = params?.id ? parseInt(params.id as string) : undefined;
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: "",
        header_left_text: "",
        header_center_text: "",
        header_right_text: "",
        body_text: "",
        footer_left_text: "",
        footer_center_text: "",
        footer_right_text: "",
        header_height: "",
        footer_height: "",
        body_height: "",
        body_width: "",
        show_student_photo: false,
        student_photo_height: "",
        background_url: "",
        background_upload: null as File | null,
        background_filename: "",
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
            const result = await getStudentCertificateTemplate(id);
            const card = Array.isArray(result) && result.length > 0 ? result[0] : result;
            if (card) {
                const newFormData = {
                    name: card.name || "",
                    header_left_text: card.header_left_text || "",
                    header_center_text: card.header_center_text || "",
                    header_right_text: card.header_right_text || "",
                    body_text: card.body_text || "",
                    footer_left_text: card.footer_left_text || "",
                    footer_center_text: card.footer_center_text || "",
                    footer_right_text: card.footer_right_text || "",
                    header_height: card.header_height || "",
                    footer_height: card.footer_height || "",
                    body_height: card.body_height || "",
                    body_width: card.body_width || "",
                    show_student_photo: !!card.show_student_photo,
                    student_photo_height: card.student_photo_height,
                    background_url: card.background_url,
                    background_upload: null as File | null,
                    background_filename: card.background_filename || "",
                };
                setFormData(newFormData);
                setOriginalFormData(newFormData);
            }
        } catch (err: any) {
            toast.custom((toastId) => (
                <Toast
                    type="error"
                    message={t("certificate.studentCertificate.toast.loadFailed")}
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
            const file = files[0];
            const filenameField = `${name}_filename`;
            setFormData((prev) => ({
                ...prev,
                [name]: file,
                [filenameField]: file.name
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
        formData.background_upload !== originalFormData.background_upload;

    const handleSubmit = async () => {
        setLoading(true);
        try {
            const submitData = {
                name: formData.name,
                header_left_text: formData.header_left_text,
                header_center_text: formData.header_center_text,
                header_right_text: formData.header_right_text,
                body_text: formData.body_text,
                footer_left_text: formData.footer_left_text,
                footer_center_text: formData.footer_center_text,
                footer_right_text: formData.footer_right_text,
                header_height: formData.header_height ? parseInt(formData.header_height) : undefined,
                footer_height: formData.footer_height ? parseInt(formData.footer_height) : undefined,
                body_height: formData.body_height ? parseInt(formData.body_height) : undefined,
                body_width: formData.body_width ? parseInt(formData.body_width) : undefined,
                show_student_photo: formData.show_student_photo,
                student_photo_height: formData.student_photo_height ? parseInt(formData.student_photo_height) : undefined,
                background_upload: formData.background_upload ? await fileToBase64(formData.background_upload) : undefined,
                background_filename: formData.background_upload ? formData.background_upload.name : undefined
            };

            if (id) {
                await updateStudentCertificateTemplate(id, submitData );
            } else {
                await createStudentCertificateTemplate(submitData);
            }
            router.push("/school-admin/certificate/student-certificate");

            toast.custom((toastId) => (
                <Toast
                    type="success"
                    message={id ? t("certificate.studentCertificate.toast.updateSuccess") : t("certificate.studentCertificate.toast.createSuccess")}
                    onClose={() => toast.dismiss(toastId.id)}
                />
            ));

        } catch (err: any) {
            toast.custom((toastId) => (
                <Toast
                    type="error"
                    message={id ? t("certificate.studentCertificate.toast.updateFailed") : t("certificate.studentCertificate.toast.createFailed")}
                    subText={err?.message || ""}
                    onClose={() => toast.dismiss(toastId.id)}
                />
            ));
        } finally {
            setLoading(false);
        }
    };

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
                                {id ? t("certificate.studentCertificate.form.editTitle") : t("certificate.studentCertificate.form.addTitle")}
                            </h2>
                            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                                {t("certificate.studentCertificate.form.subtitle")}
                            </div>
                        </div>
                    </div>
                </Flex>
                <div className="p-4">
                    <div className="w-full">
                        <div className="flex flex-wrap gap-4">
                            <FormField label={t("certificate.studentCertificate.form.certificateName")} required className="flex-1 min-w-[200px]">
                                <Input
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    placeholder={t("certificate.studentCertificate.form.certificateNamePlaceholder")}
                                    className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                                />
                            </FormField>
                            <FormField label={t("certificate.studentCertificate.form.headerLeftText")} className="flex-1 min-w-[200px]">
                                <Input
                                    name="header_left_text"
                                    value={formData.header_left_text}
                                    onChange={handleChange}
                                    placeholder={t("certificate.studentCertificate.form.headerLeftTextPlaceholder")}
                                    className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                                />
                            </FormField>
                        </div>
                        <div className="flex flex-wrap gap-4 mt-4">
                            <FormField label={t("certificate.studentCertificate.form.headerCenterText")} className="flex-1 min-w-[200px]">
                                <Input
                                    name="header_center_text"
                                    value={formData.header_center_text}
                                    onChange={handleChange}
                                    placeholder={t("certificate.studentCertificate.form.headerCenterTextPlaceholder")}
                                    className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                                />
                            </FormField>
                            <FormField label={t("certificate.studentCertificate.form.headerRightText")} className="flex-1 min-w-[200px]">
                                <Input
                                    name="header_right_text"
                                    value={formData.header_right_text}
                                    onChange={handleChange}
                                    placeholder={t("certificate.studentCertificate.form.headerRightTextPlaceholder")}
                                    className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                                />
                            </FormField>
                        </div>
                        <div className="flex flex-wrap gap-4 mt-4">
                            <FormField label={t("certificate.studentCertificate.form.backgroundImage")} className="flex-1 min-w-[200px]">
                                <Input
                                    type="file"
                                    name="background_upload"
                                    onChange={handleChange}
                                    className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                                />
                                {formData.background_url && !formData.background_upload && (
                                    <div className="mt-2 flex items-center gap-2">
                                        <img src={formData.background_url} alt="Background" className="h-12 w-auto rounded border" />
                                        {id && (formData.background_upload || formData.background_filename) ? (
                                            <button
                                                type="button"
                                                className="text-red-600 cursor-pointer"
                                                onClick={async () => {
                                                    await updateStudentCertificateTemplate(id, { background_filename: null, background_url: null });
                                                      setFormData((prev) => ({ ...prev, background_filename: "", background_url: ""}));
                                                }}
                                            >
                                                ×
                                            </button>
                                        ) : null}
                                    </div>
                                )}
                            </FormField>
                            <FormField label={t("certificate.studentCertificate.form.footerLeftText")} className="flex-1 min-w-[200px]">
                                <Input
                                    name="footer_left_text"
                                    value={formData.footer_left_text}
                                    onChange={handleChange}
                                    placeholder={t("certificate.studentCertificate.form.footerLeftTextPlaceholder")}
                                    className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                                />
                            </FormField>
                        </div>
                        <div className="flex flex-wrap gap-4 mt-4">
                            <FormField label={t("certificate.studentCertificate.form.footerCenterText")} className="flex-1 min-w-[200px]">
                                <Input
                                    name="footer_center_text"
                                    value={formData.footer_center_text}
                                    onChange={handleChange}
                                    placeholder={t("certificate.studentCertificate.form.footerCenterTextPlaceholder")}
                                    className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                                />
                            </FormField>
                            <FormField label={t("certificate.studentCertificate.form.footerRightText")} className="flex-1 min-w-[200px]">
                                <Input
                                    name="footer_right_text"
                                    value={formData.footer_right_text}
                                    onChange={handleChange}
                                    placeholder={t("certificate.studentCertificate.form.footerRightTextPlaceholder")}
                                    className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                                />
                            </FormField>
                        </div>
                        <div className="flex flex-wrap gap-4 mt-4">
                            <FormField label={t("certificate.studentCertificate.form.headerHeight")} className="flex-1 min-w-[200px]">
                                <Input
                                    type="number"
                                    name="header_height"
                                    value={formData.header_height}
                                    onChange={handleChange}
                                    placeholder={t("certificate.studentCertificate.form.headerHeightPlaceholder")}
                                    className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                                />
                            </FormField>
                            <FormField label={t("certificate.studentCertificate.form.footerHeight")} className="flex-1 min-w-[200px]">
                                <Input
                                    type="number"
                                    name="footer_height"
                                    value={formData.footer_height}
                                    onChange={handleChange}
                                    placeholder={t("certificate.studentCertificate.form.footerHeightPlaceholder")}
                                    className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                                />
                            </FormField>
                            <FormField label={t("certificate.studentCertificate.form.bodyHeight")} className="flex-1 min-w-[200px]">
                                <Input
                                    type="number"
                                    name="body_height"
                                    value={formData.body_height}
                                    onChange={handleChange}
                                    placeholder={t("certificate.studentCertificate.form.bodyHeightPlaceholder")}
                                    className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                                />
                            </FormField>
                            <FormField label={t("certificate.studentCertificate.form.bodyWidth")} className="flex-1 min-w-[200px]">
                                <Input
                                    type="number"
                                    name="body_width"
                                    value={formData.body_width}
                                    onChange={handleChange}
                                    placeholder={t("certificate.studentCertificate.form.bodyWidthPlaceholder")}
                                    className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                                />
                            </FormField>
                        </div>
                        <div className="flex flex-wrap gap-4 mt-4">
                            <FormField label={t("certificate.studentCertificate.form.bodyText")} className="flex-1 min-w-[200px]" required>
                                <Input
                                    name="body_text"
                                    value={formData.body_text}
                                    onChange={handleChange}
                                    placeholder={t("certificate.studentCertificate.form.bodyTextPlaceholder")}
                                    className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                                />
                            </FormField>
                        </div>
                        <div className="flex flex-wrap gap-4">
                            <FormField label={t("certificate.studentCertificate.form.dynamicFieldsLabel")} className="flex-1 min-w-[200px]">
                            </FormField>
                        </div>
                        <div className="flex items-center mt-4 space-x-4">
                            <div className="flex items-center">
                                <input
                                    type="checkbox"
                                    name="show_student_photo"
                                    checked={formData.show_student_photo}
                                    onChange={handleChange}
                                    className="mr-2"
                                />
                                <label className="text-sm">{t("certificate.studentCertificate.form.showStudentPhoto")}</label>
                            </div>
                            {formData.show_student_photo && (
                                <div className="flex items-center">
                                    <Input
                                        type="number"
                                        name="student_photo_height"
                                        value={formData.student_photo_height}
                                        onChange={handleChange}
                                        placeholder={t("certificate.studentCertificate.form.photoHeightPlaceholder")}
                                        className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                                    />
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end mt-6">
                            <Button
                                text={id ? t("certificate.studentCertificate.form.buttons.update") : t("certificate.studentCertificate.form.buttons.save")}
                                onClick={handleSubmit}
                                className="px-3 py-1.5 bg-[#4E99AD] text-white rounded"
                                disabled={loading || ((id && !hasChanges()) as boolean) || !formData.name || !formData.body_text}
                            />
                            <Button
                                text={id && !hasChanges() ? t("certificate.studentCertificate.form.buttons.back") : t("certificate.studentCertificate.form.buttons.cancel")}
                                onClick={() => router.push("/school-admin/certificate/student-certificate")}
                                className="ml-4 px-3 py-1.5 bg-gray-500 text-black rounded"
                                disabled={loading}
                            />
                        </div>
                    </div>
                </div>
            </section>
        </Stack>
    );
}
