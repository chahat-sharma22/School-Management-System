"use client";

import React from "react";
import FeesMasterForm from "@/components/forms/FeesMasterForm";
import { useTranslation } from "react-i18next";
import { useRouter } from "next/navigation";

const AddFeesMasterPage = () => {
  const router = useRouter();
  const { t } = useTranslation();
  return (
    <div className="p-1 max-w-6xl">
      <FeesMasterForm title=
      {t('feesMaster.createPage.breadcrumb')} subTitle={t('feesDetails.type.subtitle')} mode="create" onSuccess={() => router.push("/school-admin/fees-details/fees-master")} />
    </div>
  );
};

export default AddFeesMasterPage; 