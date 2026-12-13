"use client";
import React, { useState, useEffect } from "react";
import { createFeesDiscount, getFeesDiscountById, updateFeesDiscount } from "@/lib/api/fees-discount";
import toast from 'react-hot-toast';
import Toast from '@/components/ui/Toast';
import { useRouter } from "next/navigation";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Stack from "@/components/ui/Stack";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { useCurrencyStore } from "@/lib/store/currencyStore";
import { useTranslation } from "react-i18next";
import { MdShield } from "react-icons/md";

interface FeesDiscountFormProps {
  mode: "create" | "edit";
  id?: string;
  onSuccess?: () => void;
  title?: string;
  subTitle?: string;
}

const FeesDiscountForm: React.FC<FeesDiscountFormProps> = ({ mode, id, onSuccess ,title,subTitle}) => {
  const router = useRouter();
  const { t } = useTranslation();
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  const [form, setForm] = useState({
    name: "",
    discount_code: "",
    discount_type: "fixed",
    percentage: "",
    amount: "",
    use_count: "",
    expiry_date: "",
    description: ""
  });
  const [initialForm, setInitialForm] = useState(form);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fetching, setFetching] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [formErrors, setFormErrors] = useState<{
    name?: string;
    discount_code?: string;
    percentage?: string;
    amount?: string;
    use_count?: string;
    expiry_date?: string;
  }>({});

  useEffect(() => {
    if (mode === "edit" && id) {
      setFetching(true);
      getFeesDiscountById(id)
        .then((data: any) => {
          const newForm = {
            name: data.name || "",
            discount_code: data.discount_code || "",
            discount_type: data.discount_type || "fixed",
            percentage: (data.percentage && typeof data.percentage === 'object' && 'decimal' in data.percentage) ? data.percentage.decimal : (data.percentage?.toString() || ""),
            amount: (data.amount && typeof data.amount === 'object' && 'decimal' in data.amount) ? data.amount.decimal : (data.amount?.toString() || ""),
            use_count: data.use_count?.toString() || "",
            expiry_date: (data.expiry_date && typeof data.expiry_date === 'object' && 'year' in data.expiry_date)
              ? `${data.expiry_date.year}-${String(data.expiry_date.month).padStart(2, '0')}-${String(data.expiry_date.day).padStart(2, '0')}`
              : (data.expiry_date || ""),
            description: data.description || ""
          };
          setForm(newForm);
          setInitialForm(newForm);
        })
        .catch(() => setError(t("feesDiscount.form.toast.saveFailed")))
        .finally(() => setFetching(false));
    }
  }, [mode, id]);

  const validate = () => {
    const errors: any = {};
    if (!form.name) errors.name = t("feesDiscount.form.validation.nameRequired");
    if (!form.discount_code) errors.discount_code = t("feesDiscount.form.validation.codeRequired");
    if (!form.use_count || isNaN(Number(form.use_count))) errors.use_count = t("feesDiscount.form.validation.useCountRequired");
    if (form.discount_type === "percentage" && (!form.percentage || isNaN(Number(form.percentage)))) errors.percentage = t("feesDiscount.form.validation.percentageRequired");
    if (form.discount_type === "fixed" && (!form.amount || isNaN(Number(form.amount)))) errors.amount = t("feesDiscount.form.validation.amountRequired");
    if (!form.expiry_date) errors.expiry_date = t("feesDiscount.form.validation.expiryDateRequired");
    return errors;
  };

  const isDirty = () => JSON.stringify(form) !== JSON.stringify(initialForm);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (submitAttempted) {
      setFormErrors(validate());
    }
  };

  const handleRadioChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, discount_type: e.target.value });
    if (submitAttempted) {
      setFormErrors(validate());
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitAttempted(true);
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});
    if (mode === "edit") {
      setUpdateModalOpen(true);
    } else {
      await performCreate();
    }
  };

  const performCreate = async () => {
    setLoading(true);
    setError(null);
    try {
      const payload: any = {
        name: form.name,
        discount_code: form.discount_code,
        discount_type: form.discount_type,
        percentage: form.discount_type === "percentage" ? Number(form.percentage) : 0,
        amount: form.discount_type === "fixed" ? Number(form.amount) : 0,
        use_count: Number(form.use_count),
        expiry_date: form.expiry_date,
        description: form.description
      };
      await createFeesDiscount(payload);
      setForm({ name: "", discount_code: "", discount_type: "fixed", percentage: "", amount: "", use_count: "", expiry_date: "", description: "" });
      setSubmitAttempted(false);
      toast.custom((tTo) => (
        <Toast
          type="success"
          message={t('feesDiscount.form.toast.created')}
          subText={form.name || ""}
          onClose={() => toast.dismiss(tTo.id)}
        />
      ));
      if (onSuccess) onSuccess();
    } catch (err: any) {
      const msg = err?.message || t('feesDiscount.form.toast.saveFailed');
      setError(t('feesDiscount.form.toast.saveFailed'));
      // toast.custom((t) => (
      //   <Toast
      //     type="error"
      //     message="Failed to save fees discount"
      //     subText={msg}
      //     onClose={() => toast.dismiss(t.id)}
      //   />
      // ));
    } finally {
      setLoading(false);
    }
  };

  const performUpdate = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const payload: any = {
        name: form.name,
        discount_code: form.discount_code,
        discount_type: form.discount_type,
        percentage: form.discount_type === "percentage" ? Number(form.percentage) : 0,
        amount: form.discount_type === "fixed" ? Number(form.amount) : 0,
        use_count: Number(form.use_count),
        expiry_date: form.expiry_date,
        description: form.description
      };
      await updateFeesDiscount(id, payload);
      toast.custom((tTo) => (
        <Toast
          type="success"
          message={t('feesDiscount.form.toast.updated')}
          subText={form.name || ""}
          onClose={() => toast.dismiss(tTo.id)}
        />
      ));
      setInitialForm(form);
      if (onSuccess) onSuccess();
    } catch (err: any) {
      const msg = err?.message || t('feesDiscount.form.toast.saveFailed');
      setError(t('feesDiscount.form.toast.saveFailed'));
      // toast.custom((t) => (
      //   <Toast
      //     type="error"
      //     message="Failed to save fees discount"
      //     subText={msg}
      //     onClose={() => toast.dismiss(t.id)}
      //   />
      // ));
    } finally {
      setLoading(false);
      setUpdateModalOpen(false);
    }
  };

  const handleCancel = () => {
    if (mode === "edit" && isDirty()) {
      setForm(initialForm);
      setSubmitAttempted(false);
      toast.custom((tTo) => (
        <Toast
          type="warning"
          message={t('feesDiscount.form.toast.reset')}
          subText=""
          onClose={() => toast.dismiss(tTo.id)}
        />
      ));
    } else {
      router.push("/school-admin/fees-details/fees-discount");
    }
  };

  if (fetching) return <div className="text-center py-8">{t('feesDetails.common.loading')}</div>;

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
        <div className="flex items-center mb-3">
          <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
            <MdShield size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {title}
            </h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
              {subTitle}
            </div>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && <div className="text-red-500 text-sm mb-2">{error}</div>}
          <Stack gap={4}>
            <FormField label={t('feesDiscount.form.name')} className="w-full">
              <div className="relative">
                <Input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder={t('feesDiscount.form.namePlaceholder')}
                  className={`w-full h-10 border border-gray-200 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] ${loading ? 'opacity-50' : ''}`}
                  disabled={loading}
                />
              </div>
              {formErrors.name && <p className="text-sm text-red-500 mt-1">{formErrors.name}</p>}
            </FormField>
            <FormField label={t('feesDiscount.form.code')} className="w-full">
              <div className="relative">
                <Input
                  name="discount_code"
                  value={form.discount_code}
                  onChange={handleChange}
                  placeholder={t('feesDiscount.form.codePlaceholder')}
                  className={`w-full h-10 border border-gray-200 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] ${loading ? 'opacity-50' : ''}`}
                  disabled={loading}
                />
              </div>
              {formErrors.discount_code && <p className="text-sm text-red-500 mt-1">{formErrors.discount_code}</p>}
            </FormField>
            <FormField label={t('feesDiscount.form.type')} className="w-full">
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="discount_type"
                    value="percentage"
                    checked={form.discount_type === "percentage"}
                    onChange={handleRadioChange}
                    className="h-4 w-4 focus:ring-2 focus:ring-[#4E99AD]"
                    disabled={loading}
                  />
                  {t('feesDiscount.form.percentage')}
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="discount_type"
                    value="fixed"
                    checked={form.discount_type === "fixed"}
                    onChange={handleRadioChange}
                    className="h-4 w-4 focus:ring-2 focus:ring-[#4E99AD]"
                    disabled={loading}
                  />
                  {t('feesDiscount.form.fixed')}
                </label>
              </div>
            </FormField>
            {form.discount_type === "percentage" && (
              <FormField label={t('feesDiscount.form.percentage')} className="w-full">
                <div className="relative">
                  <Input
                    type="number"
                    name="percentage"
                    value={form.percentage}
                    onChange={handleChange}
                    placeholder={t('feesDiscount.form.percentagePlaceholder')}
                    className={`w-full h-10 border border-gray-200 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] ${loading ? 'opacity-50' : ''}`}
                    disabled={loading}
                  />
                </div>
                {formErrors.percentage && <p className="text-sm text-red-500 mt-1">{formErrors.percentage}</p>}
              </FormField>
            )}
            {form.discount_type === "fixed" && (
              <FormField label={`${t('feesDiscount.form.fixed')} (${currencySymbol})`} className="w-full">
                <div className="relative">
                  <Input
                    type="number"
                    name="amount"
                    value={form.amount}
                    onChange={handleChange}
                    placeholder={t('feesDiscount.form.amountPlaceholder')}
                    className={`w-full h-10 border border-gray-200 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD]
                       ${loading ? 'opacity-50' : ''}`}
                    disabled={loading}
                  />
                </div>
                {formErrors.amount && <p className="text-sm text-red-500 mt-1">{formErrors.amount}</p>}
              </FormField>
            )}
            <FormField label={t('feesDiscount.form.useCount')} className="w-full">
              <div className="relative">
                <Input
                  type="number"
                  name="use_count"
                  value={form.use_count}
                  onChange={handleChange}
                  placeholder={t('feesDiscount.form.useCountPlaceholder')}
                  className={`w-full h-10 border border-gray-200 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD]${loading ? 'opacity-50' : ''}`}
                  disabled={loading}
                />
              </div>
              {formErrors.use_count && <p className="text-sm text-red-500 mt-1">{formErrors.use_count}</p>}
            </FormField>
            <FormField label={t('feesDiscount.form.expiryDate')} className="w-full">
              <div className="relative">
                <Input
                  type="date"
                  name="expiry_date"
                  value={form.expiry_date}
                  onChange={handleChange}
                  className={`w-full h-10 border border-gray-200 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] ${loading ? 'opacity-50' : ''}`}
                  disabled={loading}
                />
              </div>
              {formErrors.expiry_date && <p className="text-sm text-red-500 mt-1">{formErrors.expiry_date}</p>}
            </FormField>
            <FormField label={t('feesDiscount.form.description')} className="w-full">
              <div className="relative">
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder={t('feesDiscount.form.descriptionPlaceholder')}
                  className={`w-full border border-gray-200 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] ${loading ? 'opacity-50' : ''}`}
                  disabled={loading}
                />
              </div>
            </FormField>
            <div className="flex gap-2">
              <Button
                type="submit"
                disabled={loading}
                className={`bg-[#4E99AD] text-white px-4 py-1.5 rounded-md text-sm ${loading ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-md'}`}
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    {t('feesDiscount.form.buttons.saving')}
                  </span>
                ) : mode === "create" ? t('feesDiscount.form.buttons.save') : t('feesDiscount.form.buttons.update')}
              </Button>
              <Button
                type="button"
                onClick={handleCancel}
                className="bg-gray-500 text-white px-4 py-1.5 rounded-md text-sm hover:shadow-md"
              >
                {mode === "edit" && isDirty() ? t('feesDiscount.form.buttons.cancel') : t('feesDiscount.form.buttons.back')}
              </Button>
            </div>
          </Stack>
        </form>
      </section>

      <ConfirmModal
        isOpen={updateModalOpen}
        onClose={() => setUpdateModalOpen(false)}
        onConfirm={performUpdate}
        title={t('feesDiscount.form.confirm.updateTitle')}
        message={t('feesDiscount.form.confirm.updateMessage')}
        confirmLabel={t('feesDiscount.form.confirm.yesUpdate')}
        cancelLabel={t('feesDiscount.form.confirm.cancel')}
        type="save"
      />
    </Stack>
  );
};

export default FeesDiscountForm;