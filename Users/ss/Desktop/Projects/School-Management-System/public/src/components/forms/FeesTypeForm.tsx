import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { createFeesType, getFeesTypeById, updateFeesType } from "@/lib/api/fees-type";
import toast from 'react-hot-toast';
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/Input";

interface FeesTypeFormProps {
  mode: "create" | "edit";
  id?: string;
  onSuccess?: () => void;
}

const FeesTypeForm: React.FC<FeesTypeFormProps> = ({ mode, id, onSuccess }) => {
  const router = useRouter();
  const { t } = useTranslation();
  const [form, setForm] = useState({ name: "", fees_code: "", description: "" });
  const [initialForm, setInitialForm] = useState({ name: "", fees_code: "", description: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fetching, setFetching] = useState(false);
  const [validation, setValidation] = useState({ name: "", fees_code: "" });
  const [touched, setTouched] = useState({ name: false, fees_code: false });
  const [submitAttempted, setSubmitAttempted] = useState(false);

  useEffect(() => {
    if (mode === "edit" && id) {
      setFetching(true);
      getFeesTypeById(id)
        .then((data: any) => {
          const loaded = {
            name: data.name || "",
            fees_code: data.fees_code || "",
            description: data.description || ""
          };
          setForm(loaded);
          setInitialForm(loaded);
        })
        .catch(() => setError(t("common.error")))
        .finally(() => setFetching(false));
    }
  }, [mode, id]);

  // Validation: Name = letters, numbers, spaces, hyphens, and parentheses allowed
  const nameRegex = /^[A-Za-z0-9\-() ]+$/;
  const alphanumDashRegex = /^[A-Za-z0-9 \-]+$/;
  const validate = (values = form) => {
    const v = { name: "", fees_code: "" };
    if (!values.name.trim()) v.name = t("feesDetails.type.form.validation.nameRequired");
    else if (!nameRegex.test(values.name.trim())) v.name = t("feesDetails.type.form.validation.namePattern");
    if (!values.fees_code.trim()) v.fees_code = t("feesDetails.type.form.validation.codeRequired");
    else if (!alphanumDashRegex.test(values.fees_code.trim())) v.fees_code = t("feesDetails.type.form.validation.codeRequired");
    return v;
  };

  const isDirty = () =>
    form.name !== initialForm.name ||
    form.fees_code !== initialForm.fees_code ||
    form.description !== initialForm.description;

  // Live validation as user types
  useEffect(() => {
    setValidation(validate(form));
    // eslint-disable-next-line
  }, [form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setTouched({ ...touched, [e.target.name]: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitAttempted(true);
    const v = validate();
    setValidation(v);
    if (v.name || v.fees_code) return;
    setLoading(true);
    setError(null);
    try {
      if (mode === "create") {
       const res= await createFeesType(form);
       console.log("res-->",res.message);
       
        
        
        setForm({ name: "", fees_code: "", description: "" });
        setTouched({ name: false, fees_code: false });
        setSubmitAttempted(false);
        toast.success("Fees type created successfully!");
      } else if (id) {
        await updateFeesType(id, form);
        toast.success("Fees type updated successfully!");
        setInitialForm(form); // reset dirty state
      }
      if (onSuccess) onSuccess();
    } catch (err) {
      let errorMessage = t("feesDetails.type.toast.loadError", { defaultValue: "Failed to save fees type" });
      if (err instanceof Error && err.message) {
        errorMessage = err.message;
      }
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (isDirty()) {
      setForm(initialForm);
      setTouched({ name: false, fees_code: false });
      setSubmitAttempted(false);
      toast("Changes reset.");
    } else {
      router.push("/school-admin/fees-details/fees-type");
    }
  };

  if (fetching) return <div className="text-center py-8">{t("feesDetails.common.loading")}</div>;

  const isSubmitDisabled =
    loading ||
    !!validation.name ||
    !!validation.fees_code ||
    (mode === "edit" && !isDirty());

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 space-y-6 w-full">
      {error && <div className="text-red-500 text-sm mb-2">{error}</div>}
      <div className="space-y-2">
        <label className="block font-semibold text-gray-800 mb-1">
          {t("feesDetails.common.name")} <span className="text-red-600">*</span>
        </label>
        <Input
          name="name"
          value={form.name}
          onChange={handleChange}
          onBlur={handleBlur}
          required
          error={validation.name && (touched.name || submitAttempted) ? validation.name : undefined}
          placeholder={t("feesDetails.type.form.namePlaceholder")}
          autoComplete="off"
        />
      </div>
      <div className="space-y-2">
        <label className="block font-semibold text-gray-800 mb-1">
          {t("feesDetails.type.form.codeLabel")} <span className="text-red-600">*</span>
        </label>
        <Input
          name="fees_code"
          value={form.fees_code}
          onChange={handleChange}
          onBlur={handleBlur}
          required
          error={validation.fees_code && (touched.fees_code || submitAttempted) ? validation.fees_code : undefined}
          placeholder={t("feesDetails.type.form.codePlaceholder")}
          autoComplete="off"
        />
      </div>
      <div className="space-y-2">
        <label className="block font-semibold text-gray-800 mb-1">{t("feesDetails.common.description")}</label>
        <textarea
          name="description"
          value={form.description}
          onChange={handleChange}
          onBlur={handleBlur}
          className="flex h-24 w-full rounded-md border border-gray-300 bg-transparent px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4E99AD] disabled:cursor-not-allowed disabled:opacity-50"
          placeholder={t("feesDetails.type.form.descriptionPlaceholder")}
        />
      </div>
      <div className="flex gap-2 pt-2">
        <button
          type="button"
          className="px-4 py-2 rounded text-white font-semibold shadow-sm bg-gray-500 hover:bg-gray-600"
          onClick={handleCancel}
          disabled={loading}
        >
          {isDirty() ? t("feesDetails.common.cancel") : t("feesMaster.form.buttons.back")}
        </button>
        <button
          type="submit"
          className={`px-4 py-2 rounded text-white font-semibold shadow-sm ${isSubmitDisabled ? 'bg-gray-400 cursor-not-allowed' : 'bg-[#4E99AD] hover:bg-[#4E99AD]'}`}
          disabled={isSubmitDisabled}
        >
          {loading ? t("feesDetails.common.saving") : mode === "create" ? t("feesDetails.common.save") : t("feesDetails.common.update")}
        </button>
      </div>
    </form>
  );
};

export default FeesTypeForm; 