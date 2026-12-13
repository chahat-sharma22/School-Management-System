"use client";

import React, { useState, useEffect } from "react";
import { Stack, Typography } from "@mui/material";
import FormInput from "@/shared/core/FormInput";
import Button from "@/components/ui/Button";
import Flex from "@/components/ui/Flex";
import type { AlumniStudent } from "@/shared/services/alumni";
import { fileToBase64 } from "@/lib/utils";
import { RiImageAddFill } from "react-icons/ri";

interface AlumniFormProps {
  isEditMode : boolean;
  alumni: AlumniStudent | null;
  onSave: (data: AlumniFormData) => void;
  onCancel: () => void;
  loading: boolean;
}

interface AlumniFormData {
  current_phone: string;
  current_email: string;
  occupation: string;
  address: string;
  document_filename?: string;
  document_upload?: string;
}

export default function AlumniForm({
  isEditMode,
  alumni,
  onSave,
  onCancel,
  loading
}: AlumniFormProps) {
  const [formData, setFormData] = useState<AlumniFormData>({
    current_phone: "",
    current_email: "",
    occupation: "",
    address: "",
    document_filename: "",
    document_upload: ""
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Initialize form data when alumni prop changes
  useEffect(() => {
    if (alumni) {
      setFormData({
        current_phone: alumni.current_phone || "",
        current_email: alumni.current_email || "",
        occupation: alumni.occupation || "",
        address: alumni.address || "",
        document_filename: alumni.document_filename || "",
        document_upload: ""
      });
    } else {
      setFormData({
        current_phone: "",
        current_email: "",
        occupation: "",
        address: "",
        document_filename: "",
        document_upload: ""
      });
    }
    setSelectedFile(null);
  }, [alumni]);

  const handleInputChange = (field: keyof AlumniFormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleFileChange = async (value: any) => {
    const file = value as File | null;
    console.log("file chosen", file);
    if (file) {
      setSelectedFile(file);
      
      try {
        // Convert to base64
        const base64 = await fileToBase64(file);
        setFormData(prev => ({
          ...prev,
          document_filename: file.name,
          document_upload: base64
        }));
      } catch (error) {
        console.error('Error converting file to base64:', error);
        alert('Error processing file');
      }
    } else {
      setSelectedFile(null);
      setFormData(prev => ({
        ...prev,
        document_filename: "",
        document_upload: ""
      }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };


  return (
    <form onSubmit={handleSubmit} className="space-y-4">

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Current Phone */}
        <div>
          <FormInput
            label="Current Phone"
            type="text"
            required={true}
            value={formData.current_phone}
            onChange={(value) => handleInputChange('current_phone', value as string)}
            placeholder="Enter current phone number"
            fullWidth
          />
        </div>

        {/* Current Email */}
        <div>
          <FormInput
            label="Current Email"
            type="email"
            required={true}
            value={formData.current_email}
            onChange={(value) => handleInputChange('current_email', value as string)}
            placeholder="Enter current email address"
            fullWidth
          />
        </div>

        {/* Occupation */}
        <div>
          <FormInput
            label="Occupation"
            type="text"
            value={formData.occupation}
            onChange={(value) => handleInputChange('occupation', value as string)}
            placeholder="Enter current occupation"
            fullWidth
          />
        </div>

        {/* Address */}
        <div>
          <FormInput
            label="Address"
            type="text"
            allowedSpecialChars=",-()/ "
            value={formData.address}
            onChange={(value) => handleInputChange('address', value as string)}
            placeholder="Enter current address"
            fullWidth
            rows={3}
          />
        </div>
      </div>

      {/* Photo Upload */}
      <div>
        <FormInput
          label="Current Photo"
          type="file"
          value={selectedFile}
          onChange={handleFileChange}
          accept="image/*"
          maxFileSize={5 * 1024 * 1024}
          fullWidth
        />
      </div>

      {/* Action Buttons */}
      <Flex className="justify-end gap-3 pt-4">
        <Button
          type="button"
          text="Cancel"
          onClick={onCancel}
          className="!bg-gray-500 hover:!bg-gray-600"
          disabled={loading}
        />
        <Button
          type="submit"
          text={loading ? "Saving..." : (isEditMode ? "Update" : "Save")}
          className="!bg-[#003EBF] hover:!bg-[#002A8F]"
          disabled={loading}
        />
      </Flex>
    </form>
  );
}
