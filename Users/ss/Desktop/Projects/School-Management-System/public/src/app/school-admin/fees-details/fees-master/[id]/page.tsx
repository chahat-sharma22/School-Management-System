"use client";
import { useRouter } from "next/navigation";
import FeesMasterForm from "@/components/forms/FeesMasterForm";
import { useTranslation } from "react-i18next";

export default function Page({ params }: any) {
  const router = useRouter();
  const { t } = useTranslation();
  return (
    <div className="p-1 max-w-6xl">

      <FeesMasterForm
        mode="edit"
        id={params.id}
        onSuccess={() => router.push("/school-admin/fees-details/fees-master")}
        title={t("feesDetails.editPage.breadcrumb")}
        subTitle={t("feesDetails.type.subtitle")}
      />
    </div>
  );
}
