"use client";

import React, { useState, useRef, useEffect } from "react";
import { MdInventory } from "react-icons/md";
import Button from "@/components/ui/Button";
import FormInput, { FormInputHandle } from "@/shared/core/FormInput";
import toast from "react-hot-toast";
import Toast from "@/shared/customComponents/Toast";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import { IssueItemsData } from "@/app/school-admin/inventory/issue-item/IssueItemTable/ReturnedConfirmation/ReturnConfirmModal";
import {
  fetchItemCategories,
  fetchUserRoles,
  fetchUsersByRoleId,
  fetchUsersIssuedBy,
  fetchItems,
} from "@/shared/services/inventory/issueItems";

interface DropdownOption {
  label: string;
  value: string; // ID as string
  key: string;
}

interface Role {
  name: string;
  id: number;
}

interface Item {
  id: number;
  name: string;
  category: number;
  unit: string;
  description: string;
  available_quantity: number;
  total_quantity: number;
  active: boolean;
}

interface IssueItemsProps {
  form: Omit<IssueItemsData, "Id">;
  editingItems: IssueItemsData | null;
  onChange: (value: string, name: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
// Zod validation - will be created inside component to use translations

const IssueItems: React.FC<IssueItemsProps> = ({
  form,
  onChange,
  onSubmit,
  onCancel,
  editingItems,
}) => {
  const { t } = useTranslation();
  
  // Zod validation
  const issueItemSchema = z.object({
    UserType: z.string().min(1, t("inventory.issueItem.form.validation.userTypeRequired")),
    IssueTo: z.string().min(1, t("inventory.issueItem.form.validation.issueToRequired")),
    IssueBy: z.string().min(1, t("inventory.issueItem.form.validation.issueByRequired")),
    ItemCategory: z.string().min(1, t("inventory.issueItem.form.validation.itemCategoryRequired")),
    Item: z.string().min(1, t("inventory.issueItem.form.validation.itemRequired")),
    Quantity: z.string().min(1, t("inventory.issueItem.form.validation.quantityRequired")),
    IssueDate: z.string().min(1, t("inventory.issueItem.form.validation.issueDateRequired")),
    ReturnDate: z.string().optional(),
    Note: z.string().min(1, t("inventory.issueItem.form.validation.noteRequired")),
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [availableQty, setAvailableQty] = useState<number | null>(null);
  const [loadingItems, setLoadingItems] = useState(false);
  const [userTypes, setUserTypes] = useState<Role[]>([]);
  const [issueTo, setIssueTo] = useState<DropdownOption[]>([]);
  const [issueBy, setIssueBy] = useState<DropdownOption[]>([]);
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [items, setItems] = useState<Item[]>([]);

  // Fetch roles, issuedBy users, and categories
  useEffect(() => {
    const fetchData = async () => {
      try {
        const roles = await fetchUserRoles();
        setUserTypes(roles.filter((r:Role) => r.name !== "Parent" && r.name !== "Student"));

        const issuedByUsers = await fetchUsersIssuedBy();
        setIssueBy(
          issuedByUsers.map((u:any, idx:any) => ({ ...u, key: `issuedby-${idx}` }))
        );

        const itemCategories = await fetchItemCategories();
        setCategories(itemCategories);
      } catch (err) {
        console.error("Error fetching initial data:", err);
        // toast.error("Failed to load initial data");
 toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("inventory.issueItem.toast.fetchInitialDataFailed")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      }
    };
    fetchData();
  }, []);

  // Fetch IssueTo users based on selected UserType
  useEffect(() => {
    const loadUsers = async () => {
      if (!form.UserType) {
        setIssueTo([]);
        return;
      }
      try {
        const users = await fetchUsersByRoleId(Number(form.UserType));
        console.log(form)
        console.log(users,"users");
        const options = users.map((u:any, idx:any) => ({
          label: u.label.trim(),
          value: u.value, // this should be the ID
          key: `user-${idx}`,
        }));
        setIssueTo(options);
          console.log(options,"options");
      } catch (err) {
        console.error(err);
        // toast.error("Failed to load users for selected type");
        toast.custom((toastId) => <Toast type="error" message={t("inventory.issueItem.toast.loadUsersFailed")} onClose={() => toast.dismiss(toastId.id)} />)

      
      }
    };
    loadUsers();
  }, [form.UserType]);

  // Fetch items based on selected category
  useEffect(() => {
    if (!form.ItemCategory) {
      setItems([]);
      return;
    }

    const loadItems = async () => {
      setLoadingItems(true);
      try {
        const allItems: Item[] = await fetchItems();
        const categoryItems = allItems.filter(
          (item) => item.category === Number(form.ItemCategory)
        );
        setItems(categoryItems);
      } catch (err) {
        console.error(err);
        // toast.error("Failed to load items for selected category");
        toast.custom((toastId) => <Toast type="error" message={t("inventory.issueItem.toast.loadItemsFailed")} onClose={() => toast.dismiss(toastId.id)} />)

        
      } finally {
        setLoadingItems(false);
      }
    };
    loadItems();
  }, [form.ItemCategory]);

  // Update available quantity
  useEffect(() => {
    if (!form.Item) {
      setAvailableQty(null);
      return;
    }
    const selectedItem = items.find((i) => String(i.id) === form.Item);
    setAvailableQty(selectedItem?.available_quantity ?? null);
  }, [form.Item, items]);

  // Refs for focus
  const fieldRefs = {
    UserType: useRef<FormInputHandle>(null),
    IssueTo: useRef<FormInputHandle>(null),
    IssueBy: useRef<FormInputHandle>(null),
    ItemCategory: useRef<FormInputHandle>(null),
    Item: useRef<FormInputHandle>(null),
    Quantity: useRef<FormInputHandle>(null),
    IssueDate: useRef<FormInputHandle>(null),
    ReturnDate: useRef<FormInputHandle>(null),
    Note: useRef<FormInputHandle>(null),
  };

  // Field change handler
  const handleFieldChange = (name: string) => (value: any) => {
    const valStr = value == null ? "" : String(value);
    if (name === "Quantity" && availableQty !== null) {
      const entered = Number(valStr);
      if (entered > availableQty) {
        // toast.error(`Unavailable Quantity! Only ${availableQty} available.`);
        toast.custom((toastId) => <Toast type="error" message={t("inventory.issueItem.toast.unavailableQuantity", { available: availableQty })} onClose={() => toast.dismiss(toastId.id)} />)
        return;
      }
    }
    onChange(valStr, name);
  };

  // Form submit handler
  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = issueItemSchema.safeParse(form);

    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      parsed.error.errors.forEach((err) => {
        if (err.path[0]) fieldErrors[err.path[0] as string] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }
    console.log(errors,"errors");


    setErrors({});
    onSubmit(e);
  };
  console.log(issueTo);

  return (
    <form
      onSubmit={handleSubmitForm}
      className="space-y-6 p-6 rounded-2xl shadow-md bg-white"
    >
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <div className="rounded-full bg-[#4E99AD] text-blue-800 p-3">
          <MdInventory size={28} />
        </div>
        <div>
          <h1 className="text-2xl font-semibold">
            {editingItems ? t("inventory.issueItem.form.editTitle") : t("inventory.issueItem.form.addTitle")}
          </h1>
          <p className="text-gray-500 text-sm mt-1">{t("inventory.issueItem.form.subtitle")}</p>
        </div>
      </div>

      {/* Fields */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* User Type */}
        <FormInput
          type="select"
          label={t("inventory.issueItem.form.userType")}
          name="UserType"
          value={form.UserType}
          options={userTypes.map((i) => ({
            label: i.name,
            value: String(i.id), // store ID
            key: `ut-${i.id}`,
          }))}
          placeholder={t("inventory.issueItem.form.selectUserType")}
          onChange={handleFieldChange("UserType")}
          ref={fieldRefs.UserType}
          required
        />

        {/* Issue To */}
        <FormInput
          type="select"
          label={t("inventory.issueItem.form.issueTo")}
          name="IssueTo"
          value={form.IssueTo}
          options={issueTo.map((i,idx) => ({
            label: i.label,
             value: i.value,       // the actual ID to store
    key: i.key || `ut-${idx}`,
          }))}
          placeholder={t("inventory.issueItem.form.selectIssueTo")}
          onChange={handleFieldChange("IssueTo")}
          ref={fieldRefs.IssueTo}
          required
        />

        {/* Issue By */}
        <FormInput
          type="select"
          label={t("inventory.issueItem.form.issueBy")}
          name="IssueBy"
          value={form.IssueBy || ""}
          options={issueBy}
          onChange={handleFieldChange("IssueBy")}
          ref={fieldRefs.IssueBy}
          placeholder={t("inventory.issueItem.form.selectIssuedBy")}
          required
        />

        {/* Item Category */}
        <FormInput
          type="select"
          label={t("inventory.issueItem.form.itemCategory")}
          name="ItemCategory"
          value={form.ItemCategory}
          options={categories.map((i) => ({
            label: i.name,
            value: String(i.id),
            key: `cat-${i.id}`,
          }))}
          placeholder={t("inventory.issueItem.form.selectCategory")}
          onChange={handleFieldChange("ItemCategory")}
          ref={fieldRefs.ItemCategory}
          required
        />

        {/* Item */}
        <FormInput
          type="select"
          label={t("inventory.issueItem.form.item")}
          name="Item"
          value={form.Item}
          options={items.map((i) => ({
            label: i.name,
            value: String(i.id),
            key: `item-${i.id}`,
          }))}
          placeholder={t("inventory.issueItem.form.selectItem")}
          onChange={handleFieldChange("Item")}
          ref={fieldRefs.Item}
          required
        />

        {/* Quantity */}
        <div className="relative">
          <FormInput
            type="number"
            label={t("inventory.issueItem.form.quantity")}
            name="Quantity"
            value={form.Quantity}
            onChange={handleFieldChange("Quantity")}
            ref={fieldRefs.Quantity}
            required
          />
          {availableQty !== null && (
            <p className="text-sm text-gray-600 mt-1">
              {t("inventory.issueItem.form.availableQuantity")}: <span className="font-semibold">{availableQty}</span>
            </p>
          )}
        </div>

        {/* Issue Date */}
        <FormInput
          type="date"
          label={t("inventory.issueItem.form.issueDate")}
          name="IssueDate"
          value={form.IssueDate}
          onChange={handleFieldChange("IssueDate")}
          ref={fieldRefs.IssueDate}
          required
        />

        {/* Return Date */}
        <FormInput
          type="date"
          label={t("inventory.issueItem.form.returnDate")}
          name="ReturnDate"
          value={form.ReturnDate}
          onChange={handleFieldChange("ReturnDate")}
          ref={fieldRefs.ReturnDate}
        />

        {/* Note */}
        <FormInput
          type="textarea"
          label={t("inventory.issueItem.form.note")}
          name="Note"
          value={form.Note}
          onChange={handleFieldChange("Note")}
          ref={fieldRefs.Note}
          required
        />
      </div>

      {/* Buttons */}
      <div className="flex justify-end gap-4 mt-6">
        <Button type="submit">{editingItems ? t("inventory.issueItem.form.updateItem") : t("inventory.issueItem.form.submit")}</Button>
        <button type="button" onClick={onCancel} className="px-6 py-2 bg-gray-200 rounded hover:bg-gray-300">{t("inventory.issueItem.form.cancel")}</button>
      </div>
    </form>
  );
};

export default IssueItems;
