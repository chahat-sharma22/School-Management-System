"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import BookForm from "@/components/forms/BookForm";
import { fetchBooks, updateBook } from "@/lib/api/library/book-list";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { MdShield } from "react-icons/md";
import { useTranslation } from "react-i18next";


const EditBookPage = () => {
  const { t } = useTranslation();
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
        const books = await fetchBooks([
          "id",
          "book_title",
          "book_number",
          "isbn_number",
          "author",
          "publisher",
          "subject",
          "rack_number",
          "quantity",
          "book_price",
          "post_date",
          "description",
        ]);
        const book = (Array.isArray(books) ? books : books?.result || []).find((bk: any) => String(bk.id) === String(id));
        if (book) {
          let post_date = book.post_date;
          if (post_date && typeof post_date === "object" && post_date.year && post_date.month && post_date.day) {
            const m = String(post_date.month).padStart(2, "0");
            const d = String(post_date.day).padStart(2, "0");
            post_date = `${post_date.year}-${m}-${d}`;
          }
          let book_price = book.book_price;
          if (book_price && typeof book_price === "object" && book_price.decimal) {
            book_price = book_price.decimal;
          }
          setInitialValues({
            book_title: book.book_title || "",
            book_number: book.book_number || "",
            isbn_number: book.isbn_number || "",
            author: book.author || "",
            publisher: book.publisher || "",
            subject: book.subject || "",
            rack_number: book.rack_number || "",
            quantity: String(book.quantity || ""),
            book_price: String(book_price || ""),
            post_date: post_date || "",
            description: book.description || "",
          });
        } else {
          console.error("Book not found for id:", id);
        }
      } catch (err) {
        console.error("Error fetching data:", err);
      } finally {
        setDataLoading(false);
      }
    }
    fetchData();
  }, [id]);

  const handleSubmit = async (form: any) => {
    setPendingForm(form);
    setConfirmOpen(true);
  };

  const handleConfirmUpdate = async () => {
    setLoading(true);
    try {
      const payload: any = {
        book_title: pendingForm.book_title,
        book_number: pendingForm.book_number || null,
        isbn_number: pendingForm.isbn_number || null,
        author: pendingForm.author || null,
        publisher: pendingForm.publisher || null,
        subject: pendingForm.subject || null,
        rack_number: pendingForm.rack_number || null,
        quantity: Number(pendingForm.quantity),
        book_price: pendingForm.book_price ? Number(pendingForm.book_price) : null,
        post_date: pendingForm.post_date || null,
        description: pendingForm.description || null,
      };

      await updateBook(Number(id), payload);
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("Library.book.Book updated!")}
          subText={pendingForm.book_title}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      router.push("/school-admin/library/book");
    } catch (err: any) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("Library.book.Failed to update book")}
          subText={err.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setLoading(false);
      setConfirmOpen(false);
      setPendingForm(null);
    }
  };

  if (dataLoading) return <div className="text-center py-8 text-gray-500">{t("Library.book.Loading...")}</div>;
  if (!initialValues) return <div className="text-center py-8 text-gray-500">{t("Library.book.Book not found.")}</div>;

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
              <MdShield size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t("Library.book.Edit Book")}</h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-600 mt-1.5">{t("Library.book.Update an existing book record")}</div>
            </div>
          </div>
        </Flex>
        <div className="p-4">
          <BookForm
            mode="edit"
            initialValues={initialValues}
            loading={loading}
            onSubmit={handleSubmit}
            onCancel={() => router.push("/school-admin/library/book")}
          />
        </div>
        <ConfirmModal
          isOpen={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          onConfirm={handleConfirmUpdate}
          title={t("Library.book.Are you sure?")}
          message={t("Library.book.This action will update the book record. Do you want to proceed?")}
          confirmLabel={t("Library.book.Yes, update it")}
          cancelLabel={t("Library.book.Cancel")}
          type="save"
        />
      </section>
    </Stack>
  );
};

export default EditBookPage;