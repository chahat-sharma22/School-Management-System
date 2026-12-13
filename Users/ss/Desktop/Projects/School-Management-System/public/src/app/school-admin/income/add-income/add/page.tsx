"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import IncomeForm from "@/components/forms/IncomeForm";
import { fetchIncomeHeads, createIncome } from '@/lib/api/income';
import { fileToBase64 } from '@/lib/utils';
import Toast from '@/components/ui/Toast';
import ConfirmModal from '@/components/ui/ConfirmModal';
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { MdShield } from "react-icons/md";
import { useTranslation } from "react-i18next";

const AddIncomePage = () => {
  const { t } = useTranslation();
  const [incomeHeads, setIncomeHeads] = useState<{ id: number; name: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [headsLoading, setHeadsLoading] = useState(true);
  const [pendingForm, setPendingForm] = useState<any>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setHeadsLoading(true);
    fetchIncomeHeads()
      .then((res) => {
        const heads = Array.isArray(res) ? res : res.result || [];
        setIncomeHeads(heads);
      })
      .catch(() => setIncomeHeads([]))
      .finally(() => setHeadsLoading(false));
  }, []);

  const handleSubmit = async (form: any) => {
    setPendingForm(form);
    setConfirmOpen(true);
  };

  const handleConfirmAdd = async () => {
    setLoading(true);
    try {
      const documents = await Promise.all(
        (pendingForm.documents || []).map(async (doc: any) => ({
          documentBase64: doc.file ? await fileToBase64(doc.file) : null,
          documentFilename: doc.filename,
          description: doc.description || '',
        }))
      );
      const result = await createIncome({
        income_head: Number(pendingForm.incomeHead),
        name: pendingForm.name,
        invoice_number: pendingForm.invoiceNumber || null,
        date: pendingForm.date,
        amount: Number(pendingForm.amount),
        description: pendingForm.description || null,
        documents: documents.map(doc => ({
          document: doc.documentBase64,
          document_filename: doc.documentFilename,
          description: doc.description,
        })),
      });
      if (result && result.error) {
        throw new Error(result.error.message || 'Failed to create income');
      }
      import('react-hot-toast').then(({ toast }) => {
        toast.dismiss();
        toast.custom((tItem) => (
          <Toast
            type="success"
            message={t("addIncome.toast.success")}
            subText={pendingForm.name}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      });
      setTimeout(() => {
        router.push('/school-admin/income/add-income');
      }, 100);
    } catch (err: any) {
      import('react-hot-toast').then(({ toast }) => {
        toast.dismiss();
      // toast.custom((tItem) => (
      //   <Toast
      //     type="error"
      //     message={t("addIncome.toast.error")}
      //     subText={err.message || ''}
      //     onClose={() => toast.dismiss(tItem.id)}
      //   />
      // ));
      });
    } finally {
      setLoading(false);
      setConfirmOpen(false);
      setPendingForm(null);
    }
  };

  if (headsLoading) return <div className="text-center py-8 text-gray-500">{t("addIncome.loading")}</div>;

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
              <MdShield size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("addIncome.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("addIncome.subtitle")}
              </div>
            </div>
          </div>
        </Flex>
        <div className="p-4">
          <IncomeForm
            mode="add"
            incomeHeads={incomeHeads}
            loading={loading}
            onSubmit={handleSubmit}
            onCancel={() => router.push('/school-admin/income/add-income')}
          />
        </div>
        <ConfirmModal
          isOpen={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          onConfirm={handleConfirmAdd}
          title={t("addIncome.confirm.title")}
          message={t("addIncome.confirm.message")}
          confirmLabel={t("addIncome.confirm.confirmLabel")}
          cancelLabel={t("addIncome.confirm.cancelLabel")}
          type="save"
        />
      </section>
    </Stack>
  );
};

export default AddIncomePage;