"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchStudentFees } from "@/lib/api/student-info/student-details";

export function useStudentFees(studentId: number | null) {
  const [fees, setFees] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!studentId) return;
    setLoading(true);
    try {
      const res = await fetchStudentFees(studentId);
      const arr = Array.isArray(res) ? res : (res as any)?.result || [];
      setFees(arr);
      setError(null);
    } catch (e: any) {
      setFees([]);
      setError(e?.message || "Failed to fetch fees");
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    if (!studentId) {
      setFees([]);
      setLoading(false);
      return;
    }
    let mounted = true;
    (async () => {
      setLoading(true);
      try {
        const res = await fetchStudentFees(studentId);
        if (!mounted) return;
        const arr = Array.isArray(res) ? res : (res as any)?.result || [];
        setFees(arr);
        setError(null);
      } catch (e: any) {
        if (!mounted) return;
        setFees([]);
        setError(e?.message || "Failed to fetch fees");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [studentId]);

  return { fees, loading, error, refreshFees: load, setFees } as const;
}


