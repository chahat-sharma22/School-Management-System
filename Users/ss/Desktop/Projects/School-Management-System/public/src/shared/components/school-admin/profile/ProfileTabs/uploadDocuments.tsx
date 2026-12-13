"use client"
import { useState } from 'react';
import React from 'react';
import { useTranslation } from "react-i18next";

interface UploadDocumentsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: { title: string; file: File }) => Promise<void>;
}

const UploadDocumentsDialog: React.FC<UploadDocumentsDialogProps> = ({ isOpen, onClose, onSave }) => {
  const { t } = useTranslation();
  const [title, setTitle] = useState<string>('');
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [uploading, setUploading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleDrag = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSave = async () => {
    if (uploading) return;

    if (!title || !file) {
      setUploadError(t("studentInformation.profileDetail.Title and file are required"));
      return;
    }

    setUploading(true);
    setUploadError(null);

    try {
      await onSave({ title, file });
      handleClose();
    } catch (err: any) {
      console.error('Error uploading document:', err);
      setUploadError(err.message || t("studentInformation.profileDetail.Failed to upload document"));
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    setTitle('');
    setFile(null);
    setDragActive(false);
    setUploading(false);
    setUploadError(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/40 bg-opacity-50 flex items-start justify-center pt-20 z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg mx-4">
        {/* Header */}
        <div className="bg-[#4E99AD] text-white px-6 py-4 rounded-t-lg relative">
          <h2 className="text-xl font-semibold text-center">{t("studentInformation.profileDetail.Upload Documents")}</h2>
          <button
            onClick={handleClose}
            className="absolute right-4 top-4 text-white hover:text-gray-300 text-2xl leading-none"
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {/* Title Field */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t("studentInformation.profileDetail.Title ")}<span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
              placeholder={t("studentInformation.profileDetail.Enter title")}
            />
          </div>

          {/* Documents Field */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t("studentInformation.profileDetail.Documents")} <span className="text-red-500">*</span>
            </label>
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-md p-2 text-center cursor-pointer transition-colors ${
                dragActive ? 'border-[#4E99AD] bg-[#4E99AD]/10' : 'border-gray-300 bg-gray-50'
              }`}
            >
              <input
                type="file"
                id="file-upload"
                onChange={handleFileChange}
                className="hidden"
              />
              <label htmlFor="file-upload" className="cursor-pointer">
                <svg
                  className="mx-auto h-12 w-12 text-gray-400 mb-2"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
                <p className="text-gray-600">
                  {file ? (
                    <span className="text-[#4E99AD] font-medium">{file.name}</span>
                  ) : (
                    <>
                      <span className="text-gray-600">{t("studentInformation.profileDetail.Drag and drop a file here or")}</span>
                      <span className="text-[#4E99AD] hover:underline">{t("studentInformation.profileDetail.click")}</span>
                    </>
                  )}
                </p>
              </label>
            </div>
          </div>

          {/* Error Message */}
          {uploadError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-md text-sm">
              {uploadError}
            </div>
          )}

          {/* Save Button */}
          <div className="flex justify-end">
            <button
              onClick={handleSave}
              disabled={!title || !file || uploading}
              className={`px-6 py-2 rounded-md text-white font-medium transition-colors ${
                title && file && !uploading
                  ? 'bg-[#4E99AD] hover:bg-[#4E99AD]/80'
                  : 'bg-[#4E99AD] cursor-not-allowed opacity-50'
              }`}
            >
              {uploading ? t("studentInformation.profileDetail.Uploading...") :t("studentInformation.profileDetail.Upload")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UploadDocumentsDialog;