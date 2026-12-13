/* eslint-disable @typescript-eslint/explicit-function-return-type */
"use client";
import React from "react";
import { useCurrencyStore } from "@/lib/store/currencyStore";

import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// === import tenantStore ===
import { useTenantStore } from "@/lib/store/tenantStore";
import { injectTenantId } from "@/shared/lib/utils/tenantInjection";

// Import TimetableItem interface
export interface TimetableItem {
  subject: string;
  code: string;
  timeFrom: string;
  timeTo: string;
  teacher: string;
  room_no?: string;
  interval?: number;
}

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric"
  });
}

export function formatCurrency(amount: number) {
  const currencyCode = useCurrencyStore((s) => s.currencyCode) || "USD";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode
  }).format(amount);
}

export function truncateText(text: string, length: number) {
  if (text.length <= length) return text;
  return `${text.slice(0, length)}...`;
}

export function generatePagination(currentPage: number, totalPages: number) {
  // If total pages is 7 or less, show all pages
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  // If current page is among the first 3 pages
  if (currentPage <= 3) {
    return [1, 2, 3, 4, "...", totalPages];
  }

  // If current page is among the last 3 pages
  if (currentPage >= totalPages - 2) {
    return [1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }

  // If current page is somewhere in the middle
  return [1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages];
}

export function debounce<T extends (...args: unknown[]) => unknown>(func: T, wait: number) {
  let timeout: NodeJS.Timeout;

  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };

    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Helpers for session-aware filtering
const getSessionIdFromStorage = (): number | null => {
  if (typeof window === "undefined") return null;
  const selected = localStorage.getItem("selectedSessionId");
  const fromTenant = localStorage.getItem("currentSessionId");
  const raw = selected ?? fromTenant;
  if (!raw || raw.trim() === "") return null;
  const parsed = parseInt(raw, 10);
  if (isNaN(parsed) || parsed <= 0) return null;
  return parsed;
};

const addSessionToDomain = (domain: any[] = []): any[] => {
  const sessionId = getSessionIdFromStorage();
  if (!sessionId) return domain;
  if (Array.isArray(domain) && domain.some((d) => Array.isArray(d) && d[0] === "session")) return domain;
  return [...domain, ["session", "=", sessionId]];
};

const addSessionsToDomain = (domain: any[] = []): any[] => {
  const sessionId = getSessionIdFromStorage();
  if (!sessionId) return domain;
  if (Array.isArray(domain) && domain.some((d) => Array.isArray(d) && (d[0] === "sessions" || d[0] === "session"))) return domain;
  return [...domain, ["sessions", "=", sessionId]];
};

const addSessionToCreateRecords = (records: any[]): any[] => {
  const sessionId = getSessionIdFromStorage();
  if (!sessionId || !Array.isArray(records)) {
    if (typeof window !== "undefined" && !sessionId) {
      console.warn("Session ID not found in localStorage. Check if 'selectedSessionId' or 'currentSessionId' is set.");
    }
    return records;
  }
  return records.map((rec) => {
    if (rec && typeof rec === "object" && (rec.session === null || rec.session === undefined)) {
      return { ...rec, session: sessionId };
    }
    return rec;
  });
};

// Helper to get current academic year ID (same as session ID)
const getCurrentAcademicYearId = (): number | null => {
  return getSessionIdFromStorage();
};

// Helper to add current_academic_year to domain for model.school.student
const addCurrentAcademicYearToDomain = (domain: any[] = []): any[] => {
  const academicYearId = getCurrentAcademicYearId();
  if (!academicYearId) return domain;
  if (Array.isArray(domain) && domain.some((d) => Array.isArray(d) && d[0] === "current_academic_year")) return domain;
  return [...domain, ["current_academic_year", "=", academicYearId]];
};

// Helper to add current_academic_year to create records for model.school.student
const addCurrentAcademicYearToCreateRecords = (records: any[]): any[] => {
  const academicYearId = getCurrentAcademicYearId();
  if (!academicYearId || !Array.isArray(records)) return records;
  return records.map((rec) => (rec && typeof rec === "object" && rec.current_academic_year == null ? { ...rec, current_academic_year: academicYearId } : rec));
};

// Centralized model allowlists
const MODELS_WHITELIST = new Set<string>([
  "model.school.class.timetable", "model.school.fees.structure","model.school.teacher",
  "model.school.event",
  "model.school.student.attendance", "model.school.student.leave",
  "model.school.student.behaviour.points", "model.school.student.incident",
  "model.school.annual.calendar",
  "model.school.calendar.todo",
  "model.school.staff.idcard.template", "model.school.student.certificate.template", "model.school.student.idcard.template",
  "model.school.communication.email.history", "model.school.communication.email.template", "model.school.communication.notice.board",
  "model.school.student.resume",
  "model.school.content.type", "model.school.content", "model.school.content.share.url", "model.school.video.tutorial",
  "model.school.events.event",
  "model.school.admit.card.template", "model.school.exam.marks", "model.school.exam.subject", "model.school.exam.type", "model.school.exam", "model.school.exam.student", "model.school.marksheet.template", "model.school.result",
  "model.school.expense.head", "model.school.expense",
  "model.school.cumulative.fine", "model.school.student.fees.payment", "model.school.fees.group", "model.school.fees.type", "model.school.quick.fee.master",
  "model.school.front_office.purpose", "model.school.front_office.complaint_type", "model.school.front_office.source", "model.school.front_office.reference", "model.school.front_office.complaint", "model.school.front_office.phone_call_log", "model.school.front_office.admission_enquiry", "model.school.front_office.admission_enquiry_followup", "model.school.front_office.postal_receive", "model.school.front_office.postal_dispatch", "model.school.front_office.visitor_book",
  "model.school.homework", "model.school.homework.submission", "model.school.daily_assignment.submission", "model.school.homework.daily_assignment",
  "model.school.attendance", "model.school.leave", "model.school.staff", "model.school.staff.payroll", "model.school.staff.payslip",
  "model.school.inventory.item.category", "model.school.inventory.item.store", "model.school.inventory.item.stock", "model.school.inventory.item", "model.school.inventory.item.issue",
  "model.school.income.head", "model.school.income",
  "model.school.lesson", "model.school.lesson_name", "model.school.topic_name", "model.school.topic", "model.school.lesson_plan",
  "model.school.library.book", "model.school.library.book.issue", "model.school.library.member",
  "model.school.hostel", "model.school.hostel_room", "model.school.hostel.allocation", "model.school.hostel.fee", "model.school.house",
  "model.school.student.timeline",
  "model.school.transport.pickup.point", "model.school.transport.route", "model.school.transport.vehicle", "model.school.student.transport.fees", "model.school.student.monthly.transport.fee",
]);

const MODELS_WITH_SESSIONS = new Set<string>([
  "model.school.staff",
  "model.school.teacher",
  "model.school.staff.idcard.template",
  "model.school.student.certificate.template",
  "model.school.student.idcard.template",
  "model.school.communication.email.template",
  "model.school.admit.card.template",
  "model.school.exam.group",
  "model.school.exam.type",
  "model.school.marksheet.template",
  "model.school.expense.head",
  "model.school.fees.group",
  "model.school.fees.type",
  "model.school.front_office.purpose",
  "model.school.front_office.complaint_type",
  "model.school.front_office.reference",
  "model.school.front_office.source",
  "model.school.income.head",
  "model.school.inventory.item.category",
  "model.school.inventory.item.store",
  "model.school.inventory.item.stock",
  "model.school.inventory.item",
  "model.school.lesson",
  "model.school.lesson.name",
  "model.school.topic.name",
  "model.school.topic",
  "model.school.library.book",
  "model.school.library.member",
  "model.school.house",
  "model.school.transport.vehicle",
  "model.school.transport.pickup.point",
  "model.school.transport.route",
  "model.school.hostel",
  "model.school.hostel_room",
  "model.school.content.type",
  "model.school.content",
  "model.school.video.tutorial",
]);

const shouldInjectSession = (method?: string): { base: string | null; op: "create" | "search_read" | "search_count" | null } => {
  if (!method) return { base: null, op: null };
  const ops = ["create", "search_read", "search_count"] as const;
  for (const op of ops) {
    if (method.endsWith(`.${op}`)) {
      const base = method.slice(0, -(op.length + 1));
      return { base, op };
    }
  }
  return { base: null, op: null };
};

// Export session injection logic for use in http interceptor
export function injectSessionIntoPayload(payload: any): void {
  if (!payload || typeof payload !== "object" || !Array.isArray(payload.params)) return;
  
  const method: string | undefined = payload.method;
  
  // Handle model.res.user.read separately
  if (method === "model.res.user.read" && Array.isArray(payload.params[1])) {
    if (!payload.params[1].includes("current_session")) {
      payload.params[1].push("current_session");
    }
  }
  
  const { base, op } = shouldInjectSession(method);
  if (base && op) {
    const sessionId = getSessionIdFromStorage();
    
    // Special handling for model.school.student - add current_academic_year
    if (base === "model.school.student") {
      if ((op === "search_read" || op === "search_count") && Array.isArray(payload.params[0])) {
        payload.params[0] = addCurrentAcademicYearToDomain(payload.params[0]);
      } else if (op === "create" && Array.isArray(payload.params[0])) {
        payload.params[0] = addCurrentAcademicYearToCreateRecords(payload.params[0]);
      }
    } else if (MODELS_WITH_SESSIONS.has(base)) {
      // For MODELS_WITH_SESSIONS: use "sessions" for search_read/search_count, "session" for create
      if ((op === "search_read" || op === "search_count") && Array.isArray(payload.params[0])) {
        if (sessionId) {
          payload.params[0] = addSessionsToDomain(payload.params[0]);
        }
      } else if (op === "create" && Array.isArray(payload.params[0])) {
        if (sessionId) {
          payload.params[0] = addSessionToCreateRecords(payload.params[0]);
        }
      }
    } else if (MODELS_WHITELIST.has(base)) {
      if ((op === "search_read" || op === "search_count") && Array.isArray(payload.params[0])) {
        payload.params[0] = addSessionToDomain(payload.params[0]);
      } else if (op === "create" && Array.isArray(payload.params[0])) {
        if (sessionId) {
          payload.params[0] = addSessionToCreateRecords(payload.params[0]);
        }
      }
    }
  }
}

export async function trytonApiCall(payload: any) {
  // Attempt auto-injection prior to dispatch
  try {
    if (payload && typeof payload === "object" && Array.isArray(payload.params)) {
      const method: string | undefined = payload.method;
      
      // Handle model.res.user.read separately (doesn't match shouldInjectSession pattern)
      if (method === "model.res.user.read" && Array.isArray(payload.params[1])) {
        if (!payload.params[1].includes("current_session")) {
          payload.params[1].push("current_session");
        }
      }
      
      const { base, op } = shouldInjectSession(method);
      if (base && op) {
        const sessionId = getSessionIdFromStorage();
        
        // Special handling for model.school.student - add current_academic_year
        if (base === "model.school.student") {
          if ((op === "search_read" || op === "search_count") && Array.isArray(payload.params[0])) {
            payload.params[0] = addCurrentAcademicYearToDomain(payload.params[0]);
          } else if (op === "create" && Array.isArray(payload.params[0])) {
            payload.params[0] = addCurrentAcademicYearToCreateRecords(payload.params[0]);
          }
        } else if (MODELS_WITH_SESSIONS.has(base)) {
          // For MODELS_WITH_SESSIONS: use "sessions" for search_read/search_count, "session" for create
          if ((op === "search_read" || op === "search_count") && Array.isArray(payload.params[0])) {
            if (sessionId) {
              const originalDomain = payload.params[0];
              payload.params[0] = addSessionsToDomain(payload.params[0]);
              console.log(`[${base}.${op}] Added sessions filter. Domain:`, JSON.stringify(payload.params[0]));
            } else {
              console.warn(`[${base}.${op}] Session ID not found. Cannot add sessions filter.`);
            }
          } else if (op === "create" && Array.isArray(payload.params[0])) {
            if (sessionId) {
              const originalRecords = JSON.parse(JSON.stringify(payload.params[0]));
              payload.params[0] = addSessionToCreateRecords(payload.params[0]);
              console.log(`[${base}.${op}] Added session to records. Before:`, JSON.stringify(originalRecords), "After:", JSON.stringify(payload.params[0]));
            } else {
              console.warn(`[${base}.${op}] Session ID not found. Cannot add session to create records.`);
            }
          }
        } else if (MODELS_WHITELIST.has(base)) {
          if ((op === "search_read" || op === "search_count") && Array.isArray(payload.params[0])) {
            payload.params[0] = addSessionToDomain(payload.params[0]);
          } else if (op === "create" && Array.isArray(payload.params[0])) {
            if (sessionId) {
              payload.params[0] = addSessionToCreateRecords(payload.params[0]);
            }
          }
        }
      }
    }
  } catch (e) {
    console.warn("Session auto-injection skipped:", e);
  }
  const apiUrl = process.env.NEXT_PUBLIC_TRYTON_API_URL;
  if (!apiUrl) {
    throw new Error("API URL not defined in .env.local");
  }
  // Check for session token in localStorage
  const headers: Record<string, string> = {
    "Content-Type": "application/json"
  };
  if (typeof window !== "undefined") {
    const authToken = localStorage.getItem("authToken");
    if (authToken) {
      headers["Session"] = authToken;
      headers["Authorization"] = `Session ${authToken}`;
      headers["Cookie"] = `sid=${authToken}`;
    }
  }

  const tenantId = getCurrentTenantId();
  const processedPayload = injectTenantId(payload, tenantId);

  const response = await fetch(apiUrl, {
    method: "POST",
    headers,
    body: JSON.stringify(processedPayload)
  });

  let data = null;
  const text = await response.text();
  try {
    data = text ? JSON.parse(text) : null;
  } catch (e) {
    console.warn("Failed to parse JSON:", e);
    data = null;
  }

  if (!response.ok) {
    let errorMessage = "";
    let subText = "";

    // Handle different HTTP status codes
    switch (response.status) {
      case 401:
        errorMessage = "Session expired";
        subText = "Please login again to continue";
        // Clear auth token and redirect to login
        if (typeof window !== "undefined") {
          localStorage.removeItem("authToken");
          localStorage.removeItem("productRole")
          localStorage.removeItem("schoolName")
          window.location.href = "/login";
        }
        break;
      case 400:
        // Display backend error message
        errorMessage = data?.error?.message || data?.message || "Bad request";
        subText = "Please check and try again";
        break;
      case 500:
        errorMessage = data?.error?.message || "Something went wrong"
        subText = "Please try again later";
        break;
      default:
        errorMessage = data?.error?.message || data?.message || `HTTP error! status: ${response.status}`;
        subText = "An unexpected error occurred";
        break;
    }

    // Show toast notification (except for teacher conflicts)
    showErrorToast(errorMessage, subText);
    throw new Error(errorMessage);
  }

  if (data?.error) {
    const errorMessage = data.error.message || data.error;

    // Don't show toast for teacher conflicts - let the component handle it
    if (errorMessage.includes("Teacher Conflict")) {
      throw new Error(errorMessage);
    }

    throw new Error(errorMessage);
  }

  // Always return null for { result: null } or { result: true } or { result: [] }
  // if (data?.result === null || data?.result === true || (Array.isArray(data?.result) && data.result.length === 0)) {
  //   return null;
  // }

  const result = data?.result ?? data;
  return result;
}

// Utility functions for role-based access control
export const isViewMode = (): boolean => {
  if (typeof window === "undefined") return false;
  return localStorage.getItem("isViewMode") === "true";
};

export const getCurrentRole = (): string => {
  if (typeof window === "undefined") return "school_admin";
  return localStorage.getItem("productRole") || "school_admin";
};

export const getViewRole = (): string => {
  if (typeof window === "undefined") return "school_admin";
  return localStorage.getItem("viewRole") || "school_admin";
};

export const getEffectiveRole = (): string => {
  if (isViewMode()) {
    return getViewRole();
  }
  return getCurrentRole();
};

export const canEdit = (): boolean => !isViewMode();

export const canDelete = (): boolean => !isViewMode();

export const canCreate = (): boolean => !isViewMode();

// Business context utilities
export const getCurrentBusiness = (): string => {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("currentBusiness") || "";
};

export const setBusinessContext = (
  businessName: string,
  isViewMode: boolean = false,
  viewRole: string = "school_admin"
) => {
  if (typeof window === "undefined") return;
  localStorage.setItem("currentBusiness", businessName);
  localStorage.setItem("isViewMode", isViewMode.toString());
  localStorage.setItem("viewRole", viewRole);
};

export const clearBusinessContext = () => {
  if (typeof window === "undefined") return;
  localStorage.removeItem("currentBusiness");
  localStorage.removeItem("isViewMode");
  localStorage.removeItem("viewRole");
};

// Toast utility function for displaying error messages
export const showErrorToast = (message: string, subText?: string) => {
  if (typeof window === "undefined") return;

  // Dynamically import toast and Toast component
  import("react-hot-toast").then(({ default: toast }) => {
    import("@/components/ui/Toast").then(({ default: Toast }) => {
      toast.custom((t) =>
        React.createElement(Toast, {
          type: "error",
          message,
          subText,
          onClose: () => toast.dismiss(t.id)
        })
      );
    });
  });
};

// Toast utility function for displaying success messages
export const showSuccessToast = (message: string, subText?: string) => {
  if (typeof window === "undefined") return;

  // Dynamically import toast and Toast component
  import("react-hot-toast").then(({ default: toast }) => {
    import("@/components/ui/Toast").then(({ default: Toast }) => {
      toast.custom((t) =>
        React.createElement(Toast, {
          type: "success",
          message,
          subText,
          onClose: () => toast.dismiss(t.id)
        })
      );
    });
  });
};

// Utility to convert a File to base64 string
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Remove the data:*/*;base64, part if present
      const base64 = result.split(",")[1] || result;
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function getCurrentTenantId() : number | null {
  try{
    const tenantId = useTenantStore.getState().getTenantId();
    if (tenantId) return tenantId;

    // Fallback: try to get from localStorage
    if (typeof window !== "undefined" && typeof localStorage !== "undefined") {
      const storedTenantId = localStorage.getItem("tenantIDs");

      if (storedTenantId) {
        const parsedId = Number(storedTenantId);
        return isNaN(parsedId) ? null : parsedId;
      }
    }
    // Nothing found
    return null;
  } catch (error) {
    console.error("Error getting tenant ID", error);
    return null;
  }
}
