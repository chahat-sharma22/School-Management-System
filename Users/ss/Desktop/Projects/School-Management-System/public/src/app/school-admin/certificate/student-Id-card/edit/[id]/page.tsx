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
    updateAdmitCardTemplateFull,
    type AdmitCardTemplate
} from "@/lib/api/examination/admit-card-template";
import { createStudentIDCardTemplate, getStudentIdCardTemplate, updateStudentIdCardTemplate } from "@/lib/api/certificate/student-Id-card";
import { useTranslation } from "react-i18next";

export default function StudentIDCardPage() {
    const { t } = useTranslation();
    const router = useRouter();
    const params = useParams();
    const id = params?.id ? parseInt(params.id as string) : undefined;
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: "",
        school_name: "",
        school_address: "",
        header_color: "",
        background_url: "",
        background_upload: null as File | null,
        background_filename: "",
        logo_url: "",
        logo_upload: null as File | null,
        logo_filename: "",
        signature_url: "",
        signature_upload: null as File | null,
        signature_filename: "",
        show_admission_no: false,
        show_student_name: false,
        show_class: false,
        show_father_name: false,
        show_mother_name: false,
        show_student_address: false,
        show_phone: false,
        show_date_of_birth: false,
        show_blood_group: false,
        show_roll_no: false,
        show_house: false,
        show_barcode_qr: false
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
            const result = await getStudentIdCardTemplate(id);
            const card = Array.isArray(result) && result.length > 0 ? result[0] : result;
            if (card) {
                const newFormData = {
                    name: card.name || "",
                    school_name: card.school_name || "",
                    school_address: card.school_address || "",
                    header_color: card.header_color || "",
                    background_url: card.background_url,
                    background_upload: null as File | null,
                    background_filename: card.background_filename || "",
                    logo_url: card.logo_url,
                    logo_upload: null as File | null,
                    logo_filename: card.logo_filename || "",
                    signature_url: card.signature_url,
                    signature_upload: null as File | null,
                    signature_filename: card.signature_filename || "",
                    show_admission_no: !!card.config.show_admission_no,
                    show_student_name: !!card.config.show_student_name,
                    show_class: !!card.config.show_class,
                    show_father_name: !!card.config.show_father_name,
                    show_mother_name: !!card.config.show_mother_name,
                    show_student_address: !!card.config.show_student_address,
                    show_phone: !!card.config.show_phone,
                    show_date_of_birth: !!card.config.show_date_of_birth,
                    show_blood_group: !!card.config.show_blood_group,
                    show_roll_no: !!card.config.show_roll_no,
                    show_house: !!card.config.show_house,
                    show_barcode_qr: !!card.config.show_barcode_qr,
                };
                setFormData(newFormData);
                setOriginalFormData(newFormData);
            }
        } catch (err: any) {
            toast.custom((toastId) => (
                <Toast
                    type="error"
                    message={t("certificate.studentIdCard.toast.loadFailed")}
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
        formData.logo_upload !== originalFormData.logo_upload;
        formData.signature_upload !== originalFormData.signature_upload;

    const handleSubmit = async () => {
        setLoading(true);
        try {
            const submitData = {
                name: formData.name,
                school_name: formData.school_name,
                school_address: formData.school_address,
                header_color: formData.header_color,
                show_admission_no: formData.show_admission_no,
                show_student_name: formData.show_student_name,
                show_class: formData.show_class,
                show_father_name: formData.show_father_name,
                show_mother_name: formData.show_mother_name,
                show_student_address: formData.show_student_address,
                show_phone: formData.show_phone,
                show_date_of_birth: formData.show_date_of_birth,
                show_blood_group: formData.show_blood_group,
                show_roll_no: formData.show_roll_no,
                show_house: formData.show_house,
                show_barcode_qr: formData.show_barcode_qr,
                background_upload: formData.background_upload ? await fileToBase64(formData.background_upload) : undefined,
                background_filename: formData.background_upload ? formData.background_upload.name : undefined,
                logo_upload: formData.logo_upload ? await fileToBase64(formData.logo_upload) : undefined,
                logo_filename: formData.logo_upload ? formData.logo_upload.name : undefined,
                signature_upload: formData.signature_upload ? await fileToBase64(formData.signature_upload) : undefined,
                signature_filename: formData.signature_upload ? formData.signature_upload.name : undefined
            };

            if (id) {
                await updateStudentIdCardTemplate(id, submitData );
            } else {
                await createStudentIDCardTemplate(submitData);
            }
            router.push("/school-admin/certificate/student-Id-card");

            toast.custom((toastId) => (
                <Toast
                    type="success"
                    message={id ? t("certificate.studentIdCard.toast.updateSuccess") : t("certificate.studentIdCard.toast.createSuccess")}
                    onClose={() => toast.dismiss(toastId.id)}
                />
            ));

        } catch (err: any) {
            toast.custom((toastId) => (
                <Toast
                    type="error"
                    message={id ? t("certificate.studentIdCard.toast.updateFailed") : t("certificate.studentIdCard.toast.createFailed")}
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
                                {id ? t("certificate.studentIdCard.form.editTitle") : t("certificate.studentIdCard.form.addTitle")}
                            </h2>
                            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                                {t("certificate.studentIdCard.form.subtitle")}
                            </div>
                        </div>
                    </div>
                </Flex>
                <div className="p-4">
                    <div className="w-full">
                        <div className="flex flex-wrap gap-4">
                            <FormField label={t("certificate.studentIdCard.form.idCardTitle")} required className="flex-1 min-w-[200px]">
                                <Input
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    placeholder={t("certificate.studentIdCard.form.idCardTitlePlaceholder")}
                                    className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                                />
                            </FormField>
                            <FormField label={t("certificate.studentIdCard.form.schoolName")} className="flex-1 min-w-[200px]" required>
                                <Input
                                    name="school_name"
                                    value={formData.school_name}
                                    onChange={handleChange}
                                    placeholder={t("certificate.studentIdCard.form.schoolNamePlaceholder")}
                                    className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                                />
                            </FormField>
                        </div>
                        <div className="flex flex-wrap gap-4 mt-4">
                            <FormField label={t("certificate.studentIdCard.form.addressPhoneEmail")} className="flex-1 min-w-[200px]" required>
                                <Input
                                    name="school_address"
                                    value={formData.school_address}
                                    onChange={handleChange}
                                    placeholder={t("certificate.studentIdCard.form.addressPhoneEmailPlaceholder")}
                                    className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                                />
                            </FormField>
                            <FormField label={t("certificate.studentIdCard.form.headerColor")} className="flex-1 min-w-[200px]">
                                <Input
                                    name="header_color"
                                    value={formData.header_color}
                                    onChange={handleChange}
                                    placeholder={t("certificate.studentIdCard.form.headerColorPlaceholder")}
                                    className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                                />
                            </FormField>
                        </div>
                        <div className="flex flex-wrap gap-4 mt-4">
                            <FormField label={t("certificate.studentIdCard.form.logo")} className="flex-1 min-w-[200px]">
                                <Input
                                    type="file"
                                    name="logo_upload"
                                    onChange={handleChange}
                                    className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                                />
                                {formData.logo_url && !formData.logo_upload && (
                                    <div className="mt-2 flex items-center gap-2">
                                        <img src={formData.logo_url} alt="Background" className="h-12 w-auto rounded border" />
                                        {id && (formData.logo_upload || formData.logo_filename) ? (
                                            <button
                                                type="button"
                                                className="text-red-600 cursor-pointer"
                                                onClick={async () => {
                                                    await updateStudentIdCardTemplate(id, { logo_filename: null, logo_url: null });
                                                      setFormData((prev) => ({ ...prev, logo_filename: "", logo_url: ""}));
                                                }}
                                            >
                                                ×
                                            </button>
                                        ) : null}
                                    </div>
                                )}
                            </FormField>
                            <FormField label={t("certificate.studentIdCard.form.signature")} className="flex-1 min-w-[200px]">
                                <Input
                                    type="file"
                                    name="signature_upload"
                                    onChange={handleChange}
                                    className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1"
                                />
                                {formData.signature_url && !formData.signature_upload && (
                                    <div className="mt-2 flex items-center gap-2">
                                        <img src={formData.signature_url} alt="Background" className="h-12 w-auto rounded border" />
                                        {id && (formData.signature_upload || formData.signature_filename) ? (
                                            <button
                                                type="button"
                                                className="text-red-600 cursor-pointer"
                                                onClick={async () => {
                                                    await updateStudentIdCardTemplate(id, { signature_filename: null, signature_url: null });
                                                      setFormData((prev) => ({ ...prev, signature_filename: "", signature_url: ""}));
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
                            <FormField label={t("certificate.studentIdCard.form.backgroundImage")} className="flex-1 min-w-[200px]">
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
                                                    await updateStudentIdCardTemplate(id, { background_filename: null, background_url: null });
                                                      setFormData((prev) => ({ ...prev, background_filename: "", background_url: ""}));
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
                            <label className="text-sm font-medium text-gray-700">{t("certificate.studentIdCard.form.fieldsToDisplay")}</label>
                            <div className="flex flex-wrap gap-4 mt-2">
                                {[
                                    "show_admission_no",
                                    "show_student_name",
                                    "show_class",
                                    "show_father_name",
                                    "show_mother_name",
                                    "show_student_address",
                                    "show_phone",
                                    "show_date_of_birth",
                                    "show_blood_group",
                                    "show_roll_no",
                                    "show_house",
                                    "show_barcode_qr"
                                ].map((field) => {
                                    const getFieldLabel = (field: string) => {
                                        const fieldMap: { [key: string]: string } = {
                                            "show_admission_no": t("certificate.studentIdCard.form.fieldLabels.admissionNo"),
                                            "show_student_name": t("certificate.studentIdCard.form.fieldLabels.studentName"),
                                            "show_class": t("certificate.studentIdCard.form.fieldLabels.class"),
                                            "show_father_name": t("certificate.studentIdCard.form.fieldLabels.fatherName"),
                                            "show_mother_name": t("certificate.studentIdCard.form.fieldLabels.motherName"),
                                            "show_student_address": t("certificate.studentIdCard.form.fieldLabels.studentAddress"),
                                            "show_phone": t("certificate.studentIdCard.form.fieldLabels.phone"),
                                            "show_date_of_birth": t("certificate.studentIdCard.form.fieldLabels.dateOfBirth"),
                                            "show_blood_group": t("certificate.studentIdCard.form.fieldLabels.bloodGroup"),
                                            "show_roll_no": t("certificate.studentIdCard.form.fieldLabels.rollNo"),
                                            "show_house": t("certificate.studentIdCard.form.fieldLabels.house"),
                                            "show_barcode_qr": t("certificate.studentIdCard.form.fieldLabels.barcodeQr")
                                        };
                                        return fieldMap[field] || field.replace("show_", "").replace("_", " ");
                                    };
                                    return (
                                        <div key={field} className="flex items-center">
                                            <input
                                                type="checkbox"
                                                name={field}
                                                checked={formData[field as keyof typeof formData] as boolean}
                                                onChange={handleChange}
                                                className="mr-2"
                                            />
                                            <label className="text-sm capitalize">{getFieldLabel(field)}</label>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                        <div className="flex justify-end mt-6">
                            <Button
                                text={id ? t("certificate.studentIdCard.form.buttons.update") : t("certificate.studentIdCard.form.buttons.save")}
                                onClick={handleSubmit}
                                className="px-3 py-1.5 bg-[#4E99AD] text-white rounded"
                                disabled={loading || ((id && !hasChanges()) as boolean) || !formData.name || !formData.school_name || !formData.school_address}
                            />
                            <Button
                                text={id && !hasChanges() ? t("certificate.studentIdCard.form.buttons.back") : t("certificate.studentIdCard.form.buttons.cancel")}
                                onClick={() => router.push("/school-admin/certificate/student-Id-card")}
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
