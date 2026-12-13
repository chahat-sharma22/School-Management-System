"use client";

import React, { useState, useEffect } from "react";
import { MdInventory } from "react-icons/md";
import { z } from "zod";
import FormInput from "@/shared/core/FormInput";
import dayjs from "dayjs";
import toast from "react-hot-toast";
import Toast from "@/shared/customComponents/Toast";
import { useTranslation } from "react-i18next";
import { ItemStore } from "@/shared/services/inventory/itemStore";
import {
  fetchItemCategories,
  fetchItems,
} from "@/shared/services/inventory/issueItems";
import {
  fetchSuppliers,
  createStockItem,
  StockItemPayload,
} from "@/shared/services/inventory/stockItems";
import { fetchItemStores } from "@/shared/services/inventory/itemStore";
import { fileToBase64 } from "@/lib/utils";
import { all } from "axios";
import { useCurrencyStore } from "@/lib/store/currencyStore"

// Validation Schema - will be created inside component to use translations
export type StockItemFormData = {
  ItemCategory: string;
  Item: string;
  Supplier: string;
  Store: string;
  Quantity: string;
  PurchasePrice: string;
  Date: string;
  AttachDocuments?: string;
  Description?: string;
};

interface StockItemsFormProps {
  editingItem: StockItemFormData & { Id?: number } | null;
  onClose: () => void;
  onSuccess: () => void;
}

