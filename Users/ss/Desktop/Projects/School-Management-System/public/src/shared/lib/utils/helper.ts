import type { Dayjs } from "dayjs";
import dayjs from "dayjs";
import {
  cloneDeep,
  forOwn,
  isArray,
  isBoolean,
  isEmpty,
  isEqual,
  isNull,
  isNumber,
  isObject,
  isPlainObject,
  isString,
  isUndefined,
  pull,
  trim
} from "lodash";

import { CalendarMonths } from "./constants";

// Type definitions
type PrimitiveType = string | number | boolean | null | undefined;
type ObjectType = Record<string, any>;
type ArrayType = any[];
// eslint-disable-next-line @typescript-eslint/no-unused-vars
type AnyValue = PrimitiveType | ObjectType | ArrayType;

interface DiffResult {
  changed: boolean;
  changedSettings: any;
}

interface DiffValuesParams {
  newValue: any;
  originalValue: any;
  ignoreList?: (string | number)[];
  checkKeys?: string[];
}

interface ReactElementType {
  $$typeof: symbol;
}

export function getType(value: any): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value === "object" ? "object" : typeof value;
}

export const insertIf = <T>(condition: boolean, element: T): T | any[] => (condition ? element : []);

export function isValidEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  // A simple regex for email validation
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
}

export function validatePassword(password: string | null | undefined): boolean {
  if (!password) return false;
  // At least one lowercase letter, one uppercase letter, one number, and one special character
  // const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  return password.length >= 6;
}

// export async function uploadFileHelper(file: File | null): Promise<any> {
//   if (!file) return null;
//   try {
//     const formData = new FormData();
//     formData.append("file", file);
//     const response = await fetch(`${apiBaseUrl}/api/method/upload_file`, {
//       method: "POST",
//       body: formData,
//       credentials: "include",
//     });
//     if (response.ok) {
//       const result = await response.json();
//       if (result.message && result.message.file_url) {
//         return result.message;
//       }
//     }
//     return await new Promise((resolve, reject) => {
//       const reader = new FileReader();
//       reader.onload = (e) => resolve(e.target?.result);
//       reader.onerror = reject;
//       reader.readAsDataURL(file);
//     });
//   } catch (error) {
//     return await new Promise((resolve, reject) => {
//       const reader = new FileReader();
//       reader.onload = (e) => resolve(e.target?.result);
//       reader.onerror = reject;
//       reader.readAsDataURL(file);
//     });
//   }
// }

export function formatDate(
  dateInput: string | Date | number | null | undefined,
  format: string = "YYYY-MM-DD"
): string {
  if (!dateInput) return "-";
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return String(dateInput);

  const day = date.getDate();
  const month = date.getMonth() + 1;
  const year = date.getFullYear();
  const shortMonthNames = Object.keys(CalendarMonths)?.map(toTitleCase);
  const longMonthNames = Object.values(CalendarMonths)?.map(toTitleCase);

  return format.toLowerCase().replace(/yyyy|yy|mmmm|mmm|mm|m|dd|d/g, (token: string) => {
    switch (token.toLowerCase()) {
      case "yyyy":
        return year.toString();
      case "yy":
        return year.toString().slice(-2);
      case "mmmm":
        return longMonthNames[month - 1];
      case "mmm":
        return shortMonthNames[month - 1];
      case "mm":
        return month.toString().padStart(2, "0");
      case "m":
        return month.toString();
      case "dd":
        return day.toString().padStart(2, "0");
      case "d":
        return day.toString();
      default:
        return token;
    }
  });
}

export function parseAnyTime(input: string | number | Date | null | undefined): Date | null {
  if (!input) return null;

  if (input instanceof Date) return input;
  if (typeof input === "number") return new Date(input);

  let str = String(input).trim();

  // If native Date can parse it directly
  let date = new Date(str);
  if (!isNaN(date.getTime())) return date;

  // --- Normalization layer ---
  // 1. Handle "6.35am", "6-35 pm", "6h35"
  str = str
    .replace(/(\d{1,2})[.\-h](\d{2})\s*(am|pm)?/i, "$1:$2 $3") // "6.35am" → "6:35 am"
    .replace(/(\d{3,4})(am|pm)?/i, (_, digits, meridiem) => {
      // "0635" → "06:35"
      const h = digits.slice(0, -2);
      const m = digits.slice(-2);
      return `${h}:${m}${meridiem ? " " + meridiem : ""}`;
    })
    .replace(/\s+/g, " ") // collapse spaces
    .toUpperCase(); // normalize AM/PM

  // Try parsing again
  date = new Date(str);
  if (!isNaN(date.getTime())) return date;

  return null; // still invalid
}

