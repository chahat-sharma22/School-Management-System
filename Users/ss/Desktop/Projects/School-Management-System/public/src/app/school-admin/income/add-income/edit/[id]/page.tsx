"use client";
import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import IncomeForm from "@/components/forms/IncomeForm";
import { fetchIncomeHeads, fetchIncomes, fetchDocumentDetails, updateIncome } from "@/lib/api/income";
import { fileToBase64 } from "@/lib/utils";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { MdShield } from "react-icons/md";
import { useTranslation } from "react-i18next";

const EditIncomePage = () => {
  const { t } = useTranslation();
  const [incomeHeads, setIncomeHeads] = useState<{ id: number; name: string }[]>([]);
  const [initialValues, setInitialValues] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [pendingForm, setPendingForm] = useState<any>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const router = useRouter();
  const params = useParams();
  const id = params?.id;

  useEffect(() => {
    async function fetchData() {
      setDataLoading(true);
      try {
        const [heads, incomes] = await Promise.all([
          fetchIncomeHeads(),
          fetchIncomes([
            "id",
            "name",
            "invoice_number",
            "amount",
            "date",
            "description",
            "income_head",
            "documents.id",
            "documents.attachment_filename",
            "documents.attachment_url",
            "documents.description",
          ]),
        ]);
        const headsArr = Array.isArray(heads) ? heads : heads.result || [];
        setIncomeHeads(headsArr);
        const income = (Array.isArray(incomes) ? incomes : incomes?.result || []).find((inc: any) => String(inc.id) === String(id));
        console.log("Income data:", income);
        if (income) {
          let date = income.date;
          if (date && typeof date === "object" && date.year && date.month && date.day) {
            const m = String(date.month).padStart(2, "0");
            const d = String(date.day).padStart(2, "0");
            date = `${date.year}-${m}-${d}`;
          }
          let amount = income.amount;
          if (amount && typeof amount === "object" && amount.decimal) {
            amount = amount.decimal;
          }
          let documents = income.documents || income["documents."] || [];
          if (documents.length && typeof documents[0] === "number") {
            documents = await fetchDocumentDetails(documents);
          }
          setInitialValues({
            incomeHead: String(income.income_head),
            name: income.name || "",
            invoiceNumber: income.invoice_number || "",
            date: date || "",
            amount: String(amount || ""),
            description: income.description || "",
            documents: documents.map((doc: any) => ({
              id: doc.id,
              filename: doc.attachment_filename || "",
              base64: doc.attachment_url || doc.attachment_url || null,
              description: doc.description || "",
            })) || [],
          });
        } else {
          console.log("Income not found for id:", id);
        }
      } catch (err) {
        console.error("Error fetching data:", err);
        // toast.error(t("editIncome.toast.error"));
      } finally {
        setDataLoading(false);
      }
    }
    fetchData();
  }, [id, t]);

  const handleSubmit = async (form: any) => {
    setPendingForm(form);
    setConfirmOpen(true);
  };

  const handleConfirmUpdate = async () => {
    setLoading(true);
    try {
      const documents = await Promise.all(
        (pendingForm.documents || []).map(async (doc: any) => ({
          id: doc.id,
          documentBase64: doc.file ? await fileToBase64(doc.file) : doc.base64 || null,
          documentFilename: doc.filename,
          description: doc.description || "",
        }))
      );
      const payload: any = {
        income_head: Number(pendingForm.incomeHead),
        name: pendingForm.name,
        invoice_number: pendingForm.invoiceNumber || null,
        date: pendingForm.date,
        amount: Number(pendingForm.amount),
        description: pendingForm.description || null,
        documents: documents.map((doc) => ({
          id: doc.id,
          document: doc.documentBase64,
          document_filename: doc.documentFilename,
          description: doc.description,
        })),
        deletedDocumentIds: pendingForm.deletedDocumentIds || [],
      };
      await updateIncome(Number(id), payload, initialValues.documents);
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("editIncome.toast.success")}
          subText={pendingForm.name}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      router.push("/school-admin/income/add-income");
    } catch (err: any) {
      // toast.custom((tItem) => (
      //   <Toast
      //     type="error"
      //     message={t("editIncome.toast.error")}
      //     subText={err.message || ""}
      //     onClose={() => toast.dismiss(tItem.id)}
      //   />
      // ));
    } finally {
      setLoading(false);
      setConfirmOpen(false);
      setPendingForm(null);
    }
  };

  if (dataLoading) return <div className="text-center py-8 text-gray-500">{t("editIncome.loading")}</div>;
  if (!initialValues) return <div className="text-center py-8 text-gray-500">{t("editIncome.notFound")}</div>;

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
              <MdShield size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t("editIncome.title")}</h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-600 mt-1.5">{t("editIncome.subtitle")}</div>
            </div>
          </div>
        </Flex>
        <div className="p-4">
          <IncomeForm
            mode="edit"
            initialValues={initialValues}
            incomeHeads={incomeHeads}
            loading={loading}
            onSubmit={handleSubmit}
            onCancel={() => router.push("/school-admin/income/add-income")}
          />
        </div>
        <ConfirmModal
          isOpen={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          onConfirm={handleConfirmUpdate}
          title={t("editIncome.confirm.title")}
          message={t("editIncome.confirm.message")}
          confirmLabel={t("editIncome.confirm.confirmLabel")}
          cancelLabel={t("editIncome.confirm.cancelLabel")}
          type="save"
        />
      </section>
    </Stack>
  );
};

export default EditIncomePage;