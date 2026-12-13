"use client";
import { useRouter } from "next/navigation";
import FeesDiscountForm from "@/components/forms/FeesDiscountForm";
import PageHeader from '@/components/ui/PageHeader';
import { useTranslation } from "react-i18next";

export default function Page({ params }: any) {
  const router = useRouter();
  const { t } = useTranslation();
  return (
    <div className="p-6 max-w-6xl">
      {/* <PageHeader
        title=""
        breadcrumb={<></>}
      /> */}
      <FeesDiscountForm
        mode="edit"
        id={params.id}
        onSuccess={() => router.push("/school-admin/fees-details/fees-discount")}
        title={t('feesDiscount.editPage.breadcrumb')}
      />
    </div>
  );
} 