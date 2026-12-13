"use client";

import React, { useState, useEffect, useMemo } from "react";
import { MdClose } from "react-icons/md";
import Button from "@/components/ui/Button";
import FormInput from "@/shared/core/FormInput";
import Modal from "@/shared/core/Modal";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { ValidationRules } from "@/shared/lib/utils/constants";
import { listTimeZones } from "timezone-support";
import getSymbolFromCurrency from "currency-symbol-map";
import currencyCodes from "currency-codes";
import ConfirmModal from "@/components/ui/ConfirmModal";
import dayjs from "dayjs";

interface SettingFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => void;
  mode: "add" | "edit";
  initialData?: any;
}

interface FormData {
  name: string;
  institution_type: string;
  institution_code: string;
  registration_number: string;
  email: string; // Read-only from localStorage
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

const institutionTypes = [
  { value: "UNIVERSITY", label: "University" },
  { value: "COLLEGE", label: "College" },
  { value: "SCHOOL", label: "School" },
];

export default function SettingForm({ 
  isOpen, 
  onClose, 
  onSubmit, 
  mode, 
  initialData 
}: SettingFormProps): JSX.Element {
  // STEP 1: Initialize form state with default values
  const [formData, setFormData] = useState<FormData>({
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
    end_date: ""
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

  // STEP 2: Validate form function
  const validateForm = (data: FormData): boolean => {
    const requiredFields: (keyof FormData)[] = [
      'name',
      'institution_type', 
      'institution_code',
      'currency',
      'currency_symbol',
      'timezone',
      'session_name',
      'start_date',
      'end_date',
      'email',
    ];

    return requiredFields.every(field => {
      const value = data[field];
      return value && value.trim() !== '';
    });
  };

  // Helper function to convert date object to YYYY-MM-DD string
  const convertDateObjectToString = (dateObj: any): string => {
    if (!dateObj) return "";
    
    // If it's already a string, return it
    if (typeof dateObj === "string") {
      return dateObj;
    }
    
    // If it's a date object with __class__: "date"
    if (dateObj.__class__ === "date" || (dateObj.year && dateObj.month && dateObj.day)) {
      const year = dateObj.year;
      const month = String(dateObj.month).padStart(2, "0");
      const day = String(dateObj.day).padStart(2, "0");
      return `${year}-${month}-${day}`;
    }
    
    // If it's a dayjs object
    if (dateObj && typeof dateObj.format === "function") {
      return dateObj.format("YYYY-MM-DD");
    }
    
    return "";
  };

  // STEP 3: Load email from localStorage and populate form data
  useEffect(() => {
    if (isOpen) {
      // Get email from localStorage
      const userEmail = localStorage.getItem("userEmail") || "";
      
      let newFormData: FormData;
      
      if (mode === "edit" && initialData) {
        // Edit mode: populate with existing data
        // Extract academic year data if available
        const academicYear = initialData.academic_year;
        
        newFormData = {
          ...initialData,
          // Map academic year data to form fields
          session_name: academicYear?.session || initialData.session_name || "",
          start_date: convertDateObjectToString(
            academicYear?.start_date || initialData.start_date
          ),
          end_date: convertDateObjectToString(
            academicYear?.end_date || initialData.end_date
          ),
          // email: userEmail // Always use email from localStorage
        };
      } else {
        // Add mode: reset form with default values
        newFormData = {
          name: "",
          institution_type: "UNIVERSITY",
          institution_code: "",
          registration_number: "",
          email: "", // Set email from localStorage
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
          end_date: ""
        };
      }
      
      setFormData(newFormData);
      
      // Validate form after setting data
      const isValid = validateForm(newFormData);
      setIsFormValid(isValid);
    }
  }, [isOpen, mode, initialData]);

  // STEP 4: Handle input changes
  const handleInputChange = (field: keyof FormData, value: string) => {
    const updated = {
      ...formData,
      [field]: value
    };
    
    // Auto-update currency_symbol when currency changes
    if (field === "currency") {
      const sym = getSymbolFromCurrency(value) || formData.currency_symbol || "$";
      updated.currency_symbol = sym;
    }
    
    setFormData(updated);
    
    // Validate form after each change
    const isValid = validateForm(updated);
    setIsFormValid(isValid);
  };

  // STEP 5: Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfirmOpen(true);
  };

  const handleConfirmSubmit = async () => {
    setConfirmOpen(false);
    setIsSubmitting(true);

    try {
      onSubmit(formData);
      onClose();
    } catch (error) {
      console.error("Form submission error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // STEP 6: Handle modal close
  const handleClose = () => {
    if (!isSubmitting) {
      onClose();
    }
  };

    return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      width="max-w-screen-lg"
      height="max-h-[90vh]"
      title={`${mode === "add" ? "Add New" : "Edit"} Institution Settings`}
      subTitle="Fill in the institution details below"
    >
      {mode === "add" && (
        <div className="mb-6 rounded-md border border-[#4E99AD] bg-[#E8F0FF] p-4 text-[#4E99AD] text-[13.5px] shadow-sm">
          <div className="flex items-start gap-2 mb-1">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#4E99AD] text-white text-xs mt-[1px]">!</span>
            <span className="font-semibold tracking-wide">Note:</span>
          </div>
          <ul className="list-disc pl-7 space-y-1">
            <li><span className="font-medium">Session details, Currency, and Timezone</span> are <span className="font-semibold">not editable</span> after creation.</li>
            <li><span className="font-medium">Tenants cannot be deleted</span>. You can only <span className="font-semibold">activate</span> or <span className="font-semibold">deactivate</span> the business.</li>
          </ul>
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* STEP 7: Basic Information Section */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 border-b border-gray-200 pb-2">
            Basic Information
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormInput
              label="Institution Name"
              name="name"
              type="text"
              value={formData.name}
              onChange={(value) => handleInputChange("name", value as string)}
              placeholder="Enter institution name"
              disabled={isSubmitting}
              required
              validationRules={[ValidationRules.nonempty()]}
            />

            <FormInput
              label="Institution Type"
              name="institution_type"
              type="select"
              value={formData.institution_type}
              onChange={(value) => handleInputChange("institution_type", value as string)}
              options={institutionTypes}
              disabled={isSubmitting}
              required
              validationRules={[ValidationRules.nonempty()]}
            />

            <FormInput
              label="Institution Code"
              name="institution_code"
              type="text"
              value={formData.institution_code}
              onChange={(value) => handleInputChange("institution_code", value as string)}
              placeholder="Enter institution code"
              disabled={isSubmitting}
              required
              validationRules={[ValidationRules.nonempty()]}
            />

            <FormInput
              label="Registration Number"
              name="registration_number"
              type="text"
              value={formData.registration_number}
              onChange={(value) => handleInputChange("registration_number", value as string)}
              placeholder="Enter registration number"
              disabled={isSubmitting}
            />
          </div>
        </div>

        {/* STEP 8: Contact Information Section */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 border-b border-gray-200 pb-2">
            Contact Information
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormInput
              label="Email Address"
              name="email"
              type="email"
              value={formData.email}
              onChange={(value) => handleInputChange("email", value as string)}
              placeholder="Enter email"
              required
              // disabled={true} // Read-only field
              // readOnly
            />

            <FormInput
              label="Phone Number"
              name="phone"
              type="text"
              value={formData.phone}
              onChange={(value) => handleInputChange("phone", value as string)}
              placeholder="Enter 10-digit phone number"
              disabled={isSubmitting}
              limit={10}
              // validationRules={[
              //   ValidationRules.regex(/^\d{10}$/, "Please enter a valid 10-digit phone number")
              // ]}
            />

            <FormInput
              label="Alternate Phone"
              name="alternate_phone"
              type="text"
              value={formData.alternate_phone}
              onChange={(value) => handleInputChange("alternate_phone", value as string)}
              placeholder="Enter alternate phone number"
              disabled={isSubmitting}
              limit={10}
              // validationRules={[
              //   ValidationRules.regex(/^\d{10}$/, "Please enter a valid 10-digit phone number")
              // ]}
            />

            <FormInput
              label="Website"
              name="website"
              type="text"
              value={formData.website}
              onChange={(value) => handleInputChange("website", value as string)}
              placeholder="https://example.com"
              allowedSpecialChars="/._-:"
              disabled={isSubmitting}
              validationRules={[
                ValidationRules.regex(/^https?:\/\/.+/, "Please enter a valid website URL (starting with http:// or https://)")
              ]}
            />
          </div>
        </div>

        {/* STEP 9: Address Information Section */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 border-b border-gray-200 pb-2">
            Address Information
          </h3>
          
          <div className="space-y-4">
            <FormInput
              label="Address"
              name="address"
              type="text"
              value={formData.address}
              onChange={(value) => handleInputChange("address", value as string)}
              placeholder="Enter complete address"
              disabled={isSubmitting}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormInput
                label="City"
                name="city"
                type="text"
                value={formData.city}
                onChange={(value) => handleInputChange("city", value as string)}
                placeholder="Enter city"
                disabled={isSubmitting}
              />

              <FormInput
                label="Province"
                name="province"
                type="text"
                value={formData.province}
                onChange={(value) => handleInputChange("province", value as string)}
                placeholder="Enter province/state"
                disabled={isSubmitting}
              />

              <FormInput
                label="Postal Code"
                name="postal_code"
                type="text"
                value={formData.postal_code}
                onChange={(value) => handleInputChange("postal_code", value as string)}
                placeholder="Enter postal code"
                disabled={isSubmitting}
              />

              <FormInput
                label="Municipality"
                name="municipality"
                type="text"
                value={formData.municipality}
                onChange={(value) => handleInputChange("municipality", value as string)}
                placeholder="Enter municipality"
                disabled={isSubmitting}
              />
            </div>
          </div>
        </div>

        {/* Localization Section */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 border-b border-gray-200 pb-2">
            Localization
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormInput
              label="Currency"
              name="currency"
              type="select"
              value={formData.currency}
              onChange={(value) => handleInputChange("currency", value as string)}
              options={currencyOptions}
              disabled={isSubmitting || mode === "edit"}
              required
              validationRules={[ValidationRules.nonempty()]}
            />

            <FormInput
              label="Currency Symbol"
              name="currency_symbol"
              type="select"
              value={formData.currency_symbol}
              onChange={(value) => handleInputChange("currency_symbol", value as string)}
              options={currencySymbolOptions}
              disabled={isSubmitting || mode === "edit"}
              required
              validationRules={[ValidationRules.nonempty()]}
            />

            <FormInput
              label="Timezone"
              name="timezone"
              type="select"
              value={formData.timezone}
              onChange={(value) => handleInputChange("timezone", value as string)}
              options={(timezones || []).map((tz: string) => ({ value: tz, label: tz }))}
              placeholder="Select timezone"
              disabled={isSubmitting || mode === "edit"}
              required
              validationRules={[ValidationRules.nonempty()]}
            />
          </div>
        </div>

        {/* Session Details Section */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 border-b border-gray-200 pb-2">
            Session Details
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormInput
              label="Session Name"
              name="session_name"
              type="text"
              value={formData.session_name}
              onChange={(value) => handleInputChange("session_name", value as string)}
              placeholder="Enter session name"
              disabled={isSubmitting || mode === "edit"}
              required
              validationRules={[ValidationRules.nonempty()]}
            />

            <FormInput 
              label="Start Date" 
              name="start_date" 
              type="date" 
              value={formData.start_date ? dayjs(formData.start_date) : null} 
              onChange={(v) => {
                const dateValue = v ? (v as any).format('YYYY-MM-DD') : '';
                handleInputChange("start_date", dateValue);
              }} 
              placeholder="Select start date" 
              disabled={isSubmitting || mode === "edit"}
              dateFormat="YYYY-MM-DD"
              required
            />

            <FormInput 
              label="End Date" 
              name="end_date" 
              type="date" 
              value={formData.end_date ? dayjs(formData.end_date) : null} 
              onChange={(v) => {
                const dateValue = v ? (v as any).format('YYYY-MM-DD') : '';
                handleInputChange("end_date", dateValue);
              }} 
              placeholder="Select end date" 
              disabled={isSubmitting || mode === "edit"}
              dateFormat="YYYY-MM-DD"
              minDate={formData.start_date ? dayjs(formData.start_date) : undefined}
              validationRules={[
                ...(formData.start_date ? [ValidationRules.custom(
                  (value: any) => {
                    if (!value) return true; // Allow empty end date
                    const endDate = dayjs(value).format('YYYY-MM-DD');
                    const startDate = dayjs(formData.start_date).format('YYYY-MM-DD');
                    return !dayjs(endDate).isBefore(startDate);
                  },
                  "End date cannot be before start date"
                )] : [])
              ]}
              required
            />
          </div>
        </div>

        {/* STEP 10: Form Actions */}
        <div className="flex justify-end gap-3 pt-6 border-t border-gray-200">
          <Button
            type="button"
            text="Cancel"
            onClick={handleClose}
            className="px-6 py-2 bg-[#4E99AD] text-white hover:bg-[#4E99AD]/90"
            disabled={isSubmitting}
          />
          <Button
            type="submit"
            text={isSubmitting ? "Saving..." : `${mode === "add" ? "Add" : "Update"} Institution`}
            className="px-6 py-2 bg-[#4E99AD] text-white hover:bg-[#4E99AD]/90"
            disabled={isSubmitting || !isFormValid}
          />
        </div>
      </form>
      <ConfirmModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmSubmit}
        title={mode === "add" ? "Add Institution Settings" : "Update Institution Settings"}
        message={mode === "add" 
          ? "Are you sure you want to add this Institution Settings?\n\nNote: Currency, Currency Symbol, Timezone, Session Name, Start Date, and End Date cannot be edited after creation. Also, tenants cannot be deleted; you can only activate or deactivate the business."
          : "Are you sure you want to update this Institution Settings?"}
        confirmLabel={mode === "add" ? "Yes, add" : "Yes, update"}
        cancelLabel="Cancel"
        type={mode === "add" ? "save" : "save"}
      />
    </Modal>
  );
}