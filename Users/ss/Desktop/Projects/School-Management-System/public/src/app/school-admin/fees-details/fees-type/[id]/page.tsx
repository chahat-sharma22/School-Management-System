"use client";
import { useRouter } from "next/navigation";
import FeesTypeForm from "@/components/forms/FeesTypeForm";
import PageHeader from '@/components/ui/PageHeader';
import { useTranslation } from "react-i18next";

export default function Page({ params }: any) {
  const router = useRouter();
  const { t } = useTranslation();
  return (
    <div className="p-6 max-w-6xl">
      <PageHeader
        title=""
          breadcrumb={<>
            {t('feesDetails.type.title')} <span className="text-gray-400">&gt;</span> <span className="text-[#4E99AD]">{t('feesDetails.type.titleEdit')}</span>
          </>}
      />
      <FeesTypeForm
        mode="edit"
        id={params.id}
        onSuccess={() => router.push("/school-admin/fees-details/fees-type")}
      />
    </div>
  );
} 