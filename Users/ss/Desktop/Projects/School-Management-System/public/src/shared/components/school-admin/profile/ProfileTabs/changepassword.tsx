"use client";

import { useState } from 'react';
import http from "@/shared/services/http";
import { serverBaseUrl } from "@/shared/lib/utils/config";
import Toast from "@/components/ui/Toast";
import toast from 'react-hot-toast';
import { useTranslation } from "react-i18next";

interface ChangePasswordDialogProps {
  isOpen: boolean;
  onClose: () => void;
  isLoading?: boolean;
}

export function ChangePasswordDialog({
  isOpen,
  onClose,
  isLoading = false,
}: ChangePasswordDialogProps) {
  const { t } = useTranslation();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError(t("studentInformation.profileDetail.All fields are required"));
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.profileDetail.All fields are required")}
          subText=""
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      setIsSubmitting(false);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError(t("studentInformation.profileDetail.New passwords do not match"));
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.profileDetail.New passwords do not match")}
          subText=""
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      setIsSubmitting(false);
      return;
    }

    if (newPassword.length < 8) {
      setError(t("studentInformation.profileDetail.New password must be at least 8 characters long"));
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.profileDetail.New password must be at least 8 characters long")}
          subText=""
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      setIsSubmitting(false);
      return;
    }

    try {
      const authToken = localStorage.getItem('authToken');
      const response = await http.post(`${serverBaseUrl}/auth/change-password/`, {
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      }, {
        headers: {
          'Authorization': authToken ? `Bearer ${authToken}` : '',
        },
      });

      if (response.data?.error) {
        throw new Error(response.data.error.message || 'Failed to change password');
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("studentInformation.profileDetail.Password changed successfully!")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      onClose();
    } catch (err) {
      if (err instanceof Error) {
        if (err.message.includes('401')) {
          localStorage.removeItem('authToken');
          window.location.href = '/login';
          setError(t("studentInformation.profileDetail.Session expired. Please login again."));
          toast.custom((tItem) => (
            <Toast
              type="error"
              message={t("studentInformation.profileDetail.Session expired. Please login again.")}
              subText=""
              onClose={() => toast.dismiss(tItem.id)}
            />
          ));
        } else {
          setError(err.message || t("studentInformation.profileDetail.An error occurred"));
          toast.custom((tItem) => (
            <Toast
              type="error"
              message={err.message || t("studentInformation.profileDetail.An error occurred")}
              subText=""
              onClose={() => toast.dismiss(tItem.id)}
            />
          ));
        }
      } else {
        setError(t("studentInformation.profileDetail.An error occurred"));
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("studentInformation.profileDetail.An error occurred")}
            subText=""
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    setShowCurrentPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setIsSubmitting(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 bg-opacity-50 p-4 pt-16">
      <div className="w-full max-w-md rounded-lg bg-white shadow-lg">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900">{t("studentInformation.profileDetail.Change Password")}</h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Close"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6">
          {/* Current Password Field */}
          <div className="mb-5">
            <label htmlFor="currentPassword" className="block text-sm font-medium text-gray-700 mb-2">
              {t("studentInformation.profileDetail.Current Password")} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                id="currentPassword"
                type={showCurrentPassword ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder={t("studentInformation.profileDetail.Enter current password")}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-transparent transition-all pr-10"
                disabled={isSubmitting || isLoading}
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                aria-label={showCurrentPassword ? t("studentInformation.profileDetail.Hide password") : t("studentInformation.profileDetail.Show password")}
                disabled={isSubmitting || isLoading}
              >
                {showCurrentPassword ? (
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* New Password Field */}
          <div className="mb-5">
            <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 mb-2">
              {t("studentInformation.profileDetail.New Password")} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                id="newPassword"
                type={showNewPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t("studentInformation.profileDetail.Enter new password")}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-transparent transition-all pr-10"
                disabled={isSubmitting || isLoading}
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                aria-label={showNewPassword ? t("studentInformation.profileDetail.Hide password"): t("studentInformation.profileDetail.Show password")}
                disabled={isSubmitting || isLoading}
              >
                {showNewPassword ? (
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* Confirm Password Field */}
          <div className="mb-5">
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
              {t("studentInformation.profileDetail.Confirm Password")} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                id="confirmPassword"
                type={showConfirmPassword ? t("studentInformation.profileDetail.text") : t("studentInformation.profileDetail.password")}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t("studentInformation.profileDetail.Confirm password")}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-transparent transition-all pr-10"
                disabled={isSubmitting || isLoading}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                aria-label={showConfirmPassword ? t("studentInformation.profileDetail.Hide password") : t("studentInformation.profileDetail.Show password")}
                disabled={isSubmitting || isLoading}
              >
                {showConfirmPassword ? (
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-5 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 justify-end pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={handleClose}
              className="px-6 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors font-medium disabled:opacity-50"
              disabled={isSubmitting || isLoading}
            >
              {t("studentInformation.profileDetail.Cancel")}
            </button>
            <button
              type="submit"
              className="px-6 py-2 text-white bg-[#4E99AD] rounded-lg hover:bg-[#4E99AD]/80 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              disabled={isSubmitting || isLoading}
            >
              {isSubmitting ? (
                <>
                  <svg
                    className="animate-spin h-5 w-5 mr-2 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  {t("studentInformation.profileDetail.Saving...")}"
                </>
              ) : (
                t("studentInformation.profileDetail.Save")
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}