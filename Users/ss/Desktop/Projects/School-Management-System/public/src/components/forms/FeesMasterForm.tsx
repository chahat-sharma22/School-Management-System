"use client";
import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { createFeesMaster, getFeesMasterById, updateFeesMaster } from "@/lib/api/fees-master";
import { listFeesGroups } from "@/lib/api/fees-group";
import { listFeesTypes } from "@/lib/api/fees-type";
import toast from 'react-hot-toast';
import Toast from '@/components/ui/Toast';
import { useRouter } from "next/navigation";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Stack from "@/components/ui/Stack";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { RiDeleteBin5Fill } from "react-icons/ri";
import { useCurrencyStore } from "@/lib/store/currencyStore";
import { MdShield } from "react-icons/md";

interface FeesMasterFormProps {
  mode: "create" | "edit";
  id?: string;
  onSuccess?: () => void;
  title?: string;
  subTitle?: string;
}

interface FeesGroup {
  id: number;
  name: string;
}

interface FeesType {
  id: number;
  name: string;
}

interface CumulativeFine {
  id?: number; // Added to track existing fines
  total_overdue: string;
  fine_amount: string;
}

interface FormState {
  fees_group: string;
  fees_type: string;
  due_date: string;
  amount: string;
  fine_type: string;
  fine_percentage: string;
  fine_fixed: string;
}

interface InitialFormState extends FormState {
  cumulative_fines: CumulativeFine[];
  per_day: boolean;
}

interface ApiResponse<T> {
  result: T[];
  count: number;
}

const fineTypes = [
  { value: "none", label: "None" },
  { value: "fixed", label: "Fix Amount" },
  { value: "percentage", label: "Percentage" },
  { value: "cumulative", label: "Cumulative" },
];

