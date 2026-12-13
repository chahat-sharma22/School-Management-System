"use client";

import React, { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { createIncomeHead, updateIncomeHead, fetchIncomeHeads } from "@/lib/api/income";
import { useRouter, useParams } from "next/navigation";
import toast from 'react-hot-toast';
import { z } from 'zod';

const incomeHeadSchema = z.object({
  name: z.string().min(1, 'Income Head is required').pipe(z.string().regex(/^[A-Za-z ]+$/, 'Income Head must only contain letters and spaces')),
  description: z.string().optional(),
});

const IncomeHeadForm = () => {
  const [form, setForm] = useState({ name: "", description: "" });
  const [loading, setLoading] = useState(false);
  const [formErrors, setFormErrors] = useState({ name: '', description: '' });
  const [isEdit, setIsEdit] = useState(false);
  const router = useRouter();
  const params = useParams();
  const id = params?.id;

  useEffect(() => {
    if (id) {
      setIsEdit(true);
      setLoading(true);
      fetchIncomeHeads()
        .then((data) => {
          const found = data.result?.find((h: any) => String(h.id) === String(id));
          if (found) {
            setForm({ name: found.name, description: found.description || "" });
          } else {
            toast.error("Income head not found");
            router.push("/school-admin/income/income-head");
          }
        })
        .catch(() => {
          toast.error("Failed to fetch income head");
          router.push("/school-admin/income/income-head");
        })
        .finally(() => setLoading(false));
    }
  }, [id, router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Zod validation
    const result = incomeHeadSchema.safeParse(form);
    if (!result.success) {
      const errors: any = {};
      result.error.errors.forEach((err) => {
        if (err.path[0]) errors[err.path[0]] = err.message;
      });
      setFormErrors(errors);
      return;
    }
    setFormErrors({ name: '', description: '' });
    setLoading(true);
    try {
      if (isEdit && id) {
        await updateIncomeHead(Number(id), { name: form.name, description: form.description });
        toast.success("Income head updated successfully");
      } else {
        await createIncomeHead({ name: form.name, description: form.description });
        toast.success("Income head added successfully");
      }
      router.push("/school-admin/income/income-head");
    } catch (err: any) {
      toast.error(err.message || (isEdit ? "Failed to update income head" : "Failed to add income head"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex justify-center w-full min-h-screen items-start bg-gray-50 py-8">
      <div className="w-full max-w-4xl">
        <Card title={<span className="text-lg font-semibold">{isEdit ? 'Edit Income Head' : 'Add Income Head'}</span>} className="w-full">
          {loading ? (
            <div className="flex justify-center items-center py-12"><span className="text-gray-500">Loading...</span></div>
          ) : (
          <form onSubmit={handleSubmit} className="space-y-4 w-full">
            <div className="w-full">
              <label className="block text-sm font-medium text-gray-700 mb-1">Income Head <span className="text-red-500">*</span></label>
              <Input name="name" value={form.name} onChange={handleChange} className="w-full" />
              {formErrors.name && <div className="text-red-500 text-xs mt-1">{formErrors.name}</div>}
            </div>
            <div className="w-full">
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded px-3 py-2"
                rows={3}
              />
            </div>
            <Button type="submit" className="w-24 bg-[#4E99AD]" disabled={loading}>{loading ? "Saving..." : isEdit ? "Save" : "Add"}</Button>
          </form>
          )}
        </Card>
      </div>
    </div>
  );
};

export default IncomeHeadForm; 