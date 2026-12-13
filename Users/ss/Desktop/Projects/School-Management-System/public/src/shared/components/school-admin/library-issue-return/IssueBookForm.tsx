"use client";

import React, { useState, useEffect } from "react";
import FormInput from "@/shared/core/FormInput";
import Button from "@/components/ui/Button";
import { toast } from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { fetchBooks } from "@/lib/api/library/book-list";
import { issueBook, BookIssuePayload } from "@/lib/api/library/issue-return";
import { useTranslation } from "react-i18next";

interface Book {
  id: number;
  book_title: string;
  author: string;
  isbn_number: string;
  available: number;
}

interface IssueBookFormProps {
  memberId: number;
  memberType: 'student' | 'staff';
  libraryMemberId: number;
  onBookIssued?: () => void;
}

export default function IssueBookForm({ memberId, memberType, libraryMemberId, onBookIssued }: IssueBookFormProps) {
  const { t } = useTranslation();
  const [books, setBooks] = useState<Book[]>([]);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [dueReturnDate, setDueReturnDate] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [booksLoading, setBooksLoading] = useState(false);

  // Fetch books from API
  const fetchBooksData = async () => {
    setBooksLoading(true);
    try {
      const response = await fetchBooks();
      setBooks(response.result || []);
    } catch (error) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("Library.Issue.Failed to fetch books!")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setBooksLoading(false);
    }
  };

  // Get book details when book is selected
  const fetchBookDetails = async (bookId: number) => {
    try {
      // Find the selected book
      const book = books.find(b => b.id === bookId);
      if (book) {
        setSelectedBook(book);
      }
    } catch (error) {
      toast.custom((t) => (
        <Toast
          type="error"
          message="Failed to fetch book details!"
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    }
  };

  // Issue book API call
  const handleIssueBook = async () => {
    if (!selectedBook || !dueReturnDate) return;
    
    setLoading(true);
    try {
      const payload: BookIssuePayload = {
        book: selectedBook.id,
        due_date: dueReturnDate,
        member: libraryMemberId
      };
      
      await issueBook(payload);
      
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("Library.Issue.Book issued successfully!")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      
      // Reset form
      setSelectedBook(null);
      setDueReturnDate("");
      
      // Trigger parent to refresh issued books list
      onBookIssued?.();
      
      // Refetch books to update available quantities
      await fetchBooksData();
    } catch (error) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("Library.Issue.Failed to issue book!")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  // Fetch books on component mount
  useEffect(() => {
    fetchBooksData();
  }, []);

  // Set default due date (today's date)
  useEffect(() => {
    const today = new Date();
    const formattedDate = today.toISOString().split('T')[0]; // Format: YYYY-MM-DD
    setDueReturnDate(formattedDate);
  }, []);

  const handleBookChange = (value: any) => {
    const stringValue = value?.toString() || "";
    const bookId = parseInt(stringValue);
    if (bookId) {
      fetchBookDetails(bookId);
    } else {
      setSelectedBook(null);
    }
  };

  const isSaveEnabled = selectedBook && selectedBook.available > 0 && dueReturnDate;

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="border-b border-gray-200 pb-3">
        <h2 className="text-lg font-semibold text-gray-800">{t("Library.Issue.Issue Book")}</h2>
      </div>

      {/* Books Dropdown */}
      <div className="space-y-2">
        <FormInput
          label={t("Library.Issue.Books")}
          required = {true}
          type="select"
          placeholder={t("Library.Issue.Select")}
          value={selectedBook?.id?.toString() || ""}
          onChange={handleBookChange}
          options={books.map(book => ({
            value: book.id.toString(),
            label: `${book.book_title} - ${book.author}`
          }))}
          loading={booksLoading}
          fullWidth
        />
        
        {/* Available Quantity Display */}
        {selectedBook && (
          <div className="mt-2 p-3 bg-gray-50 rounded-md">
            <p className="text-sm text-gray-600">
              <span className="font-medium">{t("Library.Issue.Available Quantity:")}</span>{" "}
              <span className={`font-semibold ${
                selectedBook.available > 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                {selectedBook.available}
              </span>
            </p>
            {selectedBook.available === 0 && (
              <p className="text-xs text-red-500 mt-1">
                {t("Library.Issue.This book is currently not available for issue.")}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Due Return Date */}
      <div className="space-y-2">
        <FormInput
          type="date"
          label={t("Library.Issue.Due Return Date")}
          name="due_date"
          required={true}
          value={dueReturnDate}
          onChange={(value) => {
            const dateValue = value ? (value as any).format('YYYY-MM-DD') : '';
            setDueReturnDate(dateValue);
          }}
          placeholder={t("Library.Issue.Select due return date")}
          dateFormat="YYYY-MM-DD"
          fullWidth
          disablePast={true}
        />
      </div>

      {/* Save Button */}
      <div className="border-t border-gray-200 pt-4">
        <div className="flex justify-end">
          <Button
            onClick={handleIssueBook}
            disabled={!isSaveEnabled || loading}
            loading={loading}
            className="px-6 py-2"
          >
            {t("Library.Issue.Save")}
          </Button>
        </div>
      </div>
    </div>
  );
}