"use client";

import { useEffect, useState } from "react";

type UserLike = {
  user_type?: string;
};

export function useStudentSelection(user?: UserLike | null) {
  const getInitialStudentId = () => {
    if (typeof window === "undefined") return null;
    if (user?.user_type === "SCHOOL_STUDENT") {
      return localStorage.getItem("studentId") ? Number(localStorage.getItem("studentId")) : null;
    }
    if (user?.user_type === "SCHOOL_PARENT") {
      return localStorage.getItem("student") ? Number(localStorage.getItem("student")) : null;
    }
    return null;
  };

  const [studentId, setStudentId] = useState<number | null>(getInitialStudentId);

  useEffect(() => {
    if (user?.user_type !== "SCHOOL_PARENT") return;

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "student") {
        const newStudentId = e.newValue ? Number(e.newValue) : null;
        setStudentId(newStudentId);
      }
    };

    const handleStudentSwitch = (e: Event) => {
      const custom = e as CustomEvent;
      const newStudentId = custom.detail?.studentId || null;
      setStudentId(newStudentId);
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("studentSwitched", handleStudentSwitch as EventListener);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("studentSwitched", handleStudentSwitch as EventListener);
    };
  }, [user?.user_type]);

  return { studentId, setStudentId } as const;
}