export function formatTime(
  timeInput: Dayjs | string | Date | number | null | undefined,
  format: string = "HH:mm:ss"
): string {
  if (!timeInput) return "-";
  let date = dayjs(parseAnyTime(timeInput as any));
  if (!date.isValid()) date = dayjs(formatDate(new Date(), "dd-MM-yyyy ") + timeInput);
  if (!date.isValid()) return String(timeInput);

  const hours = date.hour();
  const minutes = date.minute();
  const seconds = date.second();

  return format.replace(/hh|h|HH|H|mm|m|ss|s|a|A/g, (token: string) => {
    switch (token) {
      // 24-hour
      case "HH":
        return hours.toString().padStart(2, "0");
      case "H":
        return hours.toString();

      // 12-hour
      case "hh":
        return (hours % 12 || 12).toString().padStart(2, "0");
      case "h":
        return (hours % 12 || 12).toString();

      // Minutes
      case "mm":
        return minutes.toString().padStart(2, "0");
      case "m":
        return minutes.toString();

      // Seconds
      case "ss":
        return seconds.toString().padStart(2, "0");
      case "s":
        return seconds.toString();

      // AM/PM
      case "a":
        return hours < 12 ? "am" : "pm";
      case "A":
        return hours < 12 ? "AM" : "PM";

      default:
        return token;
    }
  });
}

export function toUTCFormat(time: string | Date | number | null | undefined): string {
  if (!time) return ""; 

  let date: Date;

  if (typeof time === "string") {
    if (time.includes(":")) {
      const [hours, minutes] = time.split(":").map(Number);
      date = new Date();
      date.setHours(hours, minutes, 0, 0);
    } else {
      date = new Date(time);
    }
  } else {
    date = new Date(time);
  }

  const utcHours = date.getUTCHours().toString().padStart(2, "0");
  const utcMinutes = date.getUTCMinutes().toString().padStart(2, "0");
  const utcSeconds = date.getUTCSeconds().toString().padStart(2, "0");

  return `${utcHours}:${utcMinutes}:${utcSeconds}`;
}



export const isStrictObject = (variable: any): variable is ObjectType =>
  isObject(variable) && variable !== null && !Array.isArray(variable) && isPlainObject(variable);

export const toLowerCaseTrimedString = (value: any): string => trim(value?.toString()?.toLowerCase());

export const isStringNumberBoolean = (value: any): value is string | number | boolean =>
  isString(value) || isNumber(value) || isBoolean(value);

export const compare = (item: any, search: any, strict: boolean = false): boolean => {
  // In strict mode, no normalization - direct comparison
  if (strict) {
    return isEqual(item, search);
  }

  // Non-strict mode: normalize strings, numbers, and booleans
  const normalizedItem = isStringNumberBoolean(item) ? toLowerCaseTrimedString(item) : item;
  const normalizedSearch = isStringNumberBoolean(search) ? toLowerCaseTrimedString(search) : search;

  const typeOfItem = typeof normalizedItem;
  const typeOfSearch = typeof normalizedSearch;

  // Type mismatch after normalization
  if (typeOfItem !== typeOfSearch) return false;

  // Handle primitives (strings, numbers, booleans)
  if (isString(normalizedItem) || isNumber(normalizedItem) || isBoolean(normalizedItem)) {
    return normalizedItem === normalizedSearch;
  }

  // Handle objects
  if (isStrictObject(normalizedItem) && isStrictObject(normalizedSearch)) {
    const itemKeys = Object.keys(normalizedItem);
    const searchKeys = Object.keys(normalizedSearch);

    if (itemKeys.length !== searchKeys.length) return false;

    for (const key of itemKeys) {
      if (!(key in normalizedSearch)) return false;
      if (!compare(normalizedItem[key], normalizedSearch[key], strict)) {
        return false;
      }
    }
    return true;
  }

  // Handle arrays
  if (isArray(normalizedItem) && isArray(normalizedSearch)) {
    if (normalizedItem.length !== normalizedSearch.length) return false;

    // Order-independent comparison: every item in 'item' must have a match in 'search'
    return (
      normalizedItem.every((itemElement: any) =>
        normalizedSearch.some((searchElement: any) => compare(itemElement, searchElement, strict))
      ) &&
      normalizedSearch.every((searchElement: any) =>
        normalizedItem.some((itemElement: any) => compare(searchElement, itemElement, strict))
      )
    );
  }

  // Handle null, undefined, and other edge cases
  return normalizedItem === normalizedSearch;
};