const FeesMasterForm: React.FC<FeesMasterFormProps> = ({ mode, id, onSuccess ,title,subTitle}) => {
  const router = useRouter();
  const { t } = useTranslation();
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  const currencyCode = useCurrencyStore((s) => s.currencyCode) || "null";
  console.log("currencySymbol", currencySymbol);
  console.log("currencyCode", currencyCode);
  const [form, setForm] = useState<FormState>({
    fees_group: "",
    fees_type: "",
    due_date: "",
    amount: "",
    fine_type: "none",
    fine_percentage: "",
    fine_fixed: ""
  });
  const [initialForm, setInitialForm] = useState<InitialFormState>({
    ...form,
    cumulative_fines: [],
    per_day: false
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fetching, setFetching] = useState(false);
  const [groups, setGroups] = useState<FeesGroup[]>([]);
  const [types, setTypes] = useState<FeesType[]>([]);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [cumulativeFines, setCumulativeFines] = useState<CumulativeFine[]>([]);
  const [perDay, setPerDay] = useState(false);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [formErrors, setFormErrors] = useState<{
    fees_group?: string;
    fees_type?: string;
    due_date?: string;
    amount?: string;
    fine_percentage?: string;
    fine_fixed?: string;
    [key: string]: string | undefined;
  }>({});

  useEffect(() => {
    listFeesGroups().then((response: ApiResponse<FeesGroup>) => setGroups(response.result));
    listFeesTypes().then((response: ApiResponse<FeesType>) => setTypes(response.result));
  }, []);

  useEffect(() => {
    if (mode === "edit" && id) {
      setFetching(true);
      getFeesMasterById(id)
        .then((data: any) => {
          let dueDateObj = data.due_date;
          if (typeof dueDateObj === "string") {
            try {
              dueDateObj = JSON.parse(dueDateObj);
            } catch {}
          }
          const dueDateStr = (typeof dueDateObj === "object" && dueDateObj !== null && "year" in dueDateObj)
            ? `${dueDateObj.year}-${String(dueDateObj.month).padStart(2, "0")}-${String(dueDateObj.day).padStart(2, "0")}`
            : (data.due_date || "");

          const formattedCumulativeFines: CumulativeFine[] = (data["cumulative_fines."] || []).map((fine: any) => ({
            id: fine.id, // Include ID from backend
            total_overdue: fine.total_overdue?.toString() || "",
            fine_amount: fine.fine_amount?.toString() || ""
          }));

          const newForm: FormState = {
            fees_group: data.fees_group?.id?.toString() || data.fees_group?.toString() || "",
            fees_type: data.fees_type?.id?.toString() || data.fees_type?.toString() || "",
            due_date: dueDateStr,
            amount: (data.amount && typeof data.amount === 'object' && 'decimal' in data.amount) ? data.amount.decimal : (data.amount?.toString() || ""),
            fine_type: data.fine_type || "none",
            fine_percentage: (data.fine_percentage && typeof data.fine_percentage === 'object' && 'decimal' in data.fine_percentage) ? data.fine_percentage.decimal : (data.fine_percentage?.toString() || ""),
            fine_fixed: (data.fine_fixed && typeof data.fine_fixed === 'object' && 'decimal' in data.fine_fixed) ? data.fine_fixed.decimal : (data.fine_fixed?.toString() || "")
          };
          setForm(newForm);
          setInitialForm({ ...newForm, cumulative_fines: formattedCumulativeFines, per_day: !!data.per_day });
          setCumulativeFines(formattedCumulativeFines);
          setPerDay(!!data.per_day);
        })
        .catch(() => setError("Failed to load fees master"))
        .finally(() => setFetching(false));
    }
  }, [mode, id]);

  const validate = () => {
    const errors: any = {};
    if (!form.fees_group) errors.fees_group = t("feesMaster.form.validation.feesGroupRequired");
    if (!form.fees_type) errors.fees_type = t("feesMaster.form.validation.feesTypeRequired");
    if (!form.due_date) errors.due_date = t("feesMaster.form.validation.dueDateRequired");
    if (!form.amount || isNaN(Number(form.amount))) errors.amount = t("feesMaster.form.validation.amountRequired");
    if (form.fine_type === "percentage" && (!form.fine_percentage || isNaN(Number(form.fine_percentage)))) errors.fine_percentage = t("feesMaster.form.validation.percentageRequired");
    if (form.fine_type === "fixed" && (!form.fine_fixed || isNaN(Number(form.fine_fixed)))) errors.fine_fixed = t("feesMaster.form.validation.fixedRequired");
    if (form.fine_type === "cumulative") {
      cumulativeFines.forEach((fine, idx) => {
        if (!fine.total_overdue || isNaN(Number(fine.total_overdue))) {
          errors[`cumulative_fines_${idx}_total_overdue`] = t("feesMaster.form.validation.totalOverdueRequired");
        }
        if (!fine.fine_amount || isNaN(Number(fine.fine_amount))) {
          errors[`cumulative_fines_${idx}_fine_amount`] = t("feesMaster.form.validation.fineAmountRequired");
        }
      });
    }
    return errors;
  };

  const isDirty = () => {
    return (
      JSON.stringify(form) !== JSON.stringify(initialForm) ||
      JSON.stringify(cumulativeFines) !== JSON.stringify(initialForm.cumulative_fines || []) ||
      perDay !== initialForm.per_day
    );
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (submitAttempted) {
      setFormErrors(validate());
    }
  };

  const handleRadioChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, fine_type: e.target.value });
    if (submitAttempted) {
      setFormErrors(validate());
    }
  };

  const handleAddCumulativeFine = () => {
    setCumulativeFines([...cumulativeFines, { total_overdue: '', fine_amount: '' }]);
  };

  const handleRemoveCumulativeFine = (idx: number) => {
    setCumulativeFines(cumulativeFines.filter((_, i) => i !== idx));
  };

  const handleCumulativeFineChange = (idx: number, field: string, value: string) => {
    setCumulativeFines(cumulativeFines.map((row, i) => i === idx ? { ...row, [field]: value } : row));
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
        fees_group: Number(form.fees_group),
        fees_type: Number(form.fees_type),
        due_date: form.due_date,
        amount: Number(form.amount),
        fine_type: form.fine_type,
        fine_percentage: form.fine_type === "percentage" ? Number(form.fine_percentage) : 0,
        fine_fixed: form.fine_type === "fixed" ? Number(form.fine_fixed) : 0,
        cumulative_fines: form.fine_type === "cumulative"
          ? [["create", cumulativeFines.map(f => ({
              total_overdue: Number(f.total_overdue),
              fine_amount: Number(f.fine_amount)
            }))]]
          : undefined,
        per_day: form.fine_type === "cumulative" ? perDay : undefined,
      };
      await createFeesMaster(payload);
      setForm({ fees_group: "", fees_type: "", due_date: "", amount: "", fine_type: "none", fine_percentage: "", fine_fixed: "" });
      setCumulativeFines([]);
      setPerDay(false);
      setSubmitAttempted(false);
      toast.custom((tTo) => (
        <Toast
          type="success"
          message={t('feesMaster.form.toast.created')}
          subText={groups.find(g => g.id === Number(form.fees_group))?.name || ""}
          onClose={() => toast.dismiss(tTo.id)}
        />
      ));
      if (onSuccess) onSuccess();
    } catch (err: any) {
      const msg = err?.message || t('feesMaster.form.toast.saveFailed');
      if (msg.includes("This Fees Group and Fees Type combination already exists. - ")) {
        toast.custom((tTo) => (
          <Toast
            type="error"
            message={t('feesMaster.form.toast.duplicate')}
            subText=""
            onClose={() => toast.dismiss(tTo.id)}
          />
        ));
      } else {
        setError(t('feesMaster.form.toast.saveFailed'));
        toast.custom((tTo) => (
          <Toast
            type="error"
            message={t('feesMaster.form.toast.saveFailed')}
            subText={msg}
            onClose={() => toast.dismiss(tTo.id)}
          />
        ));
      }
    } finally {
      setLoading(false);
    }
  };

  const performUpdate = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      // Determine create, update, and delete operations for cumulative_fines
      const createFines: any[] = [];
      const updateFines: any[] = [];
      const deleteFines: any[] = [];

      if (form.fine_type === "cumulative") {
        // Identify new, updated, and deleted fines
        const initialFines = initialForm.cumulative_fines || [];
        const currentFines = cumulativeFines;

        // Find fines to create (new fines without IDs)
        currentFines.forEach(fine => {
          if (!fine.id) {
            createFines.push({
              total_overdue: Number(fine.total_overdue),
              fine_amount: Number(fine.fine_amount),
            });
          }
        });

        // Find fines to update (existing fines with IDs that have changed)
        currentFines.forEach(fine => {
          if (fine.id) {
            const initialFine = initialFines.find(f => f.id === fine.id);
            if (
              initialFine &&
              (fine.total_overdue !== initialFine.total_overdue ||
                fine.fine_amount !== initialFine.fine_amount)
            ) {
              updateFines.push({
                id: fine.id,
                total_overdue: Number(fine.total_overdue),
                fine_amount: Number(fine.fine_amount),
              });
            }
          }
        });

        // Find fines to delete (fines in initialForm but not in currentFines)
        initialFines.forEach(initialFine => {
          if (initialFine.id && !currentFines.find(f => f.id === initialFine.id)) {
            deleteFines.push(initialFine.id );
          }
        });
      }

      const payload: any = {
        fees_group: Number(form.fees_group),
        fees_type: Number(form.fees_type),
        due_date: form.due_date,
        amount: Number(form.amount),
        fine_type: form.fine_type,
        fine_percentage: form.fine_type === "percentage" ? Number(form.fine_percentage) : 0,
        fine_fixed: form.fine_type === "fixed" ? Number(form.fine_fixed) : 0,
        per_day: form.fine_type === "cumulative" ? perDay : undefined,
        cumulative_fines:
          form.fine_type === "cumulative"
            ? [
                ...(createFines.length > 0 ? [["create", createFines]] : []),
                ...(updateFines.length > 0 ? [["write", updateFines]] : []),
                ...(deleteFines.length > 0 ? [["delete", deleteFines]] : []),
              ]
            : [["delete", initialForm.cumulative_fines.map(f => ({ id: f.id }))]], // Clear all fines if not cumulative
      };

      await updateFeesMaster(id, payload);
      toast.custom((tTo) => (
        <Toast
          type="success"
          message={t('feesMaster.form.toast.updated')}
          subText={groups.find(g => g.id === Number(form.fees_group))?.name || ""}
          onClose={() => toast.dismiss(tTo.id)}
        />
      ));
      setInitialForm({ ...form, cumulative_fines: [...cumulativeFines], per_day: perDay });
      if (onSuccess) onSuccess();
    } catch (err: any) {
      const msg = err?.message || t('feesMaster.form.toast.saveFailed');
      if (msg.includes("This Fees Group and Fees Type combination already exists. - ")) {
        toast.custom((tTo) => (
          <Toast
            type="error"
            message={t('feesMaster.form.toast.duplicate')}
            subText=""
            onClose={() => toast.dismiss(tTo.id)}
          />
        ));
      } else {
        setError(t('feesMaster.form.toast.saveFailed'));
        toast.custom((tTo) => (
          <Toast
            type="error"
            message={t('feesMaster.form.toast.saveFailed')}
            subText={msg}
            onClose={() => toast.dismiss(tTo.id)}
          />
        ));
      }
    } finally {
      setLoading(false);
      setUpdateModalOpen(false);
    }
  };

  const handleCancel = () => {
    if (mode === "edit" && isDirty()) {
      setForm({ ...initialForm });
      setCumulativeFines([...(initialForm.cumulative_fines || [])]);
      setPerDay(initialForm.per_day);
      setSubmitAttempted(false);
      toast.custom((tTo) => (
        <Toast
          type="warning"
          message={t('feesMaster.form.toast.reset')}
          subText=""
          onClose={() => toast.dismiss(tTo.id)}
        />
      ));
    } else {
      router.push("/school-admin/fees-details/fees-master");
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
            <FormField label={t('feesMaster.form.feesGroup')} className="w-full">
              <div className="relative">
                <select
                  name="fees_group"
                  value={form.fees_group}
                  onChange={handleChange}
                  className={`w-full h-10 border border-gray-200 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD]${loading ? 'opacity-50' : ''}`}
                  disabled={loading}
                >
                  <option value="" className="text-sm">{t('feesMaster.assign.criteria.selectOption')}</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id} className="text-sm">{g.name}</option>
                  ))}
                </select>
              </div>
              {formErrors.fees_group && <p className="text-sm text-red-500 mt-1">{formErrors.fees_group}</p>}
            </FormField>
            <FormField label={t('feesMaster.form.feesType')} className="w-full">
              <div className="relative">
                <select
                  name="fees_type"
                  value={form.fees_type}
                  onChange={handleChange}
                  className={`w-full h-10 border border-gray-200 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] ${loading ? 'opacity-50' : ''}`}
                  disabled={loading}
                >
                  <option value="" className="text-sm">{t('feesMaster.assign.criteria.selectOption')}</option>
                  {types.map((t) => (
                    <option key={t.id} value={t.id} className="text-sm">{t.name}</option>
                  ))}
                </select>
              </div>
              {formErrors.fees_type && <p className="text-sm text-red-500 mt-1">{formErrors.fees_type}</p>}
            </FormField>
            <FormField label={t('feesMaster.form.dueDate')} className="w-full">
              <div className="relative">
                <Input
                  type="date"
                  name="due_date"
                  value={form.due_date}
                  onChange={handleChange}
                  className={`w-full h-10 border border-gray-200 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] ${loading ? 'opacity-50' : ''}`}
                  disabled={loading}
                />
              </div>
              {formErrors.due_date && <p className="text-sm text-red-500 mt-1">{formErrors.due_date}</p>}
            </FormField>
            <FormField label={`${t('feesMaster.form.amount')} (${currencySymbol})`} className="w-full">
              <div className="relative">
                <Input
                  type="number"
                  name="amount"
                  value={form.amount}
                  onChange={handleChange}
                  placeholder={t('feesMaster.form.amountPlaceholder')}
                  className={`w-full h-10 border border-gray-200 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] ${loading ? 'opacity-50' : ''}`}
                  disabled={loading}
                />
              </div>
              {formErrors.amount && <p className="text-sm text-red-500 mt-1">{formErrors.amount}</p>}
            </FormField>
            <FormField label={t('feesMaster.form.fineType')} className="w-full">
              <div className="flex flex-wrap gap-4">
                {fineTypes.map((ft) => (
                  <label key={ft.value} className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="fine_type"
                      value={ft.value}
                      checked={form.fine_type === ft.value}
                      onChange={handleRadioChange}
                      className="h-4 w-4 focus:ring-2 focus:ring-[#4E99AD]"
                      disabled={loading}
                    />
                    {ft.value === 'percentage' ? t('feesMaster.form.percentage') : ft.value === 'fixed' ? t('feesMaster.form.fixed') : ft.value === 'cumulative' ? t('feesMaster.form.cumulative') : 'None'}
                  </label>
                ))}
              </div>
            </FormField>
            {form.fine_type === "percentage" && (
              <FormField label={t('feesMaster.form.percentage')} className="w-full">
                <div className="relative">
                  <Input
                    type="number"
                    name="fine_percentage"
                    value={form.fine_percentage}
                    onChange={handleChange}
                    placeholder={t('feesMaster.form.percentagePlaceholder')}
                    className={`w-full h-10 border border-gray-200 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] transition-transform hover:scale-[1.01] ${loading ? 'opacity-50' : ''}`}
                    disabled={loading}
                  />
                </div>
                {formErrors.fine_percentage && <p className="text-sm text-red-500 mt-1">{formErrors.fine_percentage}</p>}
              </FormField>
            )}
            {form.fine_type === "fixed" && (
              <FormField label={`${t('feesMaster.form.fixed')} (${currencySymbol})`} className="w-full">
                <div className="relative">
                  <Input
                    type="number"
                    name="fine_fixed"
                    value={form.fine_fixed}
                    onChange={handleChange}
                    placeholder={t('feesMaster.form.fixedPlaceholder')}
                    className={`w-full h-10 border border-gray-200 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] transition-transform hover:scale-[1.01] ${loading ? 'opacity-50' : ''}`}
                    disabled={loading}
                  />
                </div>
                {formErrors.fine_fixed && <p className="text-sm text-red-500 mt-1">{formErrors.fine_fixed}</p>}
              </FormField>
            )}
            {form.fine_type === "cumulative" && (
              <FormField label={t('feesMaster.form.cumulative')} className="w-full">
                <div className="flex items-center gap-4 mb-4">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={perDay}
                      onChange={e => setPerDay(e.target.checked)}
                      className="h-4 w-4 focus:ring-2 focus:ring-[#4E99AD]"
                      disabled={loading}
                    />
                    {t('feesMaster.form.perDay')}
                  </label>
                  <button
                    type="button"
                    className={`px-3 py-1.5 bg-gray-200 rounded text-sm ${loading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-300'}`}
                    onClick={handleAddCumulativeFine}
                    disabled={loading}
                  >
                    {t('feesMaster.form.addFine')}
                  </button>
                </div>
                {cumulativeFines.length === 0 ? (
                  <p className="text-sm text-gray-500">{t('feesMaster.form.noCumulativeFines')}</p>
                ) : (
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead>
                      <tr>
                        <th className="px-2 py-1 text-left text-xs font-medium text-gray-500 uppercase">{t('feesMaster.form.table.totalOverdue')}</th>
                        <th className="px-2 py-1 text-left text-xs font-medium text-gray-500 uppercase">{t('feesMaster.form.table.fineAmount')}</th>
                        <th className="px-2 py-1 text-left text-xs font-medium text-gray-500 uppercase">{t('feesMaster.form.table.action')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cumulativeFines.map((row, idx) => (
                        <tr key={idx} className="hover:bg-gray-50">
                          <td className="px-2 py-1">
                            <div className="relative">
                              <Input
                                type="number"
                                value={row.total_overdue}
                                onChange={e => handleCumulativeFineChange(idx, 'total_overdue', e.target.value)}
                                className={`w-24 h-8 border border-gray-200 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] transition-transform hover:scale-[1.01] ${loading ? 'opacity-50' : ''}`}
                                disabled={loading}
                              />
                              {formErrors[`cumulative_fines_${idx}_total_overdue`] && (
                                <p className="text-sm text-red-500 mt-1">{formErrors[`cumulative_fines_${idx}_total_overdue`]}</p>
                              )}
                            </div>
                          </td>
                          <td className="px-2 py-1">
                            <div className="relative">
                              <Input
                                type="number"
                                value={row.fine_amount}
                                onChange={e => handleCumulativeFineChange(idx, 'fine_amount', e.target.value)}
                                className={`w-24 h-8 border border-gray-200 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] transition-transform hover:scale-[1.01] ${loading ? 'opacity-50' : ''}`}
                                disabled={loading}
                              />
                              {formErrors[`cumulative_fines_${idx}_fine_amount`] && (
                                <p className="text-sm text-red-500 mt-1">{formErrors[`cumulative_fines_${idx}_fine_amount`]}</p>
                              )}
                            </div>
                          </td>
                          <td className="px-2 py-1">
                            <button
                              type="button"
                              onClick={() => handleRemoveCumulativeFine(idx)}
                              className={`text-gray-400 hover:text-red-700 ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
                              disabled={loading}
                            >
                              <RiDeleteBin5Fill size={22} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </FormField>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="submit"
                disabled={loading || (mode === "edit" && !isDirty())}
                className={`bg-[#4E99AD] text-white px-4 py-1.5 rounded-md text-sm ${loading || (mode === "edit" && !isDirty()) ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-md'}`}
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    {t('feesMaster.form.buttons.saving')}
                  </span>
                ) : mode === "create" ? t('feesMaster.form.buttons.save') : t('feesMaster.form.buttons.update')}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="bg-gray-500 text-white px-4 py-1.5 rounded-md text-sm hover:shadow-md"
              >
                {mode === "edit" && isDirty() ? t('feesMaster.form.buttons.cancel') : t('feesMaster.form.buttons.back')}
              </button>
            </div>
          </Stack>
        </form>
      </section>

      <ConfirmModal
        isOpen={updateModalOpen}
        onClose={() => setUpdateModalOpen(false)}
        onConfirm={performUpdate}
        title={t('feesMaster.form.confirm.updateTitle')}
        message={t('feesMaster.form.confirm.updateMessage')}
        confirmLabel={t('feesMaster.form.confirm.yesUpdate')}
        cancelLabel={t('feesMaster.form.confirm.cancel')}
        type="save"
      />
    </Stack>
  );
};

export default FeesMasterForm;