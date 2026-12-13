"use client";
import React, { useState, useEffect, useMemo } from "react";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { z } from "zod";
import { FiEye } from "react-icons/fi";
import toast from "react-hot-toast";
import { useCurrencyStore } from "@/lib/store/currencyStore";
import { useTranslation } from "react-i18next";

const expenseSchema = z.object({
  expenseHead: z.string().min(1, "Expense Head is required"),
  name: z.string().min(1, "Name is required").pipe(z.string().regex(/^[A-Za-z ]+$/, "Name must only contain letters and spaces")),
  invoiceNumber: z.string().regex(/^[A-Za-z0-9-]*$/, "Invoice Number must be alphanumeric").optional(),
  date: z.string().min(1, "Date is required").pipe(z.string().regex(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/, "Date must be in YYYY-MM-DD format")),
  amount: z.string().min(1, "Amount is required").pipe(z.string().regex(/^\d+(\.\d{1,2})?$/, "Amount must be a positive number")),
  description: z.string().optional(),
});

export interface ExpenseFormProps {
  mode: "add" | "edit";
  initialValues?: any;
  expenseHeads: { id: number; name: string }[];
  loading: boolean;
  onSubmit: (form: any) => Promise<void>;
  onCancel?: () => void;
  header?: React.ReactNode;
}

const defaultForm = {
  expenseHead: "",
  name: "",
  invoiceNumber: "",
  date: "",
  amount: "",
  documents: [] as { id?: number; file?: File | null; previewUrl: string | null; filename: string; description: string; base64?: string }[],
  description: "",
};

const InlineModal = ({ isOpen, onClose, title, children, size = "md" }: { isOpen: boolean; onClose: () => void; title?: string; children: React.ReactNode; size?: "sm" | "md" | "lg" | "xl" | "4xl" | "full" }) => {
  const { t } = useTranslation();
  if (!isOpen) return null;
  const sizeClasses = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
    "4xl": "max-w-4xl",
    full: "max-w-full",
    default: "max-w-md",
  };
  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50 z-[1000]" onClick={onClose} aria-hidden="true" />
      <div
        className={`relative z-[1010] w-full p-4 bg-white rounded-lg shadow-lg ${sizeClasses[size] || sizeClasses.default}`}
        style={{ maxHeight: "95vh", overflowY: "auto" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          {title && <h2 className="text-xl font-semibold text-gray-800">{title}</h2>}
          <button
            className="absolute right-4 top-4 bg-gray-200 rounded-full p-1 hover:bg-gray-300"
            onClick={onClose}
            aria-label={t("expenseForm.modals.close")}
            type="button"
          >
            <span aria-hidden="true">&times;</span>
          </button>
        </div>
        <div className="flex flex-col overflow-y-auto max-h-[calc(95vh-8rem)] min-h-[200px]">{children}</div>
      </div>
    </div>
  );
};

