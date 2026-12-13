"use client";

import React, { useState } from "react";
import { FormField } from "./FormField";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Stack from "@/components/ui/Stack";

interface Teacher {
  id?: number;
  name: string;
  email: string;
  phone: string;
  gender: "male" | "female" | "other";
  date_of_birth: string;
  joining_date: string;
  qualification: string;
  experience_years: number;
  address: string;
  subject: number;
  assigned_class: string;
  assigned_section: string;
}

interface TeacherFormProps {
  teacher?: Teacher;
  onSubmit: (teacherData: Omit<Teacher, "id">) => Promise<void>;
  onCancel: () => void;
  loading?: boolean;
}

const TeacherForm: React.FC<TeacherFormProps> = ({
  teacher,
  onSubmit,
  // onCancel,
  loading = false,
}) => {
  const [formData, setFormData] = useState({
    name: teacher?.name || "",
    email: teacher?.email || "",
    phone: teacher?.phone || "",
    gender: teacher?.gender || "male",
    date_of_birth: teacher?.date_of_birth || "",
    joining_date: teacher?.joining_date || "",
    qualification: teacher?.qualification || "",
    experience_years: teacher?.experience_years || 0,
    address: teacher?.address || "",
    subject: teacher?.subject || 1,
    assigned_class: teacher?.assigned_class || "",
    assigned_section: teacher?.assigned_section || "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = "Name is required";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    if (!formData.phone.trim()) {
      newErrors.phone = "Phone number is required";
    }

    if (!formData.date_of_birth) {
      newErrors.date_of_birth = "Date of birth is required";
    }

    if (!formData.joining_date) {
      newErrors.joining_date = "Joining date is required";
    }

    if (!formData.qualification.trim()) {
      newErrors.qualification = "Qualification is required";
    }

    if (formData.experience_years < 0) {
      newErrors.experience_years = "Experience years cannot be negative";
    }

    if (!formData.address.trim()) {
      newErrors.address = "Address is required";
    }

    if (!formData.assigned_class.trim()) {
      newErrors.assigned_class = "Assigned class is required";
    }

    if (!formData.assigned_section.trim()) {
      newErrors.assigned_section = "Assigned section is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      await onSubmit(formData);
    } catch (error) {
      console.error("Form submission error:", error);
    }
  };

  const handleInputChange = (field: string, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <Stack direction="col" gap={6}>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
          <FormField label="Full Name" required error={errors.name}>
            <Input
              placeholder="Enter full name"
              value={formData.name}
              onChange={(e) => handleInputChange("name", e.target.value)}
              className={errors.name ? "border-red-500" : ""}
            />
          </FormField>

          <FormField label="Email" required error={errors.email}>
            <Input
              type="email"
              placeholder="Enter email address"
              value={formData.email}
              onChange={(e) => handleInputChange("email", e.target.value)}
              className={errors.email ? "border-red-500" : ""}
            />
          </FormField>

          <FormField label="Phone Number" required error={errors.phone}>
            <Input
              type="tel"
              placeholder="Enter phone number"
              value={formData.phone}
              onChange={(e) => handleInputChange("phone", e.target.value)}
              className={errors.phone ? "border-red-500" : ""}
            />
          </FormField>

          <FormField label="Gender" required>
            <select
              value={formData.gender}
              onChange={(e) => handleInputChange("gender", e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </FormField>

          <FormField
            label="Date of Birth"
            required
            error={errors.date_of_birth}
          >
            <Input
              type="date"
              value={formData.date_of_birth}
              onChange={(e) =>
                handleInputChange("date_of_birth", e.target.value)
              }
              className={errors.date_of_birth ? "border-red-500" : ""}
            />
          </FormField>

          <FormField label="Joining Date" required error={errors.joining_date}>
            <Input
              type="date"
              value={formData.joining_date}
              onChange={(e) =>
                handleInputChange("joining_date", e.target.value)
              }
              className={errors.joining_date ? "border-red-500" : ""}
            />
          </FormField>

          <FormField
            label="Qualification"
            required
            error={errors.qualification}
          >
            <Input
              placeholder="Enter qualification"
              value={formData.qualification}
              onChange={(e) =>
                handleInputChange("qualification", e.target.value)
              }
              className={errors.qualification ? "border-red-500" : ""}
            />
          </FormField>

          <FormField
            label="Experience (Years)"
            required
            error={errors.experience_years}
          >
            <Input
              type="number"
              min="0"
              placeholder="Enter years of experience"
              value={formData.experience_years}
              onChange={(e) =>
                handleInputChange(
                  "experience_years",
                  parseInt(e.target.value) || 0
                )
              }
              className={errors.experience_years ? "border-red-500" : ""}
            />
          </FormField>

          <FormField label="Subject ID" required>
            <Input
              type="number"
              min="1"
              placeholder="Enter subject ID"
              value={formData.subject}
              onChange={(e) =>
                handleInputChange("subject", parseInt(e.target.value) || 1)
              }
            />
          </FormField>

          {/* <FormField label="Assigned Class" required error={errors.assigned_class}>
            <Input
              placeholder="Enter assigned class"
              value={formData.assigned_class}
              onChange={(e) => handleInputChange('assigned_class', e.target.value)}
              className={errors.assigned_class ? 'border-red-500' : ''}
            />
          </FormField> */}
          {/* 
          <FormField label="Assigned Section" required error={errors.assigned_section}>
            <Input
              placeholder="Enter assigned section"
              value={formData.assigned_section}
              onChange={(e) => handleInputChange('assigned_section', e.target.value)}
              className={errors.assigned_section ? 'border-red-500' : ''}
            />
          </FormField> */}
        </div>

        <FormField label="Address" required error={errors.address}>
          <textarea
            placeholder="Enter full address"
            value={formData.address}
            onChange={(e) => handleInputChange("address", e.target.value)}
            rows={3}
            className={`w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              errors.address ? "border-red-500" : ""
            }`}
          />
        </FormField>

        <Stack
          direction="row"
          gap={6}
          className="justify-end pt-4 space-x-2 items-center"
        >
          <Button type="submit" loading={loading} disabled={loading}>
            {teacher ? "Update Teacher" : "Add Teacher"}
          </Button>
        </Stack>
      </Stack>
    </form>
  );
};

export default TeacherForm;
