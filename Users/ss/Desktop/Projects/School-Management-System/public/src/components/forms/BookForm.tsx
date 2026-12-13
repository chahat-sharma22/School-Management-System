"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import FormInput from "@/shared/core/FormInput";
import { z } from "zod";
import toast from "react-hot-toast";
import { useCurrencyStore } from "@/lib/store/currencyStore";
import { useTranslation } from "react-i18next";

const bookSchema = z.object({
  book_title: z.string().min(1, "Book Title is required"),
  book_number: z.string().regex(/^[A-Za-z0-9-]*$/, "Book Number must be alphanumeric or empty").optional(),
  isbn_number: z.string().optional(),
  author: z.string().regex(/^[A-Za-z\s,.]*$/, "Author must only contain letters, spaces, commas, periods, or empty").optional(),
  publisher: z.string().optional(),
  subject: z.string().optional(),
  rack_number: z.string().optional(),
  quantity: z.string().min(1, "Quantity is required").regex(/^\d*$/, "Quantity must be a positive integer or empty"),
  book_price: z.string().regex(/^\d*(\.\d{1,2})?$/, "Book Price must be a positive number or empty").optional(),
  post_date: z.string().regex(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$|^$/, "Post Date must be in YYYY-MM-DD format or empty").optional(),
  description: z.string().optional(),
});

export interface BookFormProps {
  mode: "add" | "edit";
  initialValues?: any;
  loading: boolean;
  onSubmit: (form: any) => Promise<void>;
  onCancel?: () => void;
  header?: React.ReactNode;
}

const defaultForm = {
  book_title: "",
  book_number: "",
  isbn_number: "",
  author: "",
  publisher: "",
  subject: "",
  rack_number: "",
  quantity: "",
  book_price: "",
  post_date: "",
  description: "",
};