const StockItemsForm: React.FC<StockItemsFormProps> = ({
  editingItem,
  onClose,
  onSuccess,
}) => {
  const { t } = useTranslation();
  
  // Validation Schema
  const schema = z.object({
    ItemCategory: z.string().min(1, t("inventory.addItemStock.form.validation.itemCategoryRequired")),
    Item: z.string().min(1, t("inventory.addItemStock.form.validation.itemRequired")),
    Supplier: z.string().min(1, t("inventory.addItemStock.form.validation.supplierRequired")),
    Store: z.string().min(1, t("inventory.addItemStock.form.validation.storeRequired")),
    Quantity: z.string().min(1, t("inventory.addItemStock.form.validation.quantityRequired")),
    PurchasePrice: z.string().min(1, t("inventory.addItemStock.form.validation.purchasePriceRequired")),
    Date: z.string().min(1, t("inventory.addItemStock.form.validation.dateRequired")),
    AttachDocuments: z.string().optional(),
    Description: z.string().optional(),
  });

  const [form, setForm] = useState<StockItemFormData>({
    ItemCategory: "",
    Item: "",
    Supplier: "",
    Store: "",
    Quantity: "",
    PurchasePrice: "",
    Date: dayjs().format("YYYY-MM-DD"),
    AttachDocuments: "",
    Description: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [itemCategories, setItemCategories] = useState<{ id: number; name: string }[]>([]);
  const [items, setItems] = useState<{ id: number; name: string; category: number }[]>([]);
  const [suppliers, setSuppliers] = useState<{ id: number; name: string }[]>([]);
  const [stores, setStores] = useState<ItemStore[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [dropdownsLoaded, setDropdownsLoaded] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";

  console.log("This is ediiting item: ", editingItem)
  // Fetch dropdown data
  useEffect(() => {
    const loadDropdowns = async () => {
      try {
        const [categories, supplierList, storeList] = await Promise.all([
          fetchItemCategories(),
          fetchSuppliers(),
          fetchItemStores(),
        ]);
        setItemCategories(categories);
        setSuppliers(supplierList);
        setStores(storeList.data); // Extract the data array
        setDropdownsLoaded(true);
      } catch (err) {
        console.error(err);
        // toast.error("Failed to fetch dropdown data");
          toast.custom((toastId) => <Toast type="error" message={t("inventory.addItemStock.toast.fetchDropdownFailed")} onClose={() => toast.dismiss(toastId.id)} />)

      }
    };
    loadDropdowns();
  }, []);

  // Initialize form when editing and dropdowns are loaded
  useEffect(() => {
    if (editingItem && dropdownsLoaded) {
      // Validate that the editingItem values match available options
      const validatedForm: StockItemFormData = {
        ItemCategory:
          itemCategories.some((c) => String(c.id) === String(editingItem.ItemCategory))
            ? String(editingItem.ItemCategory)
            : "",
        Item: "", // Item will be set after fetching items based on ItemCategory
        Supplier: suppliers.some((s) => String(s.id) === String(editingItem.Supplier))
          ? String(editingItem.Supplier)
          : "",
        Store: stores.some((s) => String(s.id) === String(editingItem.Store))
          ? String(editingItem.Store)
          : "",
        Quantity: String(editingItem.Quantity || ""),
        PurchasePrice: String(editingItem.PurchasePrice || ""),
        Date: editingItem.Date || dayjs().format("YYYY-MM-DD"),
        AttachDocuments: editingItem.AttachDocuments || "",
        Description: editingItem.Description || "",
      };
      setForm(validatedForm);
      setSelectedFile(null); // Reset file when editing
    } else if (!editingItem) {
      // Reset file when not editing
      setSelectedFile(null);
    }
  }, [editingItem, dropdownsLoaded, itemCategories, suppliers, stores]);

  // Fetch items whenever category changes or when editing
  useEffect(() => {
    if (!form.ItemCategory && !editingItem?.ItemCategory) return;

    const loadItems = async () => {
      setLoadingItems(true);
      try {
        const allItems = await fetchItems();
        const categoryId = Number(form.ItemCategory || editingItem?.ItemCategory);
        const categoryItems = allItems.filter(
          (item: any) => item.category === categoryId
        );
        setItems(categoryItems);

        // If editing, set the Item field if it matches an available option
        if (editingItem && categoryItems.length > 0) {
          const itemExists = categoryItems.some(
            (item: any) => String(item.id) === String(editingItem.Item)
          );
          setForm((prev) => ({
            ...prev,
            Item: itemExists ? String(editingItem.Item) : "",
          }));
        }
      } catch (err) {
        console.error(err);
        // toast.error("Failed to load items for selected category");
        toast.custom((toastId) => <Toast type="error" message={t("inventory.addItemStock.toast.loadItemsFailed")} onClose={() => toast.dismiss(toastId.id)} />)

      } finally {
        setLoadingItems(false);
      }
    };

    loadItems();
  }, [form.ItemCategory, editingItem, setItems]);

  // File Change Handler
  const handleFileChange = async (value: any) => {
    const file = value as File | null;
    console.log("file chosen", file);
    if (file) {
      setSelectedFile(file);
      
      try {
        // Convert to base64
        const base64 = await fileToBase64(file);
        setForm((prev) => ({
          ...prev,
          AttachDocuments: base64
        }));
      } catch (error) {
        console.error('Error converting file to base64:', error);
        toast.custom((toastId) => (
          <Toast 
            type="error" 
            message={t("inventory.addItemStock.toast.fileProcessingError")}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
      }
    } else {
      setSelectedFile(null);
      setForm((prev) => ({
        ...prev,
        AttachDocuments: ""
      }));
    }
  };

  // Field Change Handler
  const handleFieldChange = (name: keyof StockItemFormData, value: any) => {
    let val = "";
    if (value instanceof File) {
      // Handle file uploads separately
      if (name === "AttachDocuments") {
        handleFileChange(value);
        return;
      }
      val = value.name;
    } else if (dayjs.isDayjs(value)) val = value.format("YYYY-MM-DD");
    else if (value !== undefined && value !== null) val = value.toString();

    setForm((prev) => ({
      ...prev,
      [name]: val,
      // Reset Item when ItemCategory changes
      ...(name === "ItemCategory" ? { Item: "" } : {}),
    }));
  };

  const handleQuantityChange = (delta: number) => {
    const newQty = Number(form.Quantity || 0) + delta;
    if (newQty >= 0) handleFieldChange("Quantity", newQty);
  };

  // Form Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      parsed.error.errors.forEach((err) => {
        if (err.path[0]) fieldErrors[err.path[0] as string] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }
    setErrors({});

    setIsSubmitting(true);
    try {
      const payload: StockItemPayload = {
        item: Number(form.Item),
        category: Number(form.ItemCategory),
        supplier: Number(form.Supplier),
        store: Number(form.Store),
        quantity: Number(form.Quantity),
        purchase_price: Number(form.PurchasePrice),
        ...(form.Description ? { description: form.Description } : {}),
        ...(form.AttachDocuments
          ? { 
              document_upload: form.AttachDocuments, 
              document_filename: selectedFile?.name || "document.pdf" 
            }
          : {}),
      };

      if (editingItem?.Id) {
        // toast.success("Stock item updated successfully");
       toast.custom((toastId) => <Toast type="success" message={t("inventory.addItemStock.toast.updated")} onClose={() => toast.dismiss(toastId.id)} />)

      } else {
        await createStockItem(payload);
        // toast.success("Stock item added successfully");
        toast.custom((toastId) => <Toast type="success" message={t("inventory.addItemStock.toast.added")} onClose={() => toast.dismiss(toastId.id)} />)

      }

      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      // toast.error("Failed to save stock item");
       toast.custom((toastId) => <Toast type="error" message={t("inventory.addItemStock.toast.saveFailed")} onClose={() => toast.dismiss(toastId.id)} />)

    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <div className="rounded-full bg-blue-200 text-[#4E99AD] p-3">
          <MdInventory size={28} />
        </div>
        <div>
          <h1 className="text-2xl font-semibold">{editingItem ? t("inventory.addItemStock.form.editTitle") : t("inventory.addItemStock.form.addTitle")}</h1>
          <p className="text-gray-500 text-sm mt-1">{t("inventory.addItemStock.form.subtitle")}</p>
        </div>
      </div>

      {/* Form Fields */}
      {/* Form Fields */}
<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
  {/* Item Category */}
  <div>
    <FormInput
      type="select"
      label={t("inventory.addItemStock.form.itemCategory")}
      value={form.ItemCategory}
      onChange={(val) => handleFieldChange("ItemCategory", val)}
      options={itemCategories.map((c) => ({ value: String(c.id), label: c.name }))}
      placeholder={t("inventory.addItemStock.form.selectCategory")}
      required
    />
    {errors.ItemCategory && (
      <p className="text-red-500 text-xs mt-1">{errors.ItemCategory}</p>
    )}
  </div>

  {/* Item */}
  <div>
    <FormInput
      type="select"
      label={t("inventory.addItemStock.form.item")}
      value={form.Item}
      onChange={(val) => handleFieldChange("Item", val)}
      options={items.map((i) => ({ value: String(i.id), label: i.name }))}
      required
      placeholder={t("inventory.addItemStock.form.selectItem")}
      disabled={!form.ItemCategory || loadingItems}
    />
    {errors.Item && <p className="text-red-500 text-xs mt-1">{errors.Item}</p>}
  </div>

  {/* Supplier */}
  <div>
    <FormInput
      type="select"
      label={t("inventory.addItemStock.form.supplier")}
      value={form.Supplier}
      onChange={(val) => handleFieldChange("Supplier", val)}
      options={suppliers.map((s) => ({ value: String(s.id), label: s.name }))}
      placeholder={t("inventory.addItemStock.form.selectSupplier")}
      required
    />
    {errors.Supplier && (
      <p className="text-red-500 text-xs mt-1">{errors.Supplier}</p>
    )}
  </div>

  {/* Store */}
  <div>
    <FormInput
      type="select"
      label={t("inventory.addItemStock.form.store")}
      value={form.Store}
      onChange={(val) => handleFieldChange("Store", val)}
      options={stores.map((s) => ({ value: String(s.id), label: s.storeName }))}
      placeholder={t("inventory.addItemStock.form.selectStore")}
      required
    />
    {errors.Store && <p className="text-red-500 text-xs mt-1">{errors.Store}</p>}
  </div>

  {/* Quantity */}
  <div>
    <label className="mb-1 font-medium">{t("inventory.addItemStock.form.quantity")}</label>
    <div className="flex items-center gap-2">
      <button
        type="button"
        className="px-2 py-1 bg-gray-200"
        onClick={() => handleQuantityChange(-1)}
      >
        -
      </button>
      <FormInput
        type="number"
        value={form.Quantity}
        onChange={(val) => handleFieldChange("Quantity", val)}
      />
      <button
        type="button"
        className="px-2 py-1 bg-gray-200"
        onClick={() => handleQuantityChange(1)}
      >
        +
      </button>
    </div>
    {errors.Quantity && (
      <p className="text-red-500 text-xs mt-1">{errors.Quantity}</p>
    )}
  </div>

  {/* Purchase Price */}
  <div>
    <FormInput
      type="number"
      label={t("inventory.addItemStock.form.purchasePrice", { currency: currencySymbol })}
      value={form.PurchasePrice}
      onChange={(val) => handleFieldChange("PurchasePrice", val)}
      required
    />
    {errors.PurchasePrice && (
      <p className="text-red-500 text-xs mt-1">{errors.PurchasePrice}</p>
    )}
  </div>

  {/* Date */}
  <div>
    <FormInput
      type="date"
      label={t("inventory.addItemStock.form.purchaseDate")}
      value={form.Date}
      onChange={(val) => handleFieldChange("Date", val)}
      required
    />
    {errors.Date && <p className="text-red-500 text-xs mt-1">{errors.Date}</p>}
  </div>
   <FormInput
      type="textarea"
      label={t("inventory.addItemStock.form.description")}
      value={form.Description}
      onChange={(val) => handleFieldChange("Description", val)}
      
    />

  {/* Attach Documents */}
   <div className="md:col-span-2"></div>
  <div>
    <FormInput
      type="file"
      label={t("inventory.addItemStock.form.attachDocuments")}
      value={selectedFile}
      onChange={handleFileChange}
      accept="*/*"
      maxFileSize={10 * 1024 * 1024} // 10MB
    />
  </div>
  </div>
  


      {/* Buttons */}
      <div className="flex justify-end gap-4 mt-4">
        <button 
          type="submit" 
          className={`px-6 py-2 text-white rounded flex items-center gap-2 ${
            isSubmitting 
              ? 'bg-[#4E99AD] cursor-not-allowed' 
              : 'bg-[#4E99AD] hover:bg-[#4E99AD]'
          }`}
          disabled={isSubmitting}
        >
          {isSubmitting && (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          )}
          {isSubmitting 
            ? (editingItem ? t("inventory.addItemStock.form.updating") : t("inventory.addItemStock.form.adding")) 
            : (editingItem ? t("inventory.addItemStock.form.update") : t("inventory.addItemStock.form.addItem"))
          }
        </button>
        <button 
          type="button" 
          onClick={onClose} 
          className="px-6 py-2 bg-gray-200 rounded hover:bg-gray-300"
          disabled={isSubmitting}
        >
          {t("inventory.addItemStock.form.cancel")}
        </button>
      </div>
    </form>
  );
};

export default StockItemsForm;