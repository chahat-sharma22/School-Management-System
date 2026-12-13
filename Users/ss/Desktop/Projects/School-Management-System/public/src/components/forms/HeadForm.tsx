"use client";

import React, { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/forms/FormField";
import { useRouter, useParams } from "next/navigation";
import { z } from 'zod';
import toast from 'react-hot-toast';
import { fetchIncomeHeads, createIncomeHead, updateIncomeHead } from '@/lib/api/income';
import { fetchExpenseHeads, createExpenseHead, updateExpenseHead } from '@/lib/api/expense-head';

interface HeadFormProps {
  type: 'income' | 'expense';
  title: string;
  idParamName?: string; // default: 'id'
  labels?: {
    name?: string;
    description?: string;
    addButton?: string;
    editButton?: string;
  };
}

const incomeHeadSchema = z.object({
  name: z.string().min(1, 'Income Head is required').pipe(z.string().regex(/^[A-Za-z ]+$/, 'Income Head must only contain letters and spaces')),
  description: z.string().optional(),
});
const expenseHeadSchema = z.object({
  name: z.string().min(1, 'Expense Head is required').pipe(z.string().regex(/^[A-Za-z ]+$/, 'Expense Head must only contain letters and spaces')),
  description: z.string().optional(),
});

const HeadForm: React.FC<HeadFormProps> = ({
  type,
  title,
  idParamName = 'id',
  labels = {},
}) => {
  const [form, setForm] = useState({ name: "", description: "" });
  const [loading, setLoading] = useState(false);
  const [formErrors, setFormErrors] = useState<{ name?: string; description?: string }>({});
  const [isEdit, setIsEdit] = useState(false);
  const router = useRouter();
  const params = useParams();
  const id = params?.[idParamName];
  const [initialForm, setInitialForm] = useState({ name: "", description: "" });

  // Select correct API functions
  const fetchHeads = type === 'income' ? fetchIncomeHeads : fetchExpenseHeads;
  const createHead = type === 'income' ? createIncomeHead : createExpenseHead;
  const updateHead = type === 'income' ? updateIncomeHead : updateExpenseHead;
  // Select correct schema
  const schema = type === 'income' ? incomeHeadSchema : expenseHeadSchema;
  const listRoute = type === 'income' ? '/school-admin/income/income-head' : '/school-admin/expenses/expense-head';

  useEffect(() => {
    if (id) {
      setIsEdit(true);
      setLoading(true);
      fetchHeads()
        .then((data) => {
          const found = data.find((h: any) => String(h.id) === String(id));
          if (found) {
            setForm({ name: found.name, description: found.description ?? "" });
            setInitialForm({ name: found.name, description: found.description ?? "" });
          } else {
            toast.error(`${title} not found`);
            router.push(listRoute);
          }
        })
        .catch(() => {
          toast.error(`Failed to fetch ${title.toLowerCase()}`);
          router.push(listRoute);
        })
        .finally(() => setLoading(false));
    } else {
      setInitialForm({ name: "", description: "" });
    }
  }, [id, fetchHeads, router, title, listRoute]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Zod validation
    const result = schema.safeParse(form);
    if (!result.success) {
      const errors: any = {};
      result.error.errors.forEach((err: any) => {
        if (err.path[0]) errors[err.path[0]] = err.message;
      });
      setFormErrors(errors);
      return;
    }
    setFormErrors({});
    setLoading(true);
    try {
      const payload = { name: form.name, description: form.description ?? "" };
      if (isEdit && id) {
        await updateHead(Number(id), payload);
        toast.success(`${title} updated successfully`);
      } else {
        await createHead(payload);
        toast.success(`${title} added successfully`);
      }
      router.push(listRoute);
    } catch (err: any) {
      toast.error(err.message || (isEdit ? `Failed to update ${title.toLowerCase()}` : `Failed to add ${title.toLowerCase()}`));
    } finally {
      setLoading(false);
    }
  };

  const isDirty = form.name !== initialForm.name || form.description !== initialForm.description;

  const handleCancel = () => {
    if (isEdit && isDirty) {
      setForm(initialForm);
    } else {
      router.push(listRoute);
    }
  };

  return (
    <div className="flex justify-center w-full min-h-screen items-start bg-gray-50 py-8">
      <div className="w-full max-w-4xl">
        <Card title={<span className="text-lg font-semibold">{isEdit ? `Edit ${title}` : `Add ${title}`}</span>} className="w-full">
          {loading ? (
            <div className="flex justify-center items-center py-12"><span className="text-gray-500">Loading...</span></div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 w-full">
              <FormField label={labels.name || `${title} Name`} error={formErrors.name} required>
                <Input name="name" value={form.name} onChange={handleChange} className="w-full" />
              </FormField>
              <FormField label={labels.description || "Description"} error={formErrors.description}>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  className="w-full border border-gray-300 rounded px-3 py-2"
                  rows={3}
                />
              </FormField>
              <div className="flex gap-4">
                <Button type="submit" className="w-24" disabled={loading || !isDirty}>{loading ? "Saving..." : isEdit ? (labels.editButton || "Save") : (labels.addButton || "Add")}</Button>
                <Button type="button" className="w-24 bg-gray-200 text-gray-700" onClick={handleCancel}>{isEdit && isDirty ? "Cancel" : "Back"}</Button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
};

export default HeadForm; 