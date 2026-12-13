"use client";

import React from "react";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Flex from "@/components/ui/Flex";
import { useTranslation } from "react-i18next";

type LeaveFormState = {
  role: string;
  staff_name: number;
  apply_date: string;
  leave_type: number;
  leave_from: string;
  leave_to: string;
  reason: string;
  note: string;
  document: File | null;
  document_filename: string | null;
  document_base64?: string;
};

type Errors = {
  role?: string;
  staff_name?: string;
  apply_date?: string;
  leave_type?: string;
  leave_from?: string;
  leave_to?: string;
  reason?: string;
};

type Props = {
  isParentOrStudent: boolean;
  form: LeaveFormState;
  errors: Errors;
  handleFormChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  filteredStaff: Array<{ id: number; first_name: string; last_name: string }>;
  leaveTypes: Array<{ id: number; name: string }>;
  hasExistingAttachment?: boolean;
  existingAttachmentFilename?: string | null;
};

export default function LeaveForm({ isParentOrStudent, form, errors, handleFormChange, filteredStaff, leaveTypes, hasExistingAttachment, existingAttachmentFilename }: Props) {
  const { t } = useTranslation();
  return (
    <>
      {/* Role and Staff selection (currently not visible in original UI; keep commented to preserve behavior) */}
      {/*
      <Flex gap={4}>
        <FormField label="Role" className="flex-1">
          <select
            name="role"
            value={form.role}
            onChange={handleFormChange}
            className={`w-full border rounded p-2 ${errors.role ? 'border-red-500' : ''}`}
          >
            {roles.length > 0 ? (
              roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))
            ) : (
              <option value="" disabled>No roles available</option>
            )}
          </select>
          {errors.role && <span className="text-red-500 text-sm mt-1">{errors.role}</span>}
        </FormField>
        <FormField label="Staff Name" className="flex-1">
          <select
            name="staff_name"
            value={form.staff_name}
            onChange={handleFormChange}
            className={`w-full border rounded p-2 ${errors.staff_name ? 'border-red-500' : ''}`}
          >
            {filteredStaff.length > 0 ? (
              filteredStaff.map((s) => (
                <option key={s.id} value={s.id}>{`${s.first_name} ${s.last_name}`.trim()}</option>
              ))
            ) : (
              <option value="" disabled>No staff available</option>
            )}
          </select>
          {errors.staff_name && <span className="text-red-500 text-sm mt-1">{errors.staff_name}</span>}
        </FormField>
      </Flex>
      */}

      {isParentOrStudent ? (
        <>
          <FormField label={t('humanResource.applyLeave.form.applyDate')} className="flex-1">
            <Input type="date" name="apply_date" value={form.apply_date} onChange={handleFormChange} className={errors.apply_date ? "border-red-500" : ""} />
            {errors.apply_date && <span className="text-red-500 text-sm mt-1">{errors.apply_date}</span>}
          </FormField>
          <Flex gap={4}>
            <FormField label={t('humanResource.applyLeave.form.fromDate')} className="flex-1">
              <Input type="date" name="leave_from" value={form.leave_from} onChange={handleFormChange} className={errors.leave_from ? "border-red-500" : ""} />
              {errors.leave_from && <span className="text-red-500 text-sm mt-1">{errors.leave_from}</span>}
            </FormField>
            <FormField label={t('humanResource.applyLeave.form.toDate')} className="flex-1">
              <Input type="date" name="leave_to" value={form.leave_to} onChange={handleFormChange} className={errors.leave_to ? "border-red-500" : ""} />
              {errors.leave_to && <span className="text-red-500 text-sm mt-1">{errors.leave_to}</span>}
            </FormField>
          </Flex>
          <FormField label={t('humanResource.applyLeave.form.reason')}>
            <textarea name="reason" value={form.reason} onChange={(e) => handleFormChange(e as any)} className={`w-full border rounded p-2 ${errors.reason ? "border-red-500" : ""}`} rows={3} />
            {errors.reason && <span className="text-red-500 text-sm mt-1">{errors.reason}</span>}
          </FormField>
          <FormField label={hasExistingAttachment ? t('humanResource.applyLeave.form.updateFile') : t('humanResource.applyLeave.form.attachDocument')}>
            <div className="space-y-2">
              <Input type="file" name="document" onChange={handleFormChange} accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" />
              {form.document_filename && (
                <div className="flex items-center gap-2 text-sm text-green-600">
                  <span>✓</span>
                  <span>{form.document_filename}</span>
                  <span className="text-gray-500">({form.document ? Math.round(form.document.size / 1024) : 0} KB)</span>
                </div>
              )}
              {!form.document_filename && hasExistingAttachment && existingAttachmentFilename && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <span>{t('humanResource.applyLeave.form.current')}</span>
                  <span className="truncate max-w-[240px]" title={existingAttachmentFilename}>{existingAttachmentFilename}</span>
                </div>
              )}
            </div>
          </FormField>
        </>
      ) : (
        <>
          <Flex gap={4}>
            <FormField label={t('humanResource.applyLeave.form.applyDate')} className="flex-1">
              <Input type="date" name="apply_date" value={form.apply_date} onChange={handleFormChange} className={errors.apply_date ? "border-red-500" : ""} />
              {errors.apply_date && <span className="text-red-500 text-sm mt-1">{errors.apply_date}</span>}
            </FormField>
            <FormField label={t('humanResource.applyLeave.form.leaveType')} className="flex-1">
              <select name="leave_type" value={form.leave_type} onChange={handleFormChange} className={`w-full border rounded p-2 ${errors.leave_type ? "border-red-500" : ""}`}>
                {leaveTypes.length > 0 ? (
                  leaveTypes.map((l) => (
                    <option key={l.id} value={l.id}>{l.name}</option>
                  ))
                ) : (
                  <option value="" disabled>{t('humanResource.applyLeave.form.noLeaveTypes')}</option>
                )}
              </select>
              {errors.leave_type && <span className="text-red-500 text-sm mt-1">{errors.leave_type}</span>}
            </FormField>
          </Flex>
          <Flex gap={4}>
            <FormField label={t('humanResource.applyLeave.form.leaveFrom')} className="flex-1">
              <Input type="date" name="leave_from" value={form.leave_from} onChange={handleFormChange} className={errors.leave_from ? "border-red-500" : ""} />
              {errors.leave_from && <span className="text-red-500 text-sm mt-1">{errors.leave_from}</span>}
            </FormField>
            <FormField label={t('humanResource.applyLeave.form.leaveTo')} className="flex-1">
              <Input type="date" name="leave_to" value={form.leave_to} onChange={handleFormChange} className={errors.leave_to ? "border-red-500" : ""} />
              {errors.leave_to && <span className="text-red-500 text-sm mt-1">{errors.leave_to}</span>}
            </FormField>
          </Flex>
          <FormField label={t('humanResource.applyLeave.form.reason')}>
            <Input name="reason" value={form.reason} onChange={handleFormChange} className={errors.reason ? "border-red-500" : ""} />
            {errors.reason && <span className="text-red-500 text-sm mt-1">{errors.reason}</span>}
          </FormField>
          <FormField label={t('humanResource.applyLeave.form.note')}>
            <Input name="note" value={form.note} onChange={handleFormChange} />
          </FormField>
          <FormField label={hasExistingAttachment ? t('humanResource.applyLeave.form.updateFile') : t('humanResource.applyLeave.form.documentOptional')}>
            <div className="space-y-2">
              <Input type="file" name="document" onChange={handleFormChange} accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" />
              {form.document_filename && (
                <div className="flex items-center gap-2 text-sm text-green-600">
                  <span>✓</span>
                  <span>{form.document_filename}</span>
                  <span className="text-gray-500">({form.document ? Math.round(form.document.size / 1024) : 0} KB)</span>
                </div>
              )}
              {!form.document_filename && hasExistingAttachment && existingAttachmentFilename && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <span>{t('humanResource.applyLeave.form.current')}</span>
                  <span className="truncate max-w-[240px]" title={existingAttachmentFilename}>{existingAttachmentFilename}</span>
                </div>
              )}
            </div>
          </FormField>
        </>
      )}
    </>
  );
}


