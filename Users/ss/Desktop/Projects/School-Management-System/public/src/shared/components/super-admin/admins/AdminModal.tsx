"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Stack from "@mui/material/Stack";
import Modal from "@/shared/core/Modal";
import FormInput from "@/shared/core/FormInput";
import Button from "@/components/ui/Button";
import { Admin, AdminCreatePayload, AdminUpdatePayload, updateAdmin, fetchAdminById } from "@/shared/services/super-admin/admins";
import { useTranslation } from "react-i18next";

interface AdminModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  adminId?: number | null;
  initialData?: AdminCreatePayload;
  onNext?: (data: AdminCreatePayload) => void;
  onLoad?: (admin: Admin) => void;
}

export default function AdminModal({ open, onClose, onSuccess, adminId, initialData, onNext, onLoad }: AdminModalProps) {
  const { t: t$ } = useTranslation();
  const [loading, setLoading] = useState(false);
  const emptyForm = useMemo<AdminCreatePayload>(() => ({ name: "", email: "", phone: "" }), []);
  const computedInitialForm = useMemo<AdminCreatePayload>(() => {
    if (initialData) {
      return {
        name: initialData.name || "",
        email: initialData.email || "",
        phone: initialData.phone || "",
      };
    }
    return emptyForm;
  }, [initialData, emptyForm]);
  const [formData, setFormData] = useState<AdminCreatePayload>(computedInitialForm);

  const isEditMode = !!adminId;

  const fetchedAdminIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;

    if (adminId) {
      if (fetchedAdminIdRef.current === adminId) {
        setFormData(computedInitialForm);
        return;
      }

      setFormData(computedInitialForm);
      fetchedAdminIdRef.current = adminId;
      setLoading(true);
      fetchAdminById(adminId)
        .then((admin) => {
          if (admin) {
            setFormData({
              name: admin.name || "",
              email: admin.email || "",
              phone: admin.phone || "",
            });
            if (onLoad) {
              onLoad(admin);
            }
          }
        })
        .catch((error) => {
          console.error("Failed to fetch admin:", error);
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      fetchedAdminIdRef.current = null;
      setFormData(computedInitialForm);
    }
  }, [open, adminId, computedInitialForm, onLoad]);

  useEffect(() => {
    if (!adminId) {
      fetchedAdminIdRef.current = null;
    }
  }, [adminId]);

  const closeModal = (resetForm: boolean) => {
    if (resetForm) {
      setFormData(computedInitialForm);
    }
    onClose();
  };

  const handleCancel = () => {
    if (loading) return;
    closeModal(true);
  };

  const handlePrimaryAction = async () => {
    if (!formData.name || !formData.email) {
      return;
    }

    if (onNext) {
      onNext({
        name: formData.name,
        email: formData.email,
        phone: formData.phone || "",
      });
      closeModal(false);
      return;
    }

    if (isEditMode && adminId) {
      setLoading(true);
      try {
        const updatePayload: AdminUpdatePayload = {
          name: formData.name,
          email: formData.email,
          phone: formData.phone || undefined,
        };
        await updateAdmin(adminId, updatePayload, {
          successMessage: t$("SuperAdmin.Admins.toast.updateSuccess"),
        });
        onSuccess();
        closeModal(true);
      } catch (error) {
        console.error("Failed to save admin:", error);
      } finally {
        setLoading(false);
      }
      return;
    }

    closeModal(false);
  };

  const title = isEditMode ? t$("SuperAdmin.AdminsModal.title.edit") : t$("SuperAdmin.AdminsModal.title.create");
  const subTitle = isEditMode
    ? t$("SuperAdmin.AdminsModal.subtitle.edit")
    : t$("SuperAdmin.AdminsModal.subtitle.create");
  const cancelLabel = t$("SuperAdmin.AdminsModal.buttons.cancel");
  const primaryActionLabel = onNext
    ? t$("SuperAdmin.AdminsModal.buttons.next")
    : isEditMode
    ? t$("SuperAdmin.AdminsModal.buttons.update")
    : t$("SuperAdmin.AdminsModal.buttons.create");

  return (
    <Modal
      open={open}
      onClose={handleCancel}
      title={title}
      subTitle={subTitle}
      width="max-w-screen-md"
    >
      <Stack gap={3}>
        <FormInput
          label={t$("SuperAdmin.AdminsModal.fields.name.label")}
          name="name"
          type="text"
          value={formData.name}
          onChange={(value) => setFormData({ ...formData, name: value as string })}
          placeholder={t$("SuperAdmin.AdminsModal.fields.name.placeholder")}
          required
          disabled={loading}
        />

        <FormInput
          label={t$("SuperAdmin.AdminsModal.fields.email.label")}
          name="email"
          type="email"
          value={formData.email}
          onChange={(value) => setFormData({ ...formData, email: value as string })}
          placeholder={t$("SuperAdmin.AdminsModal.fields.email.placeholder")}
          required
          disabled={loading}
        />

        <FormInput
          label={t$("SuperAdmin.AdminsModal.fields.phone.label")}
          name="phone"
          type="text"
          value={formData.phone}
          onChange={(value) => setFormData({ ...formData, phone: value as string })}
          placeholder={t$("SuperAdmin.AdminsModal.fields.phone.placeholder")}
          disabled={loading}
          includeAlphabets={false}
        />

        <Stack direction="row" gap={2} justifyContent="flex-end" marginTop={2}>
          <Button
            text={cancelLabel}
            onClick={handleCancel}
            variant="outlined"
            disabled={loading}
            className="px-6"
          />
          <Button
            text={primaryActionLabel}
            onClick={handlePrimaryAction}
            disabled={loading || !formData.name || !formData.email}
            loading={loading}
            className="px-6 !bg-[#003EBF] text-white"
          />
        </Stack>
      </Stack>
    </Modal>
  );
}

