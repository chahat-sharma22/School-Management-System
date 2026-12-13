import i18n from "@/shared/hooks/useTranslation";
import { useCurrencyStore } from "@/lib/store/currencyStore";

export const formatAmount = (val: any) => {
  if (val == null) return "0.00";
  const num = typeof val === "object" && (val as any).decimal ? Number((val as any).decimal) : Number(val);
  const locale = i18n?.language || (typeof navigator !== "undefined" ? navigator.language : "en-US");
  const { currencyCode, currencySymbol } = useCurrencyStore.getState();

  try {
    if (currencyCode) {
      return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: currencyCode,
        minimumFractionDigits: 2
      }).format(num);
    }
    const formatted = new Intl.NumberFormat(locale, { minimumFractionDigits: 2 }).format(num);
    return currencySymbol ? `${currencySymbol}${formatted}` : formatted;
  } catch {
    return num.toFixed(2);
  }
};

export const getFeeType = (feeTypeId: number, feeTypeMap: Record<number, string>) => {
  return feeTypeMap[feeTypeId] || `Fee ID ${feeTypeId}`;
};

export const getClassSection = (student: any, classMap: Record<number, string>, sectionMap: Record<number, string>) => {
  const className = classMap[student.class_] || student.class_ || '-';
  const sectionName = sectionMap[student.section] || student.section || '-';
  return className && sectionName ? `${className} (${sectionName})` : className || '-';
};

export const normalizeStatus = (status: string) => {
  if (!status) return 'Unpaid';
  const lowerStatus = status.toLowerCase();
  if (lowerStatus === 'paid') return 'Paid';
  if (lowerStatus === 'partial') return 'Partial';
  return 'Unpaid';
};

export const getStudentPhotoSrc = (student: any) => {
  if (student?.student_photo_url) {
    return student.student_photo_url;
  }
  if (student?.student_photo?.base64) {
    return `data:image/jpeg;base64,${student.student_photo.base64.replace(/\n$/, '')}`;
  }
  return "/default-avatar.svg";
};

export const formatDate = (dateObj: any) => {
  if (!dateObj || typeof dateObj !== "object" || !dateObj.year || !dateObj.month || !dateObj.day) return "-";
  const { year, month, day } = dateObj;
  const locale = i18n?.language || (typeof navigator !== "undefined" ? navigator.language : "en-US");
  try {
    const date = new Date(year, (month as number) - 1, day as number);
    return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(date);
  } catch {
    const mm = String(month).padStart(2, "0");
    const dd = String(day).padStart(2, "0");
    return `${dd}/${mm}/${year}`;
  }
};

