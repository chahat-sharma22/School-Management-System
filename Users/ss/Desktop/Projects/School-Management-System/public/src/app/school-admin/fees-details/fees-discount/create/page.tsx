"use client";

import React from "react";
import FeesDiscountForm from "@/components/forms/FeesDiscountForm";
import { useRouter } from "next/navigation";
import PageHeader from '@/components/ui/PageHeader';
import { useTranslation } from "react-i18next";

const AddFeesDiscountPage = () => {
  const router = useRouter();
  const { t } = useTranslation();
  return (
    <div className="p-6 max-w-6xl">
      {/* <PageHeader
        title=""
        breadcrumb={<>{t('feesDiscount.createPage.breadcrumb')}</>}
      /> */}
      <FeesDiscountForm mode="create" onSuccess={() => router.push("/school-admin/fees-details/fees-discount")} title={t('feesDiscount.createPage.breadcrumb')} />
    </div>
  );
};

export default AddFeesDiscountPage; 