/**
 * Deeply compares two values (objects or arrays), returning only the changed keys/indices recursively.
 * Ignores specified keys (for objects) or indices (for arrays).
 *
 * @param params - Object containing:
 *   - newValue: The new value (object, array, or primitive)
 *   - originalValue: The original value (object, array, or primitive)
 *   - ignoreList: Keys (for objects) or indices (for arrays) to ignore (optional)
 *   - checkKeys: Array of string keys to check. If empty, checks all keys (optional)
 * @returns Object containing changed status and changed settings
 */
export function diffValues({ newValue, originalValue, ignoreList = [], checkKeys = [] }: DiffValuesParams): DiffResult {
  // Helper to check if a value is a plain object
  const isPlainObject = (val: any): val is ObjectType => isObject(val) && !isArray(val) && val !== null;

  // Helper to check if a value is 'empty' (for our purposes)
  const isEmptyValue = (val: any): boolean =>
    val === undefined ||
    val === null ||
    val === "" ||
    (isArray(val) && val.length === 0) ||
    (isPlainObject(val) && Object.keys(val).length === 0);

  // If both are arrays
  if (isArray(newValue) && isArray(originalValue)) {
    const changedSettings: any[] = [];
    let changed = false;
    const maxLength = Math.max(newValue.length, originalValue.length);

    for (let i = 0; i < maxLength; i++) {
      if (ignoreList.includes(i)) continue;
      const nVal = newValue[i];
      const oVal = originalValue[i];

      if (i in newValue) {
        if (isPlainObject(nVal) || isArray(nVal)) {
          const { changed: nestedChanged, changedSettings: nestedDiff } = diffValues({
            newValue: nVal,
            originalValue: oVal
          });
          if (nestedChanged || (isEmptyValue(nVal) && !isEmptyValue(oVal))) {
            changedSettings[i] = nestedDiff;
            changed = true;
          }
        } else if (!isEqual(nVal, oVal) || (isEmptyValue(nVal) && !isEmptyValue(oVal))) {
          changedSettings[i] = nVal;
          changed = true;
        }
      } else if (i in originalValue) {
        // Index removed in newValue
        changedSettings[i] = undefined;
        changed = true;
      }
    }
    return { changed, changedSettings };
  }

  // If both are objects
  if (isPlainObject(newValue) && isPlainObject(originalValue)) {
    const changedSettings: ObjectType = {};
    let changed = false;

    // Determine which keys to check
    const allKeys = new Set([...Object.keys(newValue), ...Object.keys(originalValue)]);
    const keysToCheck = checkKeys.length > 0 ? checkKeys.filter((key) => allKeys.has(key)) : Array.from(allKeys);

    for (const key of keysToCheck) {
      if (ignoreList.includes(key)) continue;
      const nVal = newValue[key];
      const oVal = originalValue[key];

      if (key in newValue) {
        if (isPlainObject(nVal) || isArray(nVal)) {
          const { changed: nestedChanged, changedSettings: nestedDiff } = diffValues({
            newValue: nVal,
            originalValue: oVal
          });
          if (nestedChanged || (isEmptyValue(nVal) && !isEmptyValue(oVal))) {
            changedSettings[key] = nestedDiff;
            changed = true;
          }
        } else if (!isEqual(nVal, oVal) || (isEmptyValue(nVal) && !isEmptyValue(oVal))) {
          changedSettings[key] = nVal;
          changed = true;
        }
      } else if (key in originalValue) {
        // Key removed in newValue
        changedSettings[key] = undefined;
        changed = true;
      }
    }
    return { changed, changedSettings };
  }

  // For primitives or mismatched types
  if (!isEqual(newValue, originalValue) || (isEmptyValue(newValue) && !isEmptyValue(originalValue))) {
    return { changed: true, changedSettings: newValue };
  }
  return {
    changed: false,
    changedSettings: isArray(newValue) ? [] : isPlainObject(newValue) ? {} : newValue
  };
}

