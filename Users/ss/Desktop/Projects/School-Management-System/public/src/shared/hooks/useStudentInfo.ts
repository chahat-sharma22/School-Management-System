"use client";

import { useEffect, useState } from "react";
import { readStudent } from "@/lib/api/student-info/student-details";

export function useStudentInfo(studentId: number | null) {
  const [student, setStudent] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!studentId) {
      setError("Student ID not found");
      setStudent(null);
      setLoading(false);
      return;
    }

    let mounted = true;
    setLoading(true);
    readStudent(studentId)
      .then((res) => {
        if (!mounted) return;
        setStudent(Array.isArray(res) ? res[0] : (res as any)?.result?.[0] || (res as any)?.result || null);
        setError(null);
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err?.message || "Failed to fetch student info");
        setStudent(null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [studentId]);

  return { student, loading, error } as const;
}


