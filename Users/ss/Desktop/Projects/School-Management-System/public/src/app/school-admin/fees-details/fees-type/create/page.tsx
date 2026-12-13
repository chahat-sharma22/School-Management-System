"use client";

import React from "react";
import FeesTypeForm from "@/components/forms/FeesTypeForm";
import { useRouter } from "next/navigation";
import PageHeader from '@/components/ui/PageHeader';
import { useTranslation } from "react-i18next";

const AddFeesTypePage = () => {
  const router = useRouter();
  const { t } = useTranslation();
  return (
    <div className="p-6 max-w-6xl">
      <PageHeader
        title=""
        breadcrumb={<>
          {t('feesDetails.type.titleAdd')}
        </>}
      />
      <FeesTypeForm mode="create" onSuccess={() => router.push("/school-admin/fees-details/fees-type")} />
    </div>
  );
};

export default AddFeesTypePage; 