// hooks/useStudentLibraryIssues.ts
import { useState, useEffect } from 'react';
import { trytonApiCall } from '@/lib/utils';

// === Updated Type with dueDate ===
export type StudentLibraryIssue = {
  id: number;
  title: string;
  bookNumber: string;
  author: string;
  issueDate: string;     // e.g. "Oct 25, 2024"
  dueDate: string;       // e.g. "Nov 10, 2024"
  returnDate: string | null;
};

// === Payload with due_date ===
const createPayload = (studentId: number) => ({
  jsonrpc: "2.0",
  method: "model.school.library.book.issue.search_read",
  id: 101,
  params: [
    [
      ["member.student", "=", studentId],
      [
        "OR",
        ["status", "=", "returned"],
        ["status", "=", "issued"]
      ]
    ],
    0,
    50, // Increased limit
    [["id", "DESC"]],
    [
      "id",
      "book.book_title",
      "book.book_number",
      "book.author",
      "issue_date",
      "due_date",      // Added
      "return_date"
    ],
    {}
  ]
});

// === Date Formatter ===
const formatTrytonDate = (dateObj: any): string => {
  if (!dateObj || dateObj.__class__ !== "date") return "—";
  const { year, month, day } = dateObj;
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
};

// === Hook ===
export const useStudentLibraryIssues = () => {
  const [issues, setIssues] = useState<StudentLibraryIssue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchIssues = async () => {
    try {
      setLoading(true);
      setError(null);

      const studentId = localStorage.getItem('studentId') || localStorage.getItem('student');
      if (!studentId) {
        setError("Student ID not found. Please log in.");
        setIssues([]);
        setLoading(false);
        return;
      }

      const payload = createPayload(parseInt(studentId));
      const data = await trytonApiCall(payload);

      if (Array.isArray(data) && data.length > 0) {
        const formatted: StudentLibraryIssue[] = data.map((item: any) => ({
          id: item.id,
          title: item["book."].book_title || "Unknown Book",
          bookNumber: item["book."].book_number || "—",
          author: item["book."].author || "Unknown Author",
          issueDate: formatTrytonDate(item.issue_date),
          dueDate: formatTrytonDate(item.due_date),        // Stored
          returnDate: item.return_date ? formatTrytonDate(item.return_date) : null
        }));
        setIssues(formatted);
      } else {
        setIssues([]);
      }
    } catch (err: any) {
      console.error("Library fetch error:", err);
      setError(err.message || "Failed to load issued books");
      setIssues([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIssues();
  }, []);

  const refetch = () => fetchIssues();

  return {
    issues,
    loading,
    error,
    refetch
  };
};