export const nullToEmptyString = (value: any): any => {
  if (value === null) return "";
  if (Array.isArray(value)) return value.map(nullToEmptyString);
  if (isStrictObject(value)) {
    return Object.fromEntries(Object.entries(value).map(([key, value]) => [key, nullToEmptyString(value)]));
  }
  return value;
};

export const toTitleCase = (str: string): string =>
  str.replace(/\w\S*/g, (txt: string) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());

// export const rgbaToHex = (color: string | { r: number; g: number; b: number; a: number }): string => {
//   if (typeof color === "string" && color.includes("#")) return color;
//   const { r, g, b, a } = color as { r: number; g: number; b: number; a: number };
//   const toHex = (v: number) => v.toString(16).padStart(2, "0");
//   const alpha = Math.round(a * 255);
//   return ("#" + toHex(r) + toHex(g) + toHex(b) + toHex(alpha)).toUpperCase();
// };

/**
 * Safely parses JSON string and can handle nested parsing
 * @param value - The value to parse (string, object, array, or any other type)
 * @param fallback - The fallback value if parsing fails (default: null)
 * @param parseNested - Whether to recursively parse nested string values (default: false)
 * @returns The parsed value or fallback
 */
export function jsonParse(value: any, fallback: any = null, parseNested: boolean = false): any {
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);

      if (parseNested) {
        return jsonParse(parsed, fallback, true);
      }

      return parsed;
    } catch {
      return fallback;
    }
  }

  if (!value || typeof value !== "object") return value;

  if (parseNested && Array.isArray(value)) {
    return value.map((item: any) => jsonParse(item, fallback, true));
  }

  if (parseNested && typeof value === "object") {
    const result: ObjectType = {};
    for (const [key, val] of Object.entries(value)) {
      result[key] = jsonParse(val, fallback, true);
    }
    return result;
  }

  return value;
}

export const pruneEmpty = (obj: any): any =>
  (function prune(current: any): any {
    forOwn(current, (value: any, key: string) => {
      if (
        isUndefined(value) ||
        isNull(value) ||
        isNaN(value) ||
        value === 0 ||
        (isString(value) && isEmpty(value)) ||
        (isObject(value) && isEmpty(prune(value)))
      ) {
        delete current[key];
      }
    });
    if (isArray(current)) pull(current, undefined);
    return current;
  })(cloneDeep(obj));

// export const sanitizeFilename = (filename: string): string => {
//   let sanitizedFilename = filename;
//   sanitizedFilename = replaceAll(sanitizedFilename, " ", "_");
//   sanitizedFilename = replaceAll(sanitizedFilename, "[()]", "");
//   return sanitizedFilename;
// };

export const replaceAll = (string: string, toReplace: string, replacement: string): string =>
  string.replace(new RegExp(`${toReplace}`, "g"), replacement);

export const isComponent = (component: any): component is ReactElementType =>
  component?.$$typeof === Symbol?.for("react.element");

export const hasValue = (value: any): boolean => {
  if (value === null || value === undefined) return false;

  if (typeof value === "string") return value.trim().length > 0;

  if (typeof value === "number") return value !== 0;

  if (Array.isArray(value)) return value.length > 0;

  if (typeof value === "object") return Object.keys(value).length > 0;

  return true;
};

export const isAuthorized = (userRoles: string[] = [], rolesToCheck: string | string[]): boolean =>
  userRoles.some((role: string) => isIncluded(role, rolesToCheck));

export const isIncluded = (searchString: string, searchWithIn: string | string[], strict: boolean = false): boolean =>
  typeof searchWithIn === "string"
    ? searchWithIn.includes(searchString)
    : searchWithIn?.some((item) => compare(item, searchString, strict));

export const generateId = (length: number = 16): string => {
  // High precision timestamp
  const now = Date.now(); // ms since epoch
  const perf = Math.floor((performance.now() * 1000) % 1e6); // micro precision, wrap at 1e6
  const timestampHex = now.toString(16).padStart(11, "0");
  const perfHex = perf.toString(16).padStart(5, "0");

  // Random entropy for collisions
  const characters = "ABCDEF0123456789abcdef";
  let randomPart = "";
  while ((timestampHex + perfHex + randomPart).length < length) {
    randomPart += characters.charAt(Math.floor(Math.random() * characters.length));
  }

  return (timestampHex + perfHex + randomPart).slice(0, length);
};