const BookForm: React.FC<BookFormProps> = ({ mode, initialValues, loading, onSubmit, onCancel, header }) => {
  const { t } = useTranslation();
  const [form, setForm] = useState({ ...defaultForm, ...(initialValues || {}) });
  const [formErrors, setFormErrors] = useState({
    book_title: "",
    book_number: "",
    isbn_number: "",
    author: "",
    publisher: "",
    subject: "",
    rack_number: "",
    quantity: "",
    book_price: "",
    post_date: "",
    description: "",
  });
  const [initialForm, setInitialForm] = useState({ ...defaultForm, ...(initialValues || {}) });
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";

  useEffect(() => {
    console.log("Initial values received:", initialValues);
    const updatedForm = {
      ...defaultForm,
      ...(initialValues || {}),
    };
    setForm(updatedForm);
    setInitialForm(updatedForm);
  }, [initialValues]);

  const isDirty = useMemo(() => {
    if (mode !== "edit") return false;
    return (
      form.book_title !== initialForm.book_title ||
      form.book_number !== initialForm.book_number ||
      form.isbn_number !== initialForm.isbn_number ||
      form.author !== initialForm.author ||
      form.publisher !== initialForm.publisher ||
      form.subject !== initialForm.subject ||
      form.rack_number !== initialForm.rack_number ||
      form.quantity !== initialForm.quantity ||
      form.book_price !== initialForm.book_price ||
      form.post_date !== initialForm.post_date ||
      form.description !== initialForm.description
    );
  }, [form, initialForm, mode]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement> | { target: { name: string; value: any } }) => {
    const { name, value } = e.target;
    setForm((prev: typeof defaultForm) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = bookSchema.safeParse(form);
    if (!result.success) {
      const errors: any = {};
      result.error.errors.forEach((err) => {
        if (err.path[0]) errors[err.path[0]] = err.message;
      });
      setFormErrors(errors);
      return;
    }
    setFormErrors({
      book_title: "",
      book_number: "",
      isbn_number: "",
      author: "",
      publisher: "",
      subject: "",
      rack_number: "",
      quantity: "",
      book_price: "",
      post_date: "",
      description: "",
    });
    try {
      const payload = { ...form };
      await onSubmit(payload);
      if (mode !== "edit") {
        setForm({ ...defaultForm });
        setInitialForm({ ...defaultForm });
      }
    } catch (err: any) {
      toast.error(err.message || (mode === "add" ? t("Library.book.Failed to create book" ): t("Library.book.Failed to update book")));
    }
  };

  const handleCancelOrBack = () => {
    if (mode === "edit" && isDirty) {
      setForm({ ...initialForm });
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
                {t("Library.book.Book Title")} <span className="text-red-500">*</span>
              </label>
              <Input
                name="book_title"
                value={form.book_title}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                required
              />
              {formErrors.book_title && <div className="text-red-500 text-xs mt-1">{formErrors.book_title}</div>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-800 mb-1">
                {t("Library.book.Book Number")}
              </label>
              <Input
                name="book_number"
                value={form.book_number}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
              />
              {formErrors.book_number && <div className="text-red-500 text-xs mt-1">{formErrors.book_number}</div>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-800 mb-1">
                {t("Library.book.ISBN Number")}
              </label>
              <Input
                name="isbn_number"
                value={form.isbn_number}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
              />
              {formErrors.isbn_number && <div className="text-red-500 text-xs mt-1">{formErrors.isbn_number}</div>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-800 mb-1">
                {t("Library.book.Author")}
              </label>
              <Input
                name="author"
                value={form.author}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
              />
              {formErrors.author && <div className="text-red-500 text-xs mt-1">{formErrors.author}</div>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-800 mb-1">
                {t("Library.book.Publisher")}
              </label>
              <Input
                name="publisher"
                value={form.publisher}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
              />
              {formErrors.publisher && <div className="text-red-500 text-xs mt-1">{formErrors.publisher}</div>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-800 mb-1">
                {t("Library.book.Subject")}
              </label>
              <Input
                name="subject"
                value={form.subject}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
              />
              {formErrors.subject && <div className="text-red-500 text-xs mt-1">{formErrors.subject}</div>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-800 mb-1">
                {t("Library.book.Rack Number")}
              </label>
              <Input
                name="rack_number"
                value={form.rack_number}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
              />
              {formErrors.rack_number && <div className="text-red-500 text-xs mt-1">{formErrors.rack_number}</div>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-800 mb-1">
                {t("Library.book.Quantity")}<span className="text-red-500">*</span>
              </label>
              <Input
                name="quantity"
                type="number"
                value={form.quantity}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
              />
              {formErrors.quantity && <div className="text-red-500 text-xs mt-1">{formErrors.quantity}</div>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-800 mb-1">
                {t("Library.book.Book Price")} ({currencySymbol})
              </label>
              <Input
                name="book_price"
                type="number"
                value={form.book_price}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
              />
              {formErrors.book_price && <div className="text-red-500 text-xs mt-1">{formErrors.book_price}</div>}
            </div>
            <div>
              <FormInput
                label={t("Library.book.Post Date")}
                name="post_date"
                type="date"
                value={form.post_date}
                onChange={(value) => {
                  // Convert Dayjs object to string format YYYY-MM-DD
                  const dateValue = value ? (value as any).format('YYYY-MM-DD') : '';
                  handleChange({ target: { name: 'post_date', value: dateValue } });
                }}
                placeholder={t("Library.book.Select post date")}
                dateFormat="YYYY-MM-DD"
                fullWidth
              />
              {formErrors.post_date && <div className="text-red-500 text-xs mt-1">{formErrors.post_date}</div>}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-800 mb-1">
              {t("Library.book.Description")}
            </label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
            />
            {formErrors.description && <div className="text-red-500 text-xs mt-1">{formErrors.description}</div>}
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              text={mode === "add" ? t("Library.book.Back") : mode === "edit" && isDirty ? t("Library.book.Cancel") : t("Library.book.Back")}
              onClick={handleCancelOrBack}
              className="bg-gray-400 hover:bg-gray-500 text-white px-4 py-1.5 rounded-md"
              disabled={loading}
            />
            <Button
              type="submit"
              text={loading ? t("Library.book.Saving...") : t("Library.book.Save")}
              disabled={loading}
              className="bg-[#4E99AD] hover:bg-[#4E99AD] text-white px-4 py-1.5 rounded-md"
            />
          </div>
        </form>
      </div>
    </div>
  );
};

export default BookForm;