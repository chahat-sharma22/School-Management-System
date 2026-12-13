// Utility helpers for Apply Leave module. Keep behavior identical to inlined versions.

export const formatDateFromObject = (date: any): string | null => {
  if (!date) return null;
  if (typeof date === "string") return date;
  if (typeof date === "object" && date.__class__ === "date") {
    return `${date.year}-${String(date.month).padStart(2, "0")}-${String(date.day).padStart(2, "0")}`;
  }
  return String(date);
};

export const formatDateToDDMMYYYY = (date: any): string => {
  const formattedDate = formatDateFromObject(date);
  if (!formattedDate) return "N/A";

  const parts = formattedDate.split("-");
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }

  return formattedDate;
};

export const calculateDays = (fromDate: any, toDate: any): number => {
  const formattedFrom = formatDateFromObject(fromDate);
  const formattedTo = formatDateFromObject(toDate);

  if (!formattedFrom || !formattedTo) return 0;

  const from = new Date(formattedFrom);
  const to = new Date(formattedTo);

  const diffTime = to.getTime() - from.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // inclusive

  return diffDays;
};