export const extractDateFromId = (id: string): Date => {
  // First 11 hex chars = Date.now()
  const timestampHex = id.slice(0, 11);
  const timestamp = parseInt(timestampHex, 16);
  return new Date(timestamp);
};

export async function fileToBase64(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  let binary = "";
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export const base64ToFile = (base64: string, filename: string): File | null => {
  if (!base64) return null;

  const arr = base64.split(",");
  if (arr.length !== 2) {
    throw new Error("Invalid base64 string");
  }

  const mimeMatch = arr[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : "application/octet-stream";

  const bstr = atob(arr[1]); // <-- only decode the base64 part
  let n = bstr.length;
  const u8arr = new Uint8Array(n);

  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }

  return new File([u8arr], filename, { type: mime });
};

type Operator = "=" | "like" | "ilike" | ">" | "<" | ">=" | "<=";

export interface Condition {
  field: string;
  operator: Operator;
  value: any;
}

export interface QueryParams {
  andConditions?: Condition[];
  orConditions?: Condition[];
  options?: {
    page?: number;
    limit?: number | null;
    sort?: [string, "asc" | "desc"][] | null;
    fields?: string[];
    hideTotal?: boolean;
  };
}

export interface QueryResponse {
  filter: any[];
  options: QueryOptions;
}

export interface QueryOptions {
  page?: number;
  limit?: number | null;
  sort?: [string, "asc" | "desc"][] | null;
  fields?: string[];
  hideTotal?: boolean;
}

export function buildQueryParams({ andConditions, orConditions, options }: QueryParams): QueryResponse {
  const { page = 1, limit = 10, sort = [["create_date", "desc"]], fields, hideTotal } = options || {};

  const filter: any[] = ["AND"];

  // --- AND conditions
  if (andConditions && andConditions?.length > 0) {
    andConditions.forEach(({ field, operator, value }) => {
      filter.push([field, operator, value]);
    });
  }

  // --- OR conditions
  if (orConditions && orConditions?.length > 0) {
    const orGroup: any[] = ["OR"];
    orConditions.forEach(({ field, operator, value }) => {
      orGroup.push([field, operator, value]);
    });

    if (orGroup.length > 1) {
      filter.push(orGroup);
    }
  }

  // --- Options (no nulls, only undefined if missing)
  const requestOptions = {
    offset: limit ? (page - 1) * limit : 0,
    limit,
    sort,
    fields,
    hideTotal
  } as QueryOptions;

  return { filter, options: requestOptions };
}

export function asArray<T = any>(value: any): T[] {
  return isArray(value) ? value : [];
}

export function asObject<T extends object = Record<string, any>>(value: any): T {
  return isStrictObject(value) ? (value as T) : ({} as T);
}

type NumberMode = "strict" | "loose"; // strict = Number(), loose = parseFloat()
type ReturnType = "int" | "float";

/**
 * Universal number reader/formatter
 */
export function formatNumber(
  value: any,
  options?: {
    decimals?: number;
    roundOff?: boolean;
    forceFill?: boolean;
    mode?: NumberMode; // "strict" = Number, "loose" = parseFloat
    returnType?: ReturnType; // "int" or "float"
  }
): number | string | any {
  const { decimals = 2, roundOff = false, forceFill = false, mode = "loose", returnType = "float" } = options || {};

  // --- Step 1: Parse
  const num = mode === "strict" ? Number(value) : parseFloat(value);
  if (isNaN(num)) return value;

  // --- Step 2: Convert to int or float
  let result: number;

  if (returnType === "int") {
    result = Math.trunc(num); // drop decimals
  } else {
    if (roundOff) {
      result = parseFloat(num.toFixed(decimals)); // normal rounding
    } else {
      const factor = Math.pow(10, decimals);
      result = Math.trunc(num * factor) / factor; // truncate
    }
  }

  // --- Step 3: Handle forceFill (always returns string)
  if (forceFill) {
    return result.toFixed(decimals);
  }

  return result;
}