const ExpenseForm: React.FC<ExpenseFormProps> = ({
  mode,
  initialValues,
  expenseHeads,
  loading,
  onSubmit,
  onCancel,
  header,
}) => {
  const { t } = useTranslation();
  const [form, setForm] = useState({ ...defaultForm, ...(initialValues || {}) });
  const [formErrors, setFormErrors] = useState({
    expenseHead: "",
    name: "",
    invoiceNumber: "",
    date: "",
    amount: "",
    description: "",
  });
  const [initialForm, setInitialForm] = useState({ ...defaultForm, ...(initialValues || {}) });
  const [deletedDocumentIds, setDeletedDocumentIds] = useState<number[]>([]);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";

  const getMimeTypeFromFilename = (filename: string): string => {
    const ext = filename.split(".").pop()?.toLowerCase() || "";
    if (["jpg", "jpeg", "png", "gif", "bmp", "webp"].includes(ext)) return `image/${ext === "jpg" ? "jpeg" : ext}`;
    if (ext === "pdf") return "application/pdf";
    return "application/octet-stream";
  };

  useEffect(() => {
    console.log("ExpenseForm initialValues:", initialValues);
    if (initialValues?.documents) {
      const documents = Array.isArray(initialValues.documents) ? initialValues.documents.map((doc: any) => {
        const mimeType = getMimeTypeFromFilename(doc.filename || `document-${doc.id || Date.now()}`);
        const base64 = doc.base64 || null;
        const previewUrl = base64 ? `data:${mimeType};base64,${base64}` : null;
        console.log("Processed document:", { id: doc.id, filename: doc.filename, base64, previewUrl });
        return {
          id: doc.id,
          file: null,
          previewUrl,
          filename: doc.filename || `document-${doc.id || Date.now()}`,
          description: doc.description || "",
          base64,
        };
      }) : [];
     
      const updatedForm = {
        ...defaultForm,
        ...initialValues,
        documents,
      };
      console.log("ExpenseForm updatedForm:", updatedForm);
      setForm(updatedForm);
      setInitialForm(updatedForm);
      setDeletedDocumentIds([]);
    }
  }, [initialValues]);

  const isDirty = useMemo(() => {
    if (mode !== "edit") return false;
    return (
      form.expenseHead !== initialForm.expenseHead ||
      form.name !== initialForm.name ||
      form.invoiceNumber !== initialForm.invoiceNumber ||
      form.date !== initialForm.date ||
      form.amount !== initialForm.amount ||
      form.description !== initialForm.description ||
      JSON.stringify(form.documents) !== JSON.stringify(initialForm.documents) ||
      deletedDocumentIds.length > 0
    );
  }, [form, initialForm, mode, deletedDocumentIds]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === "file") {
      const fileInput = e.target as HTMLInputElement;
      const files = fileInput.files;
      if (files) {
        const newFiles = Array.from<File>(files).map((file) => ({
          file,
          previewUrl: URL.createObjectURL(file),
          filename: file.name,
          description: "",
          base64: null,
        }));
        setForm((prev: typeof defaultForm) => ({
          ...prev,
          documents: [...(prev.documents || []), ...newFiles],
        }));
      }
    } else if (name.startsWith("documentDescription_")) {
      const index = parseInt(name.split("_")[1], 10);
      setForm((prev: typeof defaultForm) => ({
        ...prev,
        documents: prev.documents.map((doc: any, i: number) => (i === index ? { ...doc, description: value } : doc)),
      }));
    } else {
      setForm((prev: typeof defaultForm) => ({ ...prev, [name]: value }));
    }
  };

  const handleRemoveDocument = (index: number) => {
    setForm((prev: any) => {
      const removedDoc = prev.documents[index];
      if (removedDoc.id) {
        setDeletedDocumentIds((prevIds) => {
          console.log("Adding to deletedDocumentIds:", removedDoc.id);
          return [...prevIds, removedDoc.id];
        });
      }
      if (removedDoc.previewUrl && removedDoc.file) {
        URL.revokeObjectURL(removedDoc.previewUrl);
      }
      return {
        ...prev,
        documents: prev.documents.filter((_: any, i: number) => i !== index),
      };
    });
  };

  useEffect(() => {
    return () => {
      form.documents?.forEach((doc: any) => {
        if (doc.previewUrl && doc.file) URL.revokeObjectURL(doc.previewUrl);
      });
    };
  }, [form.documents]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = expenseSchema.safeParse(form);
    if (!result.success) {
      const errors: any = {};
      result.error.errors.forEach((err) => {
        if (err.path[0]) {
          const key = err.path[0] as keyof typeof formErrors;
          errors[key] = t(`expenseForm.validation.${key}Required`) || 
                        t(`expenseForm.validation.${key}Format`) || 
                        t(`expenseForm.validation.${key}LettersOnly`) || 
                        t(`expenseForm.validation.${key}Alphanumeric`) || 
                        t(`expenseForm.validation.${key}Positive`) || 
                        err.message;
        }
      });
      setFormErrors(errors);
      return;
    }
    setFormErrors({
      expenseHead: "",
      name: "",
      invoiceNumber: "",
      date: "",
      amount: "",
      description: "",
    });
    try {
      const payload = {
        ...form,
        documents: form.documents.map((doc: any) => ({
          id: doc.id,
          file: doc.file,
          filename: doc.filename,
          description: doc.description,
          base64: doc.base64,
        })),
        deletedDocumentIds,
      };
      console.log("Submitting payload:", payload);
      await onSubmit(payload);
      if (mode !== "add") {
        setInitialForm({ ...form });
        setDeletedDocumentIds([]);
      }
    } catch (err: any) {
      // if (err.message && err.message.includes("Invoice number must be unique")) {
      // setFormErrors((prev) => ({ ...prev, invoiceNumber: "Invoice number must be unique." }));
      // }
      // toast.error(err.message || (mode === "add" ? "Failed to create expense" : "Failed to update expense"));
    }
  };

  const handleCancelOrBack = () => {
    if (mode === "edit" && isDirty) {
      setForm({ ...initialForm });
      setDeletedDocumentIds([]);
    } else if (onCancel) {
      onCancel();
    }
  };

  return (
    <div className="w-full min-h-screen">
      {header}
      <div className="w-full max-w-6xl mx-auto bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-800 mb-1">
                {t("expenseForm.labels.expenseHead")} <span className="text-red-500">*</span>
              </label>
              <select
                name="expenseHead"
                value={form.expenseHead}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="">{t("expenseForm.placeholders.select")}</option>
                {expenseHeads.map((head) => (
                  <option key={head.id} value={head.id}>
                    {head.name}
                  </option>
                ))}
              </select>
              {formErrors.expenseHead && <div className="text-red-500 text-xs mt-1">{formErrors.expenseHead}</div>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-800 mb-1">
                {t("expenseForm.labels.name")} <span className="text-red-500">*</span>
              </label>
              <Input
                name="name"
                value={form.name}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              />
              {formErrors.name && <div className="text-red-500 text-xs mt-1">{formErrors.name}</div>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-800 mb-1">{t("expenseForm.labels.invoiceNumber")}</label>
              <Input
                name="invoiceNumber"
                value={form.invoiceNumber}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              />
              {formErrors.invoiceNumber && <div className="text-red-500 text-xs mt-1">{formErrors.invoiceNumber}</div>}
            </div>
            <div className="md:col-span-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-800 mb-1">
                    {t("expenseForm.labels.date")} <span className="text-red-500">*</span>
                  </label>
                  <Input
                    name="date"
                    type="date"
                    value={form.date}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                  {formErrors.date && <div className="text-red-500 text-xs mt-1">{formErrors.date}</div>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-800 mb-1">
                    {t("expenseForm.labels.amount")} ({currencySymbol}) <span className="text-red-500">*</span>
                  </label>
                  <Input
                    name="amount"
                    type="number"
                    value={form.amount}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                  {formErrors.amount && <div className="text-red-500 text-xs mt-1">{formErrors.amount}</div>}
                </div>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-800 mb-1">{t("expenseForm.labels.description")}</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
            {formErrors.description && <div className="text-red-500 text-xs mt-1">{formErrors.description}</div>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-800 mb-1">{t("expenseForm.labels.attachDocuments")}</label>
            <div className="w-full border-2 border-dashed border-gray-300 rounded-md flex flex-col items-center justify-center py-6 text-gray-500 cursor-pointer relative">
              <span className="mb-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 inline-block" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4a1 1 0 011-1h8a1 1 0 011 1v12m-4 4h-4a1 1 0 01-1-1v-4a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1z" />
                </svg>
              </span>
              <span>Drag and drop files here or</span>
              <label htmlFor="expense-upload-input" className="inline-block cursor-pointer px-4 py-1.5 bg-[#4E99AD] text-white text-xs font-semibold rounded-md hover:bg-blue-800 transition mt-2">
                {mode === "edit" ? t("expenseForm.buttons.addDocuments") : t("expenseForm.buttons.chooseFiles")}
              </label>
              <input id="expense-upload-input" name="documents" type="file" multiple onChange={handleChange} className="opacity-0 absolute inset-0 w-full h-full cursor-pointer" />
            </div>
            <div className="mt-4">
              <h4 className="text-sm font-medium text-gray-800 mb-2">{t("expenseForm.documents.uploaded")}</h4>
              {form.documents?.length > 0 ? (
                <ul className="space-y-2">
                  {form.documents.map((doc: any, index: number) => {
                    console.log("Rendering document:", { index, doc });
                    return (
                      <li key={doc.id ? `doc-${doc.id}` : `new-${index}`} className="flex flex-col bg-gray-50 p-2 rounded-md">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-700 truncate max-w-[70%]">{doc.filename}</span>
                          <div className="flex gap-2">
                            {doc.previewUrl && (
                              <button
                                type="button"
                                title={t("expenseForm.documents.previewTitle")}
                                onClick={() => {
                                  setPreviewIndex(index);
                                  setPreviewModalOpen(true);
                                }}
                                className="p-1 hover:bg-gray-200 rounded"
                              >
                                <FiEye size={18} />
                              </button>
                            )}
                            <button
                              type="button"
                              title="Remove file"
                              onClick={() => handleRemoveDocument(index)}
                              className="p-1 hover:bg-red-100 rounded text-red-600"
                            >
                              &times;
                            </button>
                          </div>
                        </div>
                        <div className="mt-1">
                          <label className="block text-xs font-medium text-gray-600">{t("expenseForm.labels.description")}</label>
                          <Input
                            name={`documentDescription_${index}`}
                            value={doc.description || ""}
                            onChange={handleChange}
                            placeholder={t("expenseForm.placeholders.enterDescription")}
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md"
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="text-sm text-gray-500">
                  {mode === "edit" ? t("expenseForm.documents.noDocumentsEdit") : t("expenseForm.documents.noDocumentsAdd")}
                </div>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              text={mode === "add" ? t("expenseForm.buttons.back") : mode === "edit" && isDirty ? t("expenseForm.buttons.cancel") : t("expenseForm.buttons.back")}
              onClick={handleCancelOrBack}
              className="bg-gray-400 hover:bg-gray-500 text-white px-4 py-1.5 rounded-md"
              disabled={loading}
            />
            <Button
              type="submit"
              text={loading ? t("expenseForm.buttons.saving") : t("expenseForm.buttons.save")}
              disabled={loading}
              className="bg-[#4E99AD] hover:bg-[#4E99AD] text-white px-4 py-1.5 rounded-md"
            />
          </div>
        </form>
      </div>
      <InlineModal
        isOpen={previewModalOpen}
        onClose={() => {
          setPreviewModalOpen(false);
          setPreviewIndex(null);
        }}
        title={t("expenseForm.documents.previewTitle")}
        size="4xl"
      >
        <div className="flex flex-col items-center justify-center min-h-[200px] max-h-[calc(95vh-8rem)]">
          {(() => {
            if (previewIndex === null) return <span>{t("expenseForm.documents.noPreview")}</span>;
            const doc = form.documents[previewIndex];
            if (!doc || !doc.previewUrl) return <span>{t("expenseForm.documents.noPreview")}</span>;
            const ext = doc.filename.split(".").pop()?.toLowerCase() || "";
            const isImage = ["jpg", "jpeg", "png", "gif", "bmp", "webp"].includes(ext);
            const isPdf = ext === "pdf";
            console.log("Preview document:", { doc, previewUrl: doc.previewUrl, isImage, isPdf });
            if (isImage) {
              return <img src={doc.previewUrl} alt={doc.filename} className="max-w-full max-h-[calc(95vh-8rem)] mx-auto" />;
            } else if (isPdf) {
              return <iframe src={doc.previewUrl} title={doc.filename} className="w-full min-h-[400px] h-[calc(95vh-8rem)] border rounded" />;
            } else {
              return (
                <a href={doc.previewUrl} download={doc.filename} className="text-blue-800 underline">
                  {t("expenseForm.documents.download")} ({doc.filename})
                </a>
              );
            }
          })()}
        </div>
      </InlineModal>
    </div>
  );
};

export default ExpenseForm;