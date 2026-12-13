"use client";

import React, { useEffect, useMemo, useState } from "react";
import Button from "@/components/ui/Button";
import FormInput from "@/shared/core/FormInput";
import { ValidationRules } from "@/shared/lib/utils/constants";
import { listTimeZones } from "timezone-support";
import getSymbolFromCurrency from "currency-symbol-map";
import currencyCodes from "currency-codes";
import ConfirmModal from "@/components/ui/ConfirmModal";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";

export type TenantFormMode = "add" | "edit";

export interface TenantFormValues {
  name: string;
  institution_type: string;
  institution_code: string;
  registration_number: string;
  email: string;
  phone: string;
  alternate_phone: string;
  website: string;
  address: string;
  city: string;
  province: string;
  postal_code: string;
  municipality: string;
  currency: string;
  currency_symbol: string;
  timezone: string;
  session_name: string;
  start_date: string;
  end_date: string;
}

interface Props {
  mode: TenantFormMode;
  initialData?: Partial<TenantFormValues>;
  onSubmit: (data: TenantFormValues | Partial<TenantFormValues>) => Promise<void> | void;
  onCancel: () => void;
}

const INSTITUTION_TYPE_VALUES = ["UNIVERSITY", "COLLEGE", "SCHOOL"] as const;

export default function AddEditTenant({ mode, initialData, onSubmit, onCancel }: Props) {
  const { t: t$ } = useTranslation();
  const institutionTypeOptions = useMemo(
    () =>
      INSTITUTION_TYPE_VALUES.map((value) => ({
        value,
        label: t$(`SuperAdmin.BusinessForm.institutionTypeOptions.${value}`),
      })),
    [t$]
  );
  const [formData, setFormData] = useState<TenantFormValues>({
    name: "",
    institution_type: "UNIVERSITY",
    institution_code: "",
    registration_number: "",
    email: "",
    phone: "",
    alternate_phone: "",
    website: "",
    address: "",
    city: "",
    province: "",
    postal_code: "",
    municipality: "",
    currency: "USD",
    currency_symbol: "$",
    timezone: "",
    session_name: "",
    start_date: "",
    end_date: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFormValid, setIsFormValid] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const timezones = useMemo(() => {
    try {
      return listTimeZones() || [];
    } catch {
      return ["UTC"];
    }
  }, []);

  const currencyOptions: { value: string; label: string }[] = useMemo(() => {
    try {
      const codes: string[] = currencyCodes?.codes?.() || [];
      return codes.map((c: string) => ({ value: c, label: c }));
    } catch {
      return [
        { value: "USD", label: "USD" },
        { value: "EUR", label: "EUR" },
        { value: "GBP", label: "GBP" },
      ];
    }
  }, []);

  const currencySymbolOptions: { value: string; label: string }[] = useMemo(() => {
    const symbols = new Set<string>();
    (currencyOptions || []).forEach((opt) => {
      const sym = getSymbolFromCurrency(opt.value);
      if (sym) symbols.add(sym);
    });
    if (symbols.size === 0) symbols.add("$");
    return Array.from(symbols).map((s) => ({ value: s, label: s }));
  }, [currencyOptions]);

  const validateForm = (data: TenantFormValues): boolean => {
    const required: (keyof TenantFormValues)[] = [
      "name",
      "institution_type",
      "institution_code",
      "currency",
      "currency_symbol",
      "timezone",
      "session_name",
      "start_date",
      "end_date",
      "email",
    ];
    return required.every((key) => {
      const v = data[key];
      return typeof v === "string" ? v.trim() !== "" : Boolean(v);
    });
  };

  useEffect(() => {
    const next = { ...formData, ...(initialData || {}) } as TenantFormValues;
    setFormData(next);
    setIsFormValid(validateForm(next));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(initialData)]);

  const handleInputChange = (field: keyof TenantFormValues, value: string) => {
    const updated = { ...formData, [field]: value };
    if (field === "currency") {
      const sym = getSymbolFromCurrency(value) || formData.currency_symbol || "$";
      updated.currency_symbol = sym;
    }
    setFormData(updated);
    setIsFormValid(validateForm(updated));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setConfirmOpen(true);
  };

  const handleConfirmSubmit = async () => {
    setConfirmOpen(false);
    setIsSubmitting(true);
    try {
      if (mode === "edit" && initialData) {
        const changed: Partial<TenantFormValues> = {};
        (Object.keys(formData) as (keyof TenantFormValues)[]).forEach((key) => {
          const newVal = (formData[key] ?? "").toString();
          const oldVal = ((initialData as any)[key] ?? "").toString();
          if (newVal !== oldVal) {
            (changed as any)[key] = formData[key];
          }
        });
        await onSubmit(changed);
      } else {
        await onSubmit(formData);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const title = mode === "add" ? t$("SuperAdmin.BusinessForm.title.add") : t$("SuperAdmin.BusinessForm.title.edit");
  const subtitle = mode === "add" ? t$("SuperAdmin.BusinessForm.subtitle.add") : t$("SuperAdmin.BusinessForm.subtitle.edit");
  const submitText = mode === "add" ? t$("SuperAdmin.BusinessForm.buttons.submitAdd") : t$("SuperAdmin.BusinessForm.buttons.submitEdit");
  const submittingText = mode === "add" ? t$("SuperAdmin.BusinessForm.buttons.submittingAdd") : t$("SuperAdmin.BusinessForm.buttons.submittingEdit");
  const confirmTitle = mode === "add" ? t$("SuperAdmin.BusinessForm.confirm.addTitle") : t$("SuperAdmin.BusinessForm.confirm.editTitle");
  const confirmMessage = mode === "add" ? t$("SuperAdmin.BusinessForm.confirm.addMessage") : t$("SuperAdmin.BusinessForm.confirm.editMessage");
  const confirmLabel = mode === "add" ? t$("SuperAdmin.BusinessForm.confirm.addLabel") : t$("SuperAdmin.BusinessForm.confirm.editLabel");
  const cancelLabel = t$("SuperAdmin.BusinessForm.confirm.cancelLabel");

  return (
    <section className="mx-auto rounded-lg bg-white shadow p-6 max-w-screen-xl w-full">
      <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800 mb-1">{title}</h2>
      <p className="text-[12.5px] font-normal tracking-wide text-gray-400 mb-6">{subtitle}</p>
      {mode === "add" && (
      <div className="mb-6 rounded-md border border-[#013EBE] bg-[#E8F0FF] p-4 text-[#013EBE] text-[13.5px] shadow-sm">
        <div className="flex items-start gap-2 mb-1">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#013EBE] text-white text-xs mt-[1px]">!</span>
          <span className="font-semibold tracking-wide">{t$("SuperAdmin.BusinessForm.note.label")}</span>
        </div>
          <ul className="list-disc pl-7 space-y-1">
            <li>
              <span className="font-medium">{t$("SuperAdmin.BusinessForm.note.items.immutable.part1")}</span>{" "}
              {t$("SuperAdmin.BusinessForm.note.items.immutable.part2")}{" "}
              <span className="font-semibold">{t$("SuperAdmin.BusinessForm.note.items.immutable.part3")}</span>{" "}
              {t$("SuperAdmin.BusinessForm.note.items.immutable.part4")}
            </li>
            <li>
              <span className="font-medium">{t$("SuperAdmin.BusinessForm.note.items.actions.part1")}</span>
              {t$("SuperAdmin.BusinessForm.note.items.actions.part2")}
              <span className="font-semibold">{t$("SuperAdmin.BusinessForm.note.items.actions.part3")}</span>
              {t$("SuperAdmin.BusinessForm.note.items.actions.part4")}
              <span className="font-semibold">{t$("SuperAdmin.BusinessForm.note.items.actions.part5")}</span>
              {t$("SuperAdmin.BusinessForm.note.items.actions.part6")}
            </li>
          </ul>
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 border-b border-gray-200 pb-2">{t$("SuperAdmin.BusinessForm.sections.basicInfo")}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormInput
              label={t$("SuperAdmin.BusinessForm.fields.name.label")}
              name="name"
              type="text"
              value={formData.name}
              onChange={(v) => handleInputChange("name", v as string)}
              placeholder={t$("SuperAdmin.BusinessForm.fields.name.placeholder")}
              disabled={isSubmitting}
              required
              validationRules={[ValidationRules.nonempty()]}
            />
            <FormInput
              label={t$("SuperAdmin.BusinessForm.fields.institution_type.label")}
              name="institution_type"
              type="select"
              value={formData.institution_type}
              onChange={(v) => handleInputChange("institution_type", v as string)}
              options={institutionTypeOptions}
              disabled={isSubmitting}
              required
              validationRules={[ValidationRules.nonempty()]}
            />
            <FormInput
              label={t$("SuperAdmin.BusinessForm.fields.institution_code.label")}
              name="institution_code"
              type="text"
              value={formData.institution_code}
              onChange={(v) => handleInputChange("institution_code", v as string)}
              placeholder={t$("SuperAdmin.BusinessForm.fields.institution_code.placeholder")}
              disabled={isSubmitting}
              required
              validationRules={[ValidationRules.nonempty()]}
            />
            <FormInput
              label={t$("SuperAdmin.BusinessForm.fields.registration_number.label")}
              name="registration_number"
              type="text"
              value={formData.registration_number}
              onChange={(v) => handleInputChange("registration_number", v as string)}
              placeholder={t$("SuperAdmin.BusinessForm.fields.registration_number.placeholder")}
              disabled={isSubmitting}
            />
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 border-b border-gray-200 pb-2">{t$("SuperAdmin.BusinessForm.sections.contactInfo")}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormInput
              label={t$("SuperAdmin.BusinessForm.fields.email.label")}
              name="email"
              type="email"
              value={formData.email}
              onChange={(v) => handleInputChange("email", v as string)}
              placeholder={t$("SuperAdmin.BusinessForm.fields.email.placeholder")}
              validationRules={[ValidationRules.email()]}
              required
            />
            <FormInput
              label={t$("SuperAdmin.BusinessForm.fields.phone.label")}
              name="phone"
              type="text"
              value={formData.phone}
              onChange={(v) => handleInputChange("phone", v as string)}
              placeholder={t$("SuperAdmin.BusinessForm.fields.phone.placeholder")}
              disabled={isSubmitting}
              limit={20}
              allowedSpecialChars=" +-"
              includeNumbers
              includeAlphabets={false}
              preventInvalidInput
            />
            <FormInput
              label={t$("SuperAdmin.BusinessForm.fields.alternate_phone.label")}
              name="alternate_phone"
              type="text"
              value={formData.alternate_phone}
              onChange={(v) => handleInputChange("alternate_phone", v as string)}
              placeholder={t$("SuperAdmin.BusinessForm.fields.alternate_phone.placeholder")}
              disabled={isSubmitting}
              limit={20}
              allowedSpecialChars=" +-"
              includeNumbers
              includeAlphabets={false}
              preventInvalidInput
            />
            <FormInput
              label={t$("SuperAdmin.BusinessForm.fields.website.label")}
              name="website"
              type="text"
              value={formData.website}
              onChange={(v) => handleInputChange("website", v as string)}
              placeholder={t$("SuperAdmin.BusinessForm.fields.website.placeholder")}
              allowedSpecialChars="/._-:"
              disabled={isSubmitting}
              validationRules={[
                ValidationRules.regex(
                  /^https?:\/\/.+/,
                  t$("SuperAdmin.BusinessForm.validation.website")
                ),
              ]}
            />
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 border-b border-gray-200 pb-2">{t$("SuperAdmin.BusinessForm.sections.addressInfo")}</h3>
          <div className="space-y-4">
            <FormInput
              label={t$("SuperAdmin.BusinessForm.fields.address.label")}
              name="address"
              type="text"
              value={formData.address}
              onChange={(v) => handleInputChange("address", v as string)}
              placeholder={t$("SuperAdmin.BusinessForm.fields.address.placeholder")}
              disabled={isSubmitting}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormInput
                label={t$("SuperAdmin.BusinessForm.fields.city.label")}
                name="city"
                type="text"
                value={formData.city}
                onChange={(v) => handleInputChange("city", v as string)}
                placeholder={t$("SuperAdmin.BusinessForm.fields.city.placeholder")}
                disabled={isSubmitting}
              />
              <FormInput
                label={t$("SuperAdmin.BusinessForm.fields.province.label")}
                name="province"
                type="text"
                value={formData.province}
                onChange={(v) => handleInputChange("province", v as string)}
                placeholder={t$("SuperAdmin.BusinessForm.fields.province.placeholder")}
                disabled={isSubmitting}
              />
              <FormInput
                label={t$("SuperAdmin.BusinessForm.fields.postal_code.label")}
                name="postal_code"
                type="text"
                value={formData.postal_code}
                onChange={(v) => handleInputChange("postal_code", v as string)}
                placeholder={t$("SuperAdmin.BusinessForm.fields.postal_code.placeholder")}
                disabled={isSubmitting}
              />
              <FormInput
                label={t$("SuperAdmin.BusinessForm.fields.municipality.label")}
                name="municipality"
                type="text"
                value={formData.municipality}
                onChange={(v) => handleInputChange("municipality", v as string)}
                placeholder={t$("SuperAdmin.BusinessForm.fields.municipality.placeholder")}
                disabled={isSubmitting}
              />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 border-b border-gray-200 pb-2">{t$("SuperAdmin.BusinessForm.sections.localization")}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormInput
              label={t$("SuperAdmin.BusinessForm.fields.currency.label")}
              name="currency"
              type="select"
              value={formData.currency}
              onChange={(v) => handleInputChange("currency", v as string)}
              options={currencyOptions}
              disabled={isSubmitting || mode === "edit"}
              required
              validationRules={[ValidationRules.nonempty()]}
            />
            <FormInput
              label={t$("SuperAdmin.BusinessForm.fields.currency_symbol.label")}
              name="currency_symbol"
              type="select"
              value={formData.currency_symbol}
              onChange={(v) => handleInputChange("currency_symbol", v as string)}
              options={currencySymbolOptions}
              disabled={isSubmitting || mode === "edit"}
              required
              validationRules={[ValidationRules.nonempty()]}
            />
            <FormInput
              label={t$("SuperAdmin.BusinessForm.fields.timezone.label")}
              name="timezone"
              type="select"
              value={formData.timezone}
              onChange={(v) => handleInputChange("timezone", v as string)}
              options={(timezones || []).map((tz: string) => ({ value: tz, label: tz }))}
              placeholder={t$("SuperAdmin.BusinessForm.fields.timezone.placeholder")}
              disabled={isSubmitting || mode === "edit"}
              required
              validationRules={[ValidationRules.nonempty()]}
            />
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 border-b border-gray-200 pb-2">{t$("SuperAdmin.BusinessForm.sections.sessionDetails")}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormInput
              label={t$("SuperAdmin.BusinessForm.fields.session_name.label")}
              name="session_name"
              type="text"
              value={formData.session_name}
              onChange={(v) => handleInputChange("session_name", v as string)}
              placeholder={t$("SuperAdmin.BusinessForm.fields.session_name.placeholder")}
              disabled={isSubmitting || mode === "edit"}
              required
              validationRules={[ValidationRules.nonempty()]}
            />
            <FormInput
              label={t$("SuperAdmin.BusinessForm.fields.start_date.label")}
              name="start_date"
              type="date"
              value={formData.start_date ? dayjs(formData.start_date) : null}
              onChange={(v) => {
                const dateValue = v ? (v as any).format("YYYY-MM-DD") : "";
                handleInputChange("start_date", dateValue);
              }}
              placeholder={t$("SuperAdmin.BusinessForm.fields.start_date.placeholder")}
              disabled={isSubmitting || mode === "edit"}
              dateFormat="YYYY-MM-DD"
              required
            />
            <FormInput
              label={t$("SuperAdmin.BusinessForm.fields.end_date.label")}
              name="end_date"
              type="date"
              value={formData.end_date ? dayjs(formData.end_date) : null}
              onChange={(v) => {
                const dateValue = v ? (v as any).format("YYYY-MM-DD") : "";
                handleInputChange("end_date", dateValue);
              }}
              placeholder={t$("SuperAdmin.BusinessForm.fields.end_date.placeholder")}
              disabled={isSubmitting || mode === "edit"}
              dateFormat="YYYY-MM-DD"
              minDate={formData.start_date || undefined}
              validationRules={[
                ...(formData.start_date
                  ? [
                      ValidationRules.custom(
                        (value: any) => {
                          if (!value) return true; // Allow empty end date
                          const endDate = dayjs(value).format("YYYY-MM-DD");
                          const startDate = dayjs(formData.start_date).format("YYYY-MM-DD");
                          return !dayjs(endDate).isBefore(startDate);
                        },
                        t$("SuperAdmin.BusinessForm.validation.endDateBeforeStart")
                      ),
                    ]
                  : []),
              ]}
              required
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-6 border-top border-gray-200">
          <Button
            type="button"
            text={t$("SuperAdmin.BusinessForm.buttons.cancel")}
            onClick={onCancel}
            className="px-6 py-2 bg-[#003CBD] text-white hover:bg-[#003CBD]/90 bg-[#003CBD]"
            disabled={isSubmitting}
          />
          <Button
            type="submit"
            text={isSubmitting ? submittingText : submitText}
            className="px-6 py-2 bg-[#003CBD] text-white hover:bg-[#003CBD]/90 bg-[#003CBD]"
            disabled={isSubmitting || !isFormValid}
          />
        </div>
      </form>
      <ConfirmModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmSubmit}
        title={confirmTitle}
        message={confirmMessage}
        confirmLabel={confirmLabel}
        cancelLabel={cancelLabel}
        type={mode === "add" ? "save" : "save"}
      />
    </section>
  );
}



