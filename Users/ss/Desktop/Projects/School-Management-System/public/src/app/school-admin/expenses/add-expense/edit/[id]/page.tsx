"use client";
import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import ExpenseForm from "@/components/forms/ExpenseForm";
import { fetchExpenseHeads } from "@/lib/api/expense-head";
import { fetchAllExpenses, fetchDocumentDetails, updateExpense } from "@/lib/api/expense";
import { fileToBase64 } from "@/lib/utils";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { MdShield } from "react-icons/md";
import { useTranslation } from "react-i18next";

const EditExpensePage = () => {
  const { t } = useTranslation();
  const [expenseHeads, setExpenseHeads] = useState<{ id: number; name: string }[]>([]);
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
        const [heads, expenses] = await Promise.all([
          fetchExpenseHeads(),
          fetchAllExpenses([
            "id",
            "name",
            "invoice_number",
            "amount",
            "date",
            "description",
            "expense_head",
            "documents.id",
            "documents.attachment_filename",
            "documents.attachment_url",
            "documents.description",
          ]),
        ]);
        console.log("Fetched expenses:", expenses);
        const headsArr = Array.isArray(heads) ? heads : heads.result || [];
        setExpenseHeads(headsArr);
        const expense = Array.isArray(expenses) ? expenses.find((exp: any) => String(exp.id) === String(id)) :
                       expenses?.result ? expenses.result.find((exp: any) => String(exp.id) === String(id)) : null;
        console.log("Selected expense:", expense);
        if (expense) {
          let date = expense.date;
          if (date && typeof date === "object" && date.__class__ === "date") {
            const m = String(date.month).padStart(2, "0");
            const d = String(date.day).padStart(2, "0");
            date = `${date.year}-${m}-${d}`;
          }
          let amount = expense.amount;
          if (amount && typeof amount === "object" && amount.__class__ === "Decimal") {
            amount = amount.decimal;
          }
          let documents = expense.documents || expense["documents."] || [];
          if (Array.isArray(documents) && documents.length && typeof documents[0] === "number") {
            console.log("Fetching document details for IDs:", documents);
            documents = await fetchDocumentDetails(documents);
          }
          const processedDocuments = Array.isArray(documents) ? documents.map((doc: any) => {
            const base64 = doc.document_upload && doc.document.__class__ === "bytes" ? doc.document.base64 : doc.document_upload || null;
            const filename = doc.document_upload_filename || `document-${doc.id || Date.now()}`;
            console.log("Processed document:", { id: doc.id, filename, base64 });
            return {
              id: doc.id,
              filename,
              base64,
              description: doc.description || "",
            };
          }) : [];
          const initialData = {
            expenseHead: String(expense.expense_head || ""),
            name: expense.name || "",
            invoiceNumber: expense.invoice_number || "",
            date: date || "",
            amount: String(amount || ""),
            description: expense.description || "",
            documents: processedDocuments,
          };
          console.log("EditExpensePage initialValues:", initialData);
          setInitialValues(initialData);
        } else {
          console.warn("Expense not found for id:", id);
          toast.custom((tItem) => (
            <Toast
              type="error"
              message={t("editExpense.toast.notFound")}
              subText={t("editExpense.toast.notFoundSub", { id })}
              onClose={() => toast.dismiss(tItem.id)}
            />
          ));
        }
      } catch (err: any) {
        console.error("Fetch error:", err);
        // toast.custom((tItem) => (
        //   <Toast
        //     type="error"
        //     message={t("editExpense.toast.fetchError")}
        //     subText={err.message || t("editExpense.toast.updateError")}
        //     onClose={() => toast.dismiss(tItem.id)}
        //   />
        // ));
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
          document: doc.file ? await fileToBase64(doc.file) : doc.base64 || null,
          document_filename: doc.filename,
          description: doc.description || "",
        }))
      );
      const payload: any = {
        expense_head: Number(pendingForm.expenseHead),
        name: pendingForm.name,
        invoice_number: pendingForm.invoiceNumber || null,
        date: pendingForm.date,
        amount: Number(pendingForm.amount),
        description: pendingForm.description || null,
        documents,
        deletedDocumentIds: pendingForm.deletedDocumentIds || [],
      };
      console.log("Update expense payload:", payload);
      await updateExpense(Number(id), payload, initialValues.documents);
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("editExpense.toast.success")}
          subText={pendingForm.name}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      router.push("/school-admin/expenses/add-expense");
    } catch (err: any) {
      // toast.custom((tItem) => (
      //   <Toast
      //     type="error"
      //     message={t("editExpense.toast.updateError")}
      //     subText={err.message || t("editExpense.toast.updateError")}
      //     onClose={() => toast.dismiss(tItem.id)}
      //   />
      // ));
    } finally {
      setLoading(false);
      setConfirmOpen(false);
      setPendingForm(null);
    }
  };

  if (dataLoading) return <div className="text-center py-8 text-gray-500">{t("editExpense.loading")}</div>;
  if (!initialValues) return <div className="text-center py-8 text-gray-500">{t("editExpense.notFound")}</div>;

  console.log("Passing initialValues to ExpenseForm:", initialValues);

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
                {t("editExpense.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("editExpense.subtitle")}
              </div>
            </div>
          </div>
        </Flex>
        <div className="p-4">
          <ExpenseForm
            mode="edit"
            initialValues={initialValues}
            expenseHeads={expenseHeads}
            loading={loading}
            onSubmit={handleSubmit}
            onCancel={() => router.push("/school-admin/expenses/add-expense")}
          />
        </div>
        <ConfirmModal
          isOpen={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          onConfirm={handleConfirmUpdate}
          title={t("editExpense.confirm.title")}
          message={t("editExpense.confirm.message")}
          confirmLabel={t("editExpense.confirm.confirmLabel")}
          cancelLabel={t("editExpense.confirm.cancelLabel")}
          type="save"
        />
      </section>
    </Stack>
  );
};

export default EditExpensePage;