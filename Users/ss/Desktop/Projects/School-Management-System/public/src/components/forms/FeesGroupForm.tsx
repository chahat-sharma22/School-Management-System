import React, { useState, useEffect } from "react";
import { createFeesGroup, getFeesGroupById, updateFeesGroup } from "@/lib/api/fees-group";
import toast from 'react-hot-toast';
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/Input";

interface FeesGroupFormProps {
  mode: "create" | "edit";
  id?: string;
  onSuccess?: () => void;
}

const FeesGroupForm: React.FC<FeesGroupFormProps> = ({ mode, id, onSuccess }) => {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", description: "" });
  const [initialForm, setInitialForm] = useState({ name: "", description: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fetching, setFetching] = useState(false);
  const [validation, setValidation] = useState({ name: "" });
  const [touched, setTouched] = useState({ name: false });
  const [submitAttempted, setSubmitAttempted] = useState(false);

  useEffect(() => {
    if (mode === "edit" && id) {
      setFetching(true);
      getFeesGroupById(id)
        .then((data: any) => {
          const loaded = {
            name: data.name || "",
            description: data.description || ""
          };
          setForm(loaded);
          setInitialForm(loaded);
        })
        .catch(() => setError("Failed to load fees group"))
        .finally(() => setFetching(false));
    }
  }, [mode, id]);

  // Validation: Name = only alphabets
  const alphaRegex = /^[A-Za-z ]+$/;
  const validate = (values = form) => {
    const v = { name: "" };
    if (!values.name.trim()) v.name = "Name is required.";
    else if (!alphaRegex.test(values.name.trim())) v.name = "Name must contain only alphabets.";
    return v;
  };

  const isDirty = () =>
    form.name !== initialForm.name ||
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
    if (v.name) return;
    setLoading(true);
    setError(null);
    try {
      if (mode === "create") {
        await createFeesGroup(form);
        setForm({ name: "", description: "" });
        setTouched({ name: false });
        setSubmitAttempted(false);
        toast.success("Fees group created successfully!");
      } else if (id) {
        await updateFeesGroup(id, form);
        toast.success("Fees group updated successfully!");
        setInitialForm(form); // reset dirty state
      }
      if (onSuccess) onSuccess();
    } catch (err) {
      setError("Failed to save fees group");
      toast.error("Failed to save fees group");
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (isDirty()) {
      if (window.confirm('You have unsaved changes. Are you sure you want to leave?')) {
        router.push("/school-admin/fees-details/fees-group");
      }
    } else {
      router.push("/school-admin/fees-details/fees-group");
    }
  };

  if (fetching) return <div className="text-center py-8">Loading...</div>;

  const isSubmitDisabled =
    loading ||
    !!validation.name ||
    (mode === "edit" && !isDirty());

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 space-y-6 w-full">
      {error && <div className="text-red-500 text-sm mb-2">{error}</div>}
      <div className="space-y-2">
        <label className="block font-semibold text-gray-800 mb-1">
          Name <span className="text-red-600">*</span>
        </label>
        <Input
          name="name"
          value={form.name}
          onChange={handleChange}
          onBlur={handleBlur}
          required
          error={validation.name && (touched.name || submitAttempted) ? validation.name : undefined}
          placeholder="Enter group name"
          autoComplete="off"
        />
      </div>
      <div className="space-y-2">
        <label className="block font-semibold text-gray-800 mb-1">Description</label>
        <textarea
          name="description"
          value={form.description}
          onChange={handleChange}
          onBlur={handleBlur}
          className="flex h-24 w-full rounded-md border border-gray-300 bg-transparent px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4E99AD] disabled:cursor-not-allowed disabled:opacity-50"
          placeholder="Enter description (optional)"
        />
      </div>
      <div className="flex gap-2 pt-2">
        <button
          type="button"
          className="px-4 py-2 rounded text-white font-semibold shadow-sm bg-gray-500 hover:bg-gray-600"
          onClick={handleCancel}
          disabled={loading}
        >
          Back
        </button>
        <button
          type="submit"
          className={`px-4 py-2 rounded text-white font-semibold shadow-sm ${isSubmitDisabled ? 'bg-gray-400 cursor-not-allowed' : 'bg-[#4E99AD] hover:bg-[#4E99AD]'}`}
          disabled={isSubmitDisabled}
        >
          {loading ? "Saving..." : mode === "create" ? "Save" : "Update"}
        </button>
      </div>
    </form>
  );
};

export default FeesGroupForm; 