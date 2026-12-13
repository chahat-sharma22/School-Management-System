"use client";

import React, { useState, useEffect } from "react";
import PresentationEditor from "@/components/ui/Editor";
import Stack from "@/components/ui/Stack";
import { Input } from "@/components/ui/Input";
import { Checkbox } from "@mui/material";
import Button from "@/components/ui/Button";
import { FormField } from "@/components/forms/FormField";
import toast from "react-hot-toast";
import { trytonApiCall } from "@/lib/utils";
import { X } from "lucide-react";

interface EmailTemplateCreateProps {
  onSubmit?: (data: { title: string; message: string; attachment?: File | null }) => void;
  template?: { id: number; title: string; message: string; attachment_filename?: string | null }; // For edit mode
  isEditMode?: boolean; // Flag to indicate edit mode
}

const EmailTemplateCreate: React.FC<EmailTemplateCreateProps> = ({ onSubmit, template, isEditMode = false }) => {
  const [title, setTitle] = useState("");
  const [attachment, setAttachment] = useState<File | null>(null);
  const [existingAttachment, setExistingAttachment] = useState<{
    document_upload: string | null;
    document_upload_filename: string | null;
  }>({ document_upload: null, document_upload_filename: null });
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Pre-populate form fields in edit mode and reset in create mode
  useEffect(() => {
    if (isEditMode && template) {
      setTitle(template.title);
      setContent(template.message);
      setAttachment(null); // Reset attachment in edit mode (unless you have attachment data)
      setExistingAttachment({
        document_upload: null,
        document_upload_filename: template.attachment_filename || null
      });
    } else {
      // Reset form for create mode
      setTitle("");
      setContent("");
      setAttachment(null);
      setExistingAttachment({ document_upload: null, document_upload_filename: null });
    }
  }, [isEditMode, template]); // Depend on template to update when it changes

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        if (typeof reader.result === "string") {
          const resultString = reader.result as string;
          const base64String = resultString.includes(",") ? resultString.split(",")[1] : resultString;
          resolve(base64String);
          console.log(base64String,"2----------------")
        } else {
          reject(new Error("Failed to convert file to Base64"));
        }
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const handleAttachmentChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const selectedFile = event.target.files[0];
      setAttachment(selectedFile);
      console.log("attachment----", selectedFile);
    }
  };

  const handleRemove = () => {
    if (attachment) {
      setAttachment(null);
    } else if (existingAttachment.document_upload_filename) {
      setExistingAttachment({ document_upload: null, document_upload_filename: null });
    }
  };

  // Remove HTML tags from content
  const stripHtmlTags = (html: string): string => {
    return html.replace(/<[^>]*>/g, "");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !content) {
      toast.error("Please fill in all required fields");
      return;
    }

    setIsSubmitting(true);

    try {
      const cleanedContent = stripHtmlTags(content); // Remove HTML tags from content

      let payload;
      if (isEditMode) {
        const updateData: any = {
          title: title,
          message: cleanedContent,
        };

        if (attachment) {
          updateData.document_upload = await fileToBase64(attachment);
          updateData.document_upload_filename = attachment.name;
        }

        payload = {
          jsonrpc: "2.0",
          method: "model.school.communication.email.template.write",
          params: [
            [template?.id], // Template ID for update
            updateData,
            {},
          ],
          id: localStorage.getItem("userId"),
        };
      } else {
        const createData: any = {
          title: title,
          message: cleanedContent,
        };

        if (attachment) {
          createData.document_upload = await fileToBase64(attachment);
          createData.document_upload_filename = attachment.name;
        }

        payload = {
          jsonrpc: "2.0",
          method: "model.school.communication.email.template.create",
          params: [
            [
              createData,
            ],
            {},
          ],
          id: localStorage.getItem("userId"),
        };
      }

      const response = await trytonApiCall(payload);

      if (response || response === null) {
        toast.success(isEditMode ? "Email template updated successfully!" : "Email template created successfully!");
        window.location.reload()
        if (onSubmit) {
          onSubmit({ title, message: cleanedContent, attachment });
        }
        if (!isEditMode) {
          setTitle("");
          setAttachment(null);
          setContent("");
        }
      } else {
        throw new Error(response.error?.message || (isEditMode ? "Failed to update email template" : "Failed to create email template"));
      }
    } catch (error) {
      console.error(`Error ${isEditMode ? "updating" : "creating"} email template:`, error);
      toast.error(error instanceof Error ? error.message : `An error occurred while ${isEditMode ? "updating" : "creating"} the template`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentAttachmentName = attachment ? attachment.name : existingAttachment.document_upload_filename;

  return (
    <Stack gap={4} className="bg-white px-4">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <FormField label="Title" required>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter title"
            required
          />
        </FormField>
        <FormField label="Attachment">
          <div className="w-full">

            {/* Dropzone */}
            <div className="relative flex flex-col items-center justify-center w-full px-6 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-800 bg-gray-50">
              <input
                type="file"
                onChange={handleAttachmentChange}
                disabled={isSubmitting}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <div className="text-center">
                <p className="mt-1 text-sm text-gray-600">
                  <span className="font-medium text-blue-800">Click to upload</span> or drag & drop
                </p>
                <p className="text-xs text-gray-500">Document, Image, PDF (max 10MB)</p>
              </div>
            </div>

            {/* File Preview */}
            {currentAttachmentName && (
              <div className="flex items-center justify-between mt-2 p-2 border rounded bg-gray-100">
                <span className="text-sm text-gray-700 truncate">{currentAttachmentName}</span>
                <button
                  type="button"
                  onClick={handleRemove}
                  className="ml-2 text-red-500 hover:text-red-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </FormField>
        <FormField label="Content" required>
          <PresentationEditor
            value={content}
            onChange={setContent}
            placeholder="Type here..."
            height={300}
          />
        </FormField>
        <Button
          type="submit"
          className="w-auto px-3 text-sm self-end"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Saving..." : isEditMode ? "Update" : "Submit"}
        </Button>
      </form>
    </Stack>
  );
};

export default EmailTemplateCreate;