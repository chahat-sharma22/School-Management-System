"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import BookForm from "@/components/forms/BookForm";
import { createBook } from "@/lib/api/library/book-list";
import Toast from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { MdShield } from "react-icons/md";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

const AddBookPage = () => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [pendingForm, setPendingForm] = useState<any>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const router = useRouter();

  const handleSubmit = async (form: any) => {
    setPendingForm(form);
    setConfirmOpen(true);
  };

  const handleConfirmAdd = async () => {
    setLoading(true);
    try {
      const payload: any = {
        book_title: pendingForm.book_title,
      };
      if (pendingForm.book_number) payload.book_number = pendingForm.book_number;
      if (pendingForm.isbn_number) payload.isbn_number = pendingForm.isbn_number;
      if (pendingForm.author) payload.author = pendingForm.author;
      if (pendingForm.publisher) payload.publisher = pendingForm.publisher;
      if (pendingForm.subject) payload.subject = pendingForm.subject;
      if (pendingForm.rack_number) payload.rack_number = pendingForm.rack_number;
      if (pendingForm.quantity) payload.quantity = Number(pendingForm.quantity);
      if (pendingForm.book_price) payload.book_price = Number(pendingForm.book_price);
      if (pendingForm.post_date) payload.post_date = pendingForm.post_date;
      if (pendingForm.description) payload.description = pendingForm.description;

      const result = await createBook(payload);

      if (result && result.error) {
        throw new Error(result.error.message || 'Failed to add book');
      }

      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("Library.book.Book added!")}
          subText={pendingForm.book_title}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));

      setTimeout(() => {
        router.push('/school-admin/library/book');
      }, 100);
    } catch (err: any) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("Library.book.Failed to add book")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setLoading(false);
      setConfirmOpen(false);
      setPendingForm(null);
    }
  };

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
                {t("Library.book.Add Book")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("Library.book.Add new books to your library inventory")}
              </div>
            </div>
          </div>
        </Flex>
        <div className="p-4">
          <BookForm
            mode="add"
            loading={loading}
            onSubmit={handleSubmit}
            onCancel={() => router.push('/school-admin/library/book')}
          />
        </div>
        <ConfirmModal
          isOpen={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          onConfirm={handleConfirmAdd}
          title={t("Library.book.Are you sure?")}
          message={t("Library.book.This action will add a new book record. Do you want to proceed?")}
          confirmLabel={t("Library.book.Yes, add it")}
          cancelLabel={t("Library.book.Cancel")}
          type="save"
        />
      </section>
    </Stack>
  );
};

export default AddBookPage;