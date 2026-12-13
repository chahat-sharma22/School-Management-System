"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import AddEditTenant, {TenantFormMode, TenantFormValues} from "@/shared/components/super-admin/business/AddEditTenant";
import { createTenant, updateTenant, fetchTenantById } from "@/shared/services/super-admin/business";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";

// Helper function to format date from API response (Tryton format or string) to YYYY-MM-DD
function formatDateFromApi(date: string | { year: number; month: number; day: number } | null | undefined): string {
  if (!date) return "";
  
  // Handle Tryton date object format
  if (typeof date === "object" && date.year && date.month && date.day) {
    const year = date.year;
    const month = String(date.month).padStart(2, "0");
    const day = String(date.day).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  
  // Handle string format (already in YYYY-MM-DD or needs conversion)
  if (typeof date === "string") {
    // If already in YYYY-MM-DD format, return as is
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return date;
    }
    // Try to parse and format
    const parsed = dayjs(date);
    if (parsed.isValid()) {
      return parsed.format('YYYY-MM-DD');
    }
    return date;
  }
  
  return "";
}

export default function ManageBusinessPage(): React.JSX.Element {
  const router = useRouter();
  const params = useSearchParams();
  const idParam = params.get("id");
  const mode: TenantFormMode = idParam ? "edit" : "add";
  const id = idParam ? Number(idParam) : undefined;
  const { t: t$ } = useTranslation();

  const [initial, setInitial] = useState<Partial<TenantFormValues> | undefined>(undefined);

  useEffect(() => {
    const run = async () => {
      if (mode === "edit" && id) {
        const t = await fetchTenantById(id);
        if (t) {
          const academic = Array.isArray((t as any)["academic_year."]) && (t as any)["academic_year."].length
            ? (t as any)["academic_year."][0]
            : null;
          setInitial({
            name: t.name || "",
            institution_type: t.institution_type || "UNIVERSITY",
            institution_code: t.institution_code || "",
            registration_number: t.registration_number || "",
            email: t.email || "",
            phone: t.phone || "",
            alternate_phone: t.alternate_phone || "",
            website: t.website || "",
            address: t.address || "",
            city: t.city || "",
            province: t.province || "",
            postal_code: t.postal_code || "",
            municipality: t.municipality || "",
            currency: t.currency || "USD",
            currency_symbol: t.currency_symbol || "$",
            timezone: t.timezone || "UTC",
            session_name: academic?.name || "",
            start_date: formatDateFromApi(academic?.start_date as any),
            end_date: formatDateFromApi(academic?.end_date as any),
          });
        }
      }
    };
    run();
  }, [mode, id]);

  const onCancel = () => router.push("/super-admin/business");

  const onSubmit = async (payload: Partial<TenantFormValues>) => {
    try {
      const isEdit = mode === "edit" && id;
      if (isEdit) {
        await updateTenant(id!, { ...(payload as any) });
      } else {
        await createTenant({ ...(payload as TenantFormValues), is_active: true });
      }
      toast.custom((t) => (
        <Toast
          type="success"
          message={isEdit ? t$("SuperAdmin.BusinessForm.toast.updateSuccess") : t$("SuperAdmin.BusinessForm.toast.addSuccess")}
          subText={payload.name}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      router.push("/super-admin/business");
    } catch (err: any) {
      toast.custom((t) => (
        <Toast
          type="error"
          message={mode === "edit" ? t$("SuperAdmin.BusinessForm.toast.updateFailure") : t$("SuperAdmin.BusinessForm.toast.addFailure")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    }
  };

  return (
      <AddEditTenant
      mode={mode}
      initialData={initial}
      onSubmit={onSubmit}
      onCancel={onCancel}
    />
  );
}



