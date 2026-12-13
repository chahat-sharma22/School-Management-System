"use client";

import React, { useState } from "react";
import { MdInventory } from "react-icons/md";
import Button from "@/components/ui/Button";
import FormInput from "@/shared/core/FormInput";
import { z } from "zod";
import { ItemSupplierData } from "@/app/school-admin/inventory/item-supplier/ItemSupplierTable/page";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

/* Props */
interface ItemSupplierFormProps {
  defaultValues?: Partial<ItemSupplierData>;
  editingItem?: ItemSupplierData | null;
  onSubmit: (data: Omit<ItemSupplierData, "Id">) => void;
  onCancel: () => void;
}

const ItemSupplierForm: React.FC<ItemSupplierFormProps> = ({
  defaultValues = {},
  editingItem,
  onSubmit,
  onCancel,
}) => {
  const { t } = useTranslation();
  
  /* Validation Schema */
  const schema = z.object({
    Name: z.string().min(1, t("inventory.itemSupplier.form.validation.nameRequired")),
    Phone: z.string().optional(),
    Email: z.string().optional(),
    Address: z.string().optional(),
    ContactPersonName: z.string().optional(),
    ContactPersonPhone: z.string().optional(),
    ContactPersonEmail: z.string().optional(),
    Description: z.string().optional(),
  });

  const [form, setForm] = useState<Omit<ItemSupplierData, "Id">>({
    Name: "",
    Phone: "",
    Email: "",
    Address: "",
    ContactPersonName: "",
    ContactPersonPhone: "",
    ContactPersonEmail: "",
    Description: "",
    ...defaultValues,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Handle input changes
  const handleChange = (
    name: keyof Omit<ItemSupplierData, "Id">,
    value: string | number | null | undefined
  ) => {
    setForm((prev) => ({
      ...prev,
      [name]: value ?? "",
    }));
  };

  // Handle form submit
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = schema.safeParse(form);
    if (!result.success) {
      const err: Record<string, string> = {};
      result.error.errors.forEach((e) => {
        if (e.path[0]) err[e.path[0] as string] = e.message;
      });
      setErrors(err);
      return;
    }
    setErrors({});
    onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded shadow-md p-6">
      {/* Header */}
      <div className="flex items-center mb-6 pb-3">
        <div className="rounded-full text-[#4E99AD] bg-blue-100 m-4 p-3">
          <MdInventory size={28} />
        </div>
        <div>
          <h1 className="text-2xl font-semibold">{t("inventory.itemSupplier.form.title")}</h1>
          <p className="text-gray-400 text-sm mt-1">{t("inventory.itemSupplier.form.subtitle")}</p>
        </div>
      </div>

      {/* Form Fields */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Name */}
        <div>
          <FormInput
            type="text"
            label={t("inventory.itemSupplier.form.name")}
            required
            value={form.Name}
            placeholder={t("inventory.itemSupplier.form.namePlaceholder")}
            onChange={(val) => handleChange("Name", String(val))}
          />
          {errors.Name && <p className="text-red-500 text-xs mt-1">{errors.Name}</p>}
        </div>

        {/* Phone */}
        <div>
          <FormInput
            type="text"
            label={t("inventory.itemSupplier.form.phone")}
            value={form.Phone}
            placeholder={t("inventory.itemSupplier.form.phonePlaceholder")}
            onChange={(val) => handleChange("Phone", String(val))}
          />
          {errors.Phone && <p className="text-red-500 text-xs mt-1">{errors.Phone}</p>}
        </div>

        {/* Email */}
        <div>
          <FormInput
            type="email"
            label={t("inventory.itemSupplier.form.email")}
            value={form.Email}
            placeholder={t("inventory.itemSupplier.form.emailPlaceholder")}
            onChange={(val) => handleChange("Email", String(val))}
          />
          {errors.Email && <p className="text-red-500 text-xs mt-1">{errors.Email}</p>}
        </div>

        {/* Address */}
        <div>
          <FormInput
            type="text"
            label={t("inventory.itemSupplier.form.address")}
            value={form.Address}
            placeholder={t("inventory.itemSupplier.form.addressPlaceholder")}
            onChange={(val) => handleChange("Address", String(val))}
          />
          {errors.Address && <p className="text-red-500 text-xs mt-1">{errors.Address}</p>}
        </div>

        {/* Contact Person Name */}
        <div>
          <FormInput
            type="text"
            label={t("inventory.itemSupplier.form.contactPersonName")}
            value={form.ContactPersonName}
            placeholder={t("inventory.itemSupplier.form.contactPersonNamePlaceholder")}
            onChange={(val) => handleChange("ContactPersonName", String(val))}
          />
          {errors.ContactPersonName && (
            <p className="text-red-500 text-xs mt-1">{errors.ContactPersonName}</p>
          )}
        </div>

        {/* Contact Person Phone */}
        <div>
          <FormInput
            type="text"
            label={t("inventory.itemSupplier.form.contactPersonPhone")}
            value={form.ContactPersonPhone}
            placeholder={t("inventory.itemSupplier.form.contactPersonPhonePlaceholder")}
            onChange={(val) => handleChange("ContactPersonPhone", String(val))}
          />
          {errors.ContactPersonPhone && (
            <p className="text-red-500 text-xs mt-1">{errors.ContactPersonPhone}</p>
          )}
        </div>

        {/* Contact Person Email */}
        <div>
          <FormInput
            type="email"
            label={t("inventory.itemSupplier.form.contactPersonEmail")}
            value={form.ContactPersonEmail}
            placeholder={t("inventory.itemSupplier.form.contactPersonEmailPlaceholder")}
            onChange={(val) => handleChange("ContactPersonEmail", String(val))}
          />
          {errors.ContactPersonEmail && (
            <p className="text-red-500 text-xs mt-1">{errors.ContactPersonEmail}</p>
          )}
        </div>

        {/* Description */}
        <div>
          <FormInput
            type="textarea"
            label={t("inventory.itemSupplier.form.description")}
            value={form.Description}
            placeholder={t("inventory.itemSupplier.form.descriptionPlaceholder")}
            onChange={(val) => handleChange("Description", String(val))}
          />
          {errors.Description && (
            <p className="text-red-500 text-xs mt-1">{errors.Description}</p>
          )}
        </div>
      </div>

      {/* Buttons */}
      <div className="flex gap-4 mt-6 justify-end">
        <Button type="submit">{editingItem ? t("inventory.itemSupplier.form.update") : t("inventory.itemSupplier.form.add")}</Button>
        <Button variant="outlined" onClick={onCancel}>
          {t("inventory.itemSupplier.form.cancel")}
        </Button>
      </div>
    </form>
  );
};

export default ItemSupplierForm;
