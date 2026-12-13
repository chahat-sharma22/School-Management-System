/* eslint-disable max-len */
import React, {
  type ReactNode,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  useImperativeHandle,
  forwardRef
} from "react";

import { MdClose, MdOutlineCloudUpload } from "react-icons/md";

import type { SxProps, TextFieldProps } from "@mui/material";
import {
  Button,
  Checkbox,
  Stack,
  Switch,
  TextField,
  Typography,
  Select,
  MenuItem,
  Autocomplete,
  ButtonGroup,
  Button as MuiButton,
  CircularProgress,
  Radio,
  Tooltip
} from "@mui/material";
import { renderTimeViewClock, TimePicker } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import type { Dayjs } from "dayjs";
import dayjs from "dayjs";
import Image from "next/image";

import { ValidationRules } from "../lib/utils/constants";
import { formatNumber, hasValue, insertIf } from "../lib/utils/helper";
import { useTranslation } from "react-i18next";

// ============================================================================
// TYPES AND INTERFACES
// ============================================================================

// Validation Rule Types
type ValidationRule = ReturnType<(typeof ValidationRules)[keyof typeof ValidationRules]>;

// Validation Error Types
type ValidationErrorType = ValidationRule["type"];

// Enhanced FormInput Props
interface FormInputProps {
  label?: string;
  name?: string;
  type?:
    | "text"
    | "number"
    | "email"
    | "checkbox"
    | "switch"
    | "textarea"
    | "file"
    | "select"
    | "autocomplete"
    | "date"
    | "time"
    | "radio"
    | "buttonGroup";
  value?: string | number | boolean | File | null | undefined | Record<string, any> | any[] | Dayjs | null | "";
  onChange?: (
    value: string | number | boolean | File | null | undefined | Record<string, any> | any[] | Dayjs | null | "",
    forceChange?: boolean
  ) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  multiline?: boolean;
  rows?: number;
  fullWidth?: boolean;
  limit?: number;
  decimal?: number;
  fillDecimal?: boolean;
  max?: number;
  min?: number;
  readOnly?: boolean;
  allowNegative?: boolean;
  radioValidValue?:
    | string
    | number
    | boolean
    | File
    | null
    | undefined
    | Record<string, any>
    | any[]
    | Dayjs
    | null
    | "";
  sx?: SxProps;
  // New validation props
  validationRules?: ValidationRule[];
  onValidationError?: (errors: ValidationErrorType[]) => void;
  showError?: boolean;
  validateOnBlur?: boolean;
  validateOnChange?: boolean;
  debounceMs?: number;
  internalDebounceMs?: number; // Separate debounce for internal value management

  // File upload props
  accept?: string;
  multiple?: boolean;
  maxFileSize?: number; // in bytes

  // Enhanced character validation props
  onlyAlphabets?: boolean;
  onlyAlphaNumeric?: boolean;
  allowedSpecialChars?: string;
  includeNumbers?: boolean; // Explicit control for numbers when using allowedSpecialChars
  includeAlphabets?: boolean; // Explicit control for alphabets when using allowedSpecialChars
  preventInvalidInput?: boolean; // Whether to prevent typing invalid characters

  // Select props
  options?: Array<{ value: string | number; label: string }>;

  // Autocomplete props
  autocompleteOptions?: Array<{ value: string | number; label: string }>;
  freeSolo?: boolean;

  // Button group props
  buttonGroupOptions?: Array<{
    value: string | number;
    label: string;
    color?: "primary" | "secondary" | "error" | "info" | "success" | "warning";
  }>;

  // Date picker props
  dateFormat?: string;
  timeFormat?: string;
  disablePast?: boolean;
  disableFuture?: boolean;
  minDate?: string | Date | Dayjs;
  maxDate?: string | Date | Dayjs;

  loading?: boolean;

  slotProps?: any;

  // Strict space props
  strictSpace?: boolean;

  // Force quick change props
  forceQuickChange?: boolean;

  // Error label preference
  errorLabelPreference?: "name" | "label";
  showLabel?: boolean;

  // Default value
  defaultValue?: string | number | boolean | File | null | undefined | Record<string, any> | any[] | Dayjs | null | "";
}

export type FormInputHandle = {
  name: string;
  reset: () => void;
  getValue: () => any;
  submit: () => { error: Partial<Record<ValidationErrorType, string>>; value: any };
};
// ============================================================================
// CUSTOM HOOKS
// ============================================================================

// Hook for managing validation logic
const useValidation = (
  validationRules: ValidationRule[],
  label?: string,
  name?: string,
  min?: number,
  max?: number,
  errorLabelPreference?: "name" | "label",
  t?: (key: string, options?: any) => string
): {
  validationErrors: Partial<Record<ValidationErrorType, string>>;
  setValidationErrors: React.Dispatch<React.SetStateAction<Partial<Record<ValidationErrorType, string>>>>;
  validateInput: (inputValue: any) => Partial<Record<ValidationErrorType, string>>;
  clearValidationErrors: () => void;
  DEFAULT_ERROR_MESSAGES: Partial<Record<ValidationErrorType, string>>;
} => {
  const fieldName = errorLabelPreference === "label" ? label || name : name || label;
  const DEFAULT_ERROR_MESSAGES: Partial<Record<ValidationErrorType, string>> = useMemo(
    () => ({
      nonempty: t ? t("formInput.validation.nonempty", { field: fieldName }) : `${fieldName} cannot be empty`,
      regex: t ? t("formInput.validation.regex", { field: fieldName }) : `${fieldName} must be in a valid format`,
      minlength: t ? t("formInput.validation.minlength", { field: fieldName, min: min || 0 }) : `${fieldName} must be at least ${min} characters`,
      maxlength: t ? t("formInput.validation.maxlength", { field: fieldName, max: max || 0 }) : `${fieldName} must be at most ${max} characters`,
      min: t ? t("formInput.validation.min", { field: fieldName, min: min || 0 }) : `${fieldName} must be at least ${min}`,
      max: t ? t("formInput.validation.max", { field: fieldName, max: max || 0 }) : `${fieldName} must be at most ${max}`,
      email: t ? t("formInput.validation.email", { field: fieldName }) : `${fieldName} must be a valid email address`,
      custom: t ? t("formInput.validation.custom", { field: fieldName }) : `${fieldName} is invalid)`,
      password: t ? t("formInput.validation.password", { field: fieldName }) : `${fieldName} must be a valid password`
    }),
    [name, label, min, max, errorLabelPreference, fieldName, t]
  );

  const [validationErrors, setValidationErrors] = useState<Partial<Record<ValidationErrorType, string>>>({});

  const validateInput = useCallback(
    (inputValue: any): Partial<Record<ValidationErrorType, string>> => {
      if (!validationRules.length) return {};

      const errors: Partial<Record<ValidationErrorType, string>> = {};

      validationRules.forEach((rule: ValidationRule) => {
        switch (rule.type) {
          case "nonempty":
            if (!inputValue || (typeof inputValue === "string" && inputValue.trim() === "")) {
              errors.nonempty = DEFAULT_ERROR_MESSAGES.nonempty;
            }
            break;

          case "regex":
            if (inputValue && typeof inputValue === "string" && !rule.pattern.test(inputValue)) {
              errors.regex = rule.message || DEFAULT_ERROR_MESSAGES.regex;
            }
            break;

          case "minlength":
            if (inputValue && typeof inputValue === "string" && inputValue.length < rule.min) {
              errors.minlength = DEFAULT_ERROR_MESSAGES.minlength;
            }
            break;

          case "maxlength":
            if (inputValue && typeof inputValue === "string" && inputValue.length > rule.max) {
              errors.maxlength = DEFAULT_ERROR_MESSAGES.maxlength;
            }
            break;

          case "min":
            if (
              inputValue !== null &&
              inputValue !== undefined &&
              inputValue !== "" &&
              parseFloat(inputValue.toString()) < parseFloat(rule.value.toString())
            ) {
              errors.min = DEFAULT_ERROR_MESSAGES.min;
            }
            break;

          case "max":
            if (
              inputValue !== null &&
              inputValue !== undefined &&
              inputValue !== "" &&
              parseFloat(inputValue.toString()) > parseFloat(rule.value.toString())
            ) {
              errors.max = DEFAULT_ERROR_MESSAGES.max;
            }
            break;

          case "email":
            if (inputValue && typeof inputValue === "string") {
              const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
              if (!emailRegex.test(inputValue)) {
                errors.email = DEFAULT_ERROR_MESSAGES.email;
              }
            }
            break;

          case "custom":
            if (inputValue && !rule.validator(inputValue)) {
              errors.custom = rule.message || DEFAULT_ERROR_MESSAGES.custom;
            }
            break;

          case "password":
            if (inputValue && typeof inputValue === "string") {
              const password = inputValue;
              const options = rule.options;

              if (password.length < options.minLength) {
                errors.password = options.message || DEFAULT_ERROR_MESSAGES.password;
              } else if (options.requireUppercase && !/[A-Z]/.test(password)) {
                errors.password = options.message || DEFAULT_ERROR_MESSAGES.password;
              } else if (options.requireLowercase && !/[a-z]/.test(password)) {
                errors.password = options.message || DEFAULT_ERROR_MESSAGES.password;
              } else if (options.requireNumbers && !/\d/.test(password)) {
                errors.password = options.message || DEFAULT_ERROR_MESSAGES.password;
              } else if (options.requireSpecialChars && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
                errors.password = options.message || DEFAULT_ERROR_MESSAGES.password;
              }
            }
            break;
        }
      });

      return errors;
    },
    [validationRules, DEFAULT_ERROR_MESSAGES]
  );

  const clearValidationErrors = useCallback(() => {
    setValidationErrors({});
  }, []);

  return {
    validationErrors,
    setValidationErrors,
    validateInput,
    clearValidationErrors,
    DEFAULT_ERROR_MESSAGES
  };
};

// Hook for managing character validation
const useCharacterValidation = (
  onlyAlphabets: boolean,
  onlyAlphaNumeric: boolean,
  allowedSpecialChars: string,
  includeNumbers: boolean,
  includeAlphabets: boolean
): {
  getValidationRegex: () => RegExp | null;
  getCharacterRegex: () => RegExp | null;
} => {
  const getValidationRegex = useCallback((): RegExp | null => {
    if (!onlyAlphabets && !onlyAlphaNumeric && !allowedSpecialChars) {
      return null;
    }

    let characterSet = "";

    if (onlyAlphabets) {
      characterSet = "a-zA-Z";
      if (allowedSpecialChars) {
        const escapedChars = allowedSpecialChars;
        characterSet += escapedChars;
      }
    } else if (onlyAlphaNumeric) {
      characterSet = "a-zA-Z0-9";
      if (allowedSpecialChars) {
        const escapedChars = allowedSpecialChars;
        characterSet += escapedChars;
      }
    } else if (allowedSpecialChars) {
      if (includeAlphabets) {
        characterSet = "a-zA-Z";
      }
      if (includeNumbers) {
        characterSet += "0-9";
      }
      const escapedChars = allowedSpecialChars;
      characterSet += escapedChars;
    }

    return new RegExp(`^[${characterSet}]*$`);
  }, [onlyAlphabets, onlyAlphaNumeric, allowedSpecialChars, includeNumbers, includeAlphabets]);

  const getCharacterRegex = useCallback((): RegExp | null => {
    if (!onlyAlphabets && !onlyAlphaNumeric && !allowedSpecialChars) {
      return null;
    }

    let characterSet = "";

    if (onlyAlphabets) {
      characterSet = "a-zA-Z";
      if (allowedSpecialChars) {
        const escapedChars = allowedSpecialChars;
        characterSet += escapedChars;
      }
    } else if (onlyAlphaNumeric) {
      characterSet = "a-zA-Z0-9";
      if (allowedSpecialChars) {
        const escapedChars = allowedSpecialChars;
        characterSet += escapedChars;
      }
    } else if (allowedSpecialChars) {
      if (includeAlphabets) {
        characterSet = "a-zA-Z";
      }
      if (includeNumbers) {
        characterSet += "0-9";
      }
      const escapedChars = allowedSpecialChars;
      characterSet += escapedChars;
    }

    return new RegExp(`^[${characterSet}]$`);
  }, [onlyAlphabets, onlyAlphaNumeric, allowedSpecialChars, includeNumbers, includeAlphabets]);

  return { getValidationRegex, getCharacterRegex };
};

// Hook for managing debounced operations
const useDebounce = (
  delay: number
): {
  debouncedCallback: (callback: () => void) => void;
  clearDebounce: () => void;
} => {
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const debouncedCallback = useCallback(
    (callback: () => void) => {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
      const timer = setTimeout(callback, delay);
      setDebounceTimer(timer);
    },
    [debounceTimer, delay]
  );

  const clearDebounce = useCallback((): void => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      setDebounceTimer(null);
    }
  }, [debounceTimer]);

  useEffect(
    (): (() => void) => () => {
      if (debounceTimer) clearTimeout(debounceTimer);
    },
    [debounceTimer]
  );

  return { debouncedCallback, clearDebounce };
};

// ============================================================================
// INPUT COMPONENTS
// ============================================================================

// Text Input Component
const TextInputComponent = ({
  name: _name,
  label: _label,
  internalValue,
  handleChange,
  handleBlur,
  handleKeyPress,
  placeholder,
  disabled,
  multiline,
  rows,
  limit,
  readOnly,
  getHtmlPattern,
  slotProps,
  commonProps
}: any): React.JSX.Element => (
  <TextField
    value={(internalValue as string | number) || ""}
    disabled={disabled}
    onChange={(event) => handleChange(event.target.value)}
    onBlur={handleBlur}
    onKeyDown={handleKeyPress}
    placeholder={placeholder}
    multiline={multiline}
    rows={rows}
    slotProps={{
      htmlInput: {
        ...insertIf(!!limit, { maxLength: limit }),
        readOnly,
        pattern: getHtmlPattern()
      },
      ...(slotProps || {})
    }}
    {...commonProps}
  />
);

// Email Input Component
const EmailInputComponent = ({
  name,
  label,
  internalValue,
  handleChange,
  handleBlur,
  placeholder,
  disabled,
  multiline,
  rows,
  limit,
  slotProps,
  commonProps
}: any): React.JSX.Element => (
  <TextField
    name={name || label}
    type="email"
    value={internalValue as string | number}
    disabled={disabled}
    onChange={(event) => handleChange(event.target.value)}
    onBlur={handleBlur}
    placeholder={placeholder}
    multiline={multiline}
    rows={rows}
    slotProps={{
      htmlInput: {
        ...insertIf(!!limit, { maxLength: limit })
      },
      ...(slotProps || {})
    }}
    {...commonProps}
  />
);

// Textarea Input Component
const TextareaInputComponent = ({
  name,
  label,
  internalValue,
  handleChange,
  handleBlur,
  handleKeyPress,
  placeholder,
  disabled,
  rows,
  limit,
  error
}: any): React.JSX.Element => (
  <Stack className={`textarea-input ${error ? "error" : ""}`}>
    <textarea
      name={name || label}
      rows={rows}
      maxLength={limit}
      value={internalValue as string | number}
      disabled={disabled}
      onChange={(event) => handleChange(event.target.value)}
      onBlur={handleBlur}
      onKeyDown={handleKeyPress}
      placeholder={placeholder}
    />
  </Stack>
);

// File Input Component
const FileInputComponent = ({
  name,
  label,
  internalValue,
  handleChange,
  handleDrag,
  handleDrop,
  handleFileInputChange,
  fileObjectUrl,
  dragActive,
  accept,
  multiple,
  disabled,
  t
}: any): React.JSX.Element => (
  <Stack
    gap={1}
    className={`border-2 border-dashed rounded-lg p-6 text-center z-10 ${
      dragActive ? "border-[#4E99AD] bg-[#4E99AD]/10" : "border-gray-300"
    }`}
    sx={{
      "&:hover": {
        borderColor: "primary.main"
      },
      cursor: "pointer",
      border: "2px dashed #e0e0e0",
      borderRadius: "8px",
      padding: "16px",
      textAlign: "center"
    }}
    onDragEnter={handleDrag}
    onDragLeave={handleDrag}
    onDragOver={handleDrag}
    onDrop={handleDrop}
  >
    {(internalValue as any)?.url || (internalValue instanceof File && fileObjectUrl) ? (
      <Stack gap={2} alignItems="center">
        <Stack gap={2} alignItems="center" className="relative">
          <Image
            src={internalValue instanceof File ? fileObjectUrl : (internalValue as any).url}
            alt="File"
            width={140}
            height={140}
            className="object-contain"
          />
          <Stack className="absolute top-0 right-0 z-[100] translate-x-1/2 -translate-y-1/2">
            <Button
              variant="contained"
              color="secondary"
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                handleChange(null);
              }}
              sx={{
                padding: 0,
                minWidth: 0
              }}
            >
              <MdClose />
            </Button>
          </Stack>
        </Stack>
        <Typography variant="body2" className="text-green-600">
          {t ? t("formInput.file.label") : "File:"}{" "}
          {typeof internalValue === "object" && internalValue !== null && "filename" in internalValue
            ? (internalValue as { filename: string }).filename
            : internalValue instanceof File
              ? internalValue.name
              : ""}
        </Typography>
      </Stack>
    ) : (
      <Stack>
        <div className="mx-auto h-12 w-12 text-gray-400 mb-4 flex items-center justify-center">
          <MdOutlineCloudUpload size={48} />
        </div>
        <p className="text-sm text-gray-600 mb-2">{t ? t("formInput.file.dragDrop") : "Drag and drop a file here or click"}</p>
      </Stack>
    )}
    <Stack direction="row" gap={1} justifyContent="center" alignItems="center">
      <Button variant="text" color="primary" component="label" size="small" htmlFor={`file-upload-${label}`}>
        {t ? t("formInput.file.browse") : "Browse files"}
      </Button>
    </Stack>
    <input
      type="file"
      className="hidden"
      id={`file-upload-${label}`}
      name={name || label}
      onChange={handleFileInputChange}
      accept={accept}
      multiple={multiple}
      disabled={disabled}
    />
  </Stack>
);

// Select Input Component
const SelectInputComponent = ({
  name,
  label,
  internalValue,
  handleChange,
  handleBlur,
  multiple,
  placeholder,
  disabled,
  options,
  loading,
  slotProps,
  commonProps
}: any): React.JSX.Element => (
  <Stack className={`relative ${hasValue(internalValue) ? "" : "select-placeholder"}`}>
    <Select
      name={name || label}
      multiple={multiple}
      value={multiple ? (Array.isArray(internalValue) ? internalValue : []) : (internalValue as string)}
      onChange={(event) => handleChange(event.target.value)}
      onBlur={handleBlur}
      displayEmpty={!multiple}
      disabled={disabled}
      slotProps={slotProps}
      {...commonProps}
    >
      {[...((insertIf(!multiple, [{ value: "", label: placeholder, disabled: true }]) as any[]) || []), ...options].map(
        (option) => (
          <MenuItem key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </MenuItem>
        )
      )}
    </Select>
    {loading && (
      <Stack className="absolute top-0 left-0 w-full h-full">
        <Stack className="absolute top-1/2 right-10 -translate-y-1/2">
          <CircularProgress size={20} />
        </Stack>
      </Stack>
    )}
  </Stack>
);

// Autocomplete Input Component
const AutocompleteInputComponent = ({
  name: _name,
  label: _label,
  internalValue,
  handleChange,
  handleBlur,
  multiple,
  options,
  loading,
  freeSolo,
  placeholder,
  disabled,
  fullWidth,
  shouldShowErrors,
  validationErrors,
  slotProps
}: any): React.JSX.Element => (
  <Autocomplete
    multiple={multiple}
    loading={loading}
    options={options}
    disableCloseOnSelect={multiple}
    value={
      multiple
        ? options.filter((option: any) => (internalValue as any[]).includes(option.value))
        : options.find((option: any) => option.value === internalValue) || null
    }
    onChange={(_, newValue) =>
      handleChange(multiple ? (newValue as any).map((item: any) => item.value) : (newValue as any).value)
    }
    onBlur={handleBlur}
    disabled={disabled}
    freeSolo={freeSolo}
    renderOption={(props: any, option: any, { selected }: any) => {
      const { key, ...optionProps } = props;
      return (
        <li key={key} {...optionProps}>
          {multiple && <Checkbox checked={selected} />}
          {option.label}
        </li>
      );
    }}
    renderInput={(params) => (
      <TextField
        {...params}
        placeholder={placeholder}
        error={shouldShowErrors && Object.keys(validationErrors).length > 0}
        fullWidth={fullWidth}
      />
    )}
    slotProps={slotProps}
    fullWidth={fullWidth}
  />
);

// Date Input Component
const DateInputComponent = ({
  name,
  label,
  localDateValue,
  setLocalDateValue,
  localDateValueRef,
  handleChange,
  handleBlur,
  disabled,
  dateFormat,
  placeholder,
  shouldShowErrors,
  validationErrors,
  fullWidth,
  slotProps,
  disablePast,
  disableFuture,
  minDate,
  maxDate
}: any): React.JSX.Element => {
  // Convert minDate and maxDate to Dayjs objects
  const minDateValue = minDate ? dayjs(minDate) : undefined;
  const maxDateValue = maxDate ? dayjs(maxDate) : undefined;

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <DatePicker
        value={localDateValue}
        name={name || label}
        onChange={(newValue) => {
          localDateValueRef.current = newValue;
          setLocalDateValue(newValue);
        }}
        disabled={disabled}
        format={dateFormat}
        disablePast={disablePast}
        disableFuture={disableFuture}
        minDate={minDateValue}
        maxDate={maxDateValue}
        onClose={() => {
          handleChange(localDateValueRef.current);
          handleBlur();
        }}
        slotProps={{
          textField: {
            placeholder,
            error: shouldShowErrors && Object.keys(validationErrors).length > 0,
            fullWidth,
            onBlur: (event: React.FocusEvent<HTMLInputElement>) => {
              if (
                event.relatedTarget &&
                (event.currentTarget === event.relatedTarget || event.currentTarget.contains(event.relatedTarget as Node))
              ) {
                return;
              } else {
                handleChange(localDateValueRef.current);
                handleBlur();
              }
            }
          },
          ...(slotProps || {})
        }}
      />
    </LocalizationProvider>
  );
};

// Time Input Component
const TimeInputComponent = ({
  name,
  label,
  localTimeValue,
  setLocalTimeValue,
  localTimeValueRef,
  handleChange,
  handleBlur,
  disabled,
  timeFormat,
  placeholder,
  shouldShowErrors,
  validationErrors,
  fullWidth,
  slotProps
}: any): React.JSX.Element => (
  <TimePicker
    value={localTimeValue}
    name={name || label}
    onChange={(newValue) => {
      localTimeValueRef.current = newValue;
      setLocalTimeValue(newValue);
    }}
    disabled={disabled}
    format={timeFormat}
    onClose={() => {
      handleChange(localTimeValueRef.current);
      handleBlur();
    }}
    className="custom-time-picker"
    slotProps={{
      textField: {
        placeholder,
        error: shouldShowErrors && Object.keys(validationErrors).length > 0,
        fullWidth,
        onBlur: (event: React.FocusEvent<HTMLInputElement>) => {
          if (
            event.relatedTarget &&
            (event.currentTarget === event.relatedTarget || event.currentTarget.contains(event.relatedTarget as Node))
          ) {
            return;
          } else {
            handleChange(localTimeValueRef.current);
            handleBlur();
          }
        }
      },
      ...(slotProps || {})
    }}
    viewRenderers={{
      hours: renderTimeViewClock,
      minutes: renderTimeViewClock,
      seconds: renderTimeViewClock
    }}
  />
);

// Button Group Input Component
const ButtonGroupInputComponent = ({
  internalValue,
  handleChange,
  buttonGroupOptions,
  disabled,
  fullWidth
}: any): React.JSX.Element => (
  <ButtonGroup variant="outlined" fullWidth={fullWidth}>
    {buttonGroupOptions.map((option: any) => (
      <MuiButton
        key={option.value}
        onClick={() => handleChange(option.value)}
        variant={internalValue === option.value ? "contained" : "outlined"}
        color={option.color || "primary"}
        disabled={disabled}
      >
        {option.label}
      </MuiButton>
    ))}
  </ButtonGroup>
);

// ============================================================================
// MAIN FORM INPUT COMPONENT
// ============================================================================
const escapeForCharClass = (str: string): string => {
  // Characters that need escaping in character classes
  const needsEscaping = /[\\\]^-]/g;

  // Remove dash and remember it
  const hasDash = str.includes("-");
  const withoutDash = str.replace(/-/g, "");

  // Escape special characters (but not spaces, which don't need escaping in char classes)
  let escaped = withoutDash.replace(needsEscaping, "\\$&");

  // Add dash at the end if it was present (dash at end of char class is literal)
  if (hasDash) {
    escaped += "-";
  }

  return escaped;
};

const FormInput = forwardRef<FormInputHandle, FormInputProps>(
  (
    {
      label,
      name,
      type = "text",
      value: initialValue,
      onChange: parentOnChange,
      placeholder,
      disabled = false,
      required = false,
      multiline = false,
      rows = 1,
      max,
      min,
      sx,
      fillDecimal,
      limit,
      decimal,
      onlyAlphabets = false,
      onlyAlphaNumeric = false,
      allowedSpecialChars = "_.() :/\-",
      includeNumbers = true,
      includeAlphabets = true,
      preventInvalidInput = true,
      allowNegative,
      fullWidth = true,
      validationRules = [],
      onValidationError,
      showError = true,
      validateOnBlur = true,
      validateOnChange = true,
      debounceMs = 300,
      internalDebounceMs = 300,
      accept = "image/*",
      multiple = false,
      maxFileSize,
      options = [],
      freeSolo = false,
      buttonGroupOptions = [],
      dateFormat = "DD/MM/YYYY",
      timeFormat = "hh:mm A",
      disablePast = false,
      disableFuture = false,
      minDate,
      maxDate,
      loading = false,
      readOnly = false,
      slotProps,
      strictSpace = true,
      radioValidValue,
      forceQuickChange = false,
      errorLabelPreference = "label",
      showLabel = true,
      defaultValue = ""
    },
    ref
  ) => {
    initialValue = initialValue || defaultValue;
    allowedSpecialChars = escapeForCharClass(allowedSpecialChars);
    // Default error messages
    if (required) validationRules.push(ValidationRules.nonempty());
    if (min) validationRules.push(ValidationRules.min(min));
    if (max) validationRules.push(ValidationRules.max(max));

    // Translation hook
    const { t } = useTranslation();

    // Internal state for value management
    const [internalValue, setInternalValue] = useState(defaultValue || initialValue);
    const [isTouched, setIsTouched] = useState(false);

    // Custom hooks
    const { validationErrors, setValidationErrors, validateInput, clearValidationErrors } = useValidation(
      validationRules,
      label,
      name,
      min,
      max,
      errorLabelPreference,
      t
    );

    const { getValidationRegex, getCharacterRegex } = useCharacterValidation(
      onlyAlphabets,
      onlyAlphaNumeric,
      allowedSpecialChars,
      includeNumbers,
      includeAlphabets
    );

    const { debouncedCallback: debouncedValidate } = useDebounce(debounceMs);
    const parentDebounce = useDebounce(internalDebounceMs);
    const { debouncedCallback: debouncedParentOnChange, clearDebounce: clearParentDebounce } = parentDebounce;

    // Update internal value when initialValue changes and clear validation errors
    useEffect(() => {
      setInternalValue(initialValue || defaultValue);
      if (
        (hasValue(initialValue) || hasValue(defaultValue)) &&
        Object.keys(validateInput(initialValue || defaultValue)).length === 0
      ) {
        clearValidationErrors();
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initialValue, defaultValue, clearValidationErrors]);

    // expose functions to parent
    useImperativeHandle(ref, () => ({
      name: name || label || "",
      reset: (): void => {
        setInternalValue("");
        clearValidationErrors();
        if (parentOnChange) {
          parentOnChange("");
        }
      },
      getValue: (): any => internalValue,
      submit: (): any => {
        handleBlur();
        return { error: validateInput(internalValue), value: internalValue };
      }
    }));

    // File upload state
    const [dragActive, setDragActive] = useState(false);
    const [_selectedFile, setSelectedFile] = useState<File | null>(null);

    // DatePicker local state for onBlur behavior
    const [localDateValue, setLocalDateValue] = useState<Dayjs | null>(null);
    const localDateValueRef = useRef<Dayjs | null>(null);
    localDateValueRef.current = localDateValue;

    // TimePicker local state for onBlur behavior
    const [localTimeValue, setLocalTimeValue] = useState<Dayjs | null>(null);
    const localTimeValueRef = useRef<Dayjs | null>(null);
    localTimeValueRef.current = localTimeValue;

    // Memoized object URL for file preview to prevent flickering
    const fileSignature =
      internalValue instanceof File
        ? `${internalValue.name}-${internalValue.size}-${internalValue.lastModified}`
        : internalValue;
    const fileObjectUrl = useMemo(() => {
      if (internalValue instanceof File) {
        return URL.createObjectURL(internalValue);
      }
      return null;
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [internalValue, fileSignature]);

    // Handle key press for input prevention
    const handleKeyPress = useCallback(
      (event: React.KeyboardEvent) => {
        // Prevent multiple spaces when strictSpace is enabled
        if (strictSpace && event.key === " ") {
          const target = event.target as HTMLInputElement;
          const currentValue = target.value;
          const cursorPosition = target.selectionStart || 0;

          // Check if the previous character is already a space
          if (cursorPosition > 0 && currentValue[cursorPosition - 1] === " ") {
            event.preventDefault();
            return;
          }
        }

        if (!preventInvalidInput) return;

        const char = event.key;
        const charRegex = getCharacterRegex();

        // Allow control keys (backspace, delete, arrow keys, etc.)
        if (event.ctrlKey || event.metaKey || char.length > 1) {
          return;
        }

        if (charRegex && !charRegex.test(char)) {
          event.preventDefault();
        }
      },
      [preventInvalidInput, getCharacterRegex, strictSpace]
    );

    // Handle input filtering
    const handleInputFilter = useCallback(
      (newValue: string): string => {
        const validationRegex = getValidationRegex();

        if (!validationRegex || validationRegex.test(newValue)) {
          return newValue;
        }

        // Filter out invalid characters
        let filteredValue = newValue;
        if (onlyAlphabets && !allowedSpecialChars) {
          filteredValue = newValue.replace(/[^a-zA-Z]/g, "");
        } else if (onlyAlphaNumeric && !allowedSpecialChars) {
          filteredValue = newValue.replace(/[^a-zA-Z0-9]/g, "");
        } else if (allowedSpecialChars) {
          let characterSet = includeAlphabets ? "a-zA-Z" : "";
          if (onlyAlphaNumeric || (includeNumbers && !onlyAlphabets)) {
            characterSet += "0-9";
          }
          const escapedChars = allowedSpecialChars;
          characterSet += escapedChars;
          const regex = new RegExp(`[^${characterSet}]`, "g");
          filteredValue = newValue.replace(regex, "");
        }

        return filteredValue;
      },
      [getValidationRegex, onlyAlphabets, onlyAlphaNumeric, allowedSpecialChars, includeNumbers, includeAlphabets]
    );

    // Debounced validation
    const debouncedValidateCallback = useCallback(
      (inputValue: any) => {
        const errors = validateInput(inputValue);
        setValidationErrors(errors);
        if (onValidationError) {
          onValidationError(Object.values(errors) as ValidationErrorType[]);
        }
      },
      [validateInput, onValidationError, setValidationErrors]
    );

    // Debounced parent onChange
    const debouncedParentOnChangeCallback = useCallback(
      (inputValue: any) => {
        if (parentOnChange) {
          parentOnChange(inputValue);
        }
      },
      [parentOnChange]
    );

    // Handle input change
    const handleChange = useCallback(
      (
        event: string | number | boolean | File | null | undefined | Record<string, any> | any[] | Dayjs | null,
        forceChange?: boolean
      ): void => {
        let processedValue = event;

        // Apply character filtering for text inputs
        if (type === "text" && typeof event === "string") {
          processedValue = handleInputFilter(event);
        }

        // Update internal value immediately
        setInternalValue(processedValue || "");

        // Call parent onChange - either immediately or debounced based on forceChange or forceQuickChange
        if (forceChange || forceQuickChange) {
          // Clear any pending debounced calls to prevent double execution
          clearParentDebounce();
          // Call parent onChange immediately when forceChange is true
          if (parentOnChange) {
            parentOnChange(processedValue);
          }
        } else {
          // Call debounced parent onChange
          debouncedParentOnChange(() => debouncedParentOnChangeCallback(processedValue));
        }

        if (validateOnChange && validationRules.length > 0) {
          if (debounceMs > 0) {
            debouncedValidate(() => debouncedValidateCallback(processedValue));
          } else {
            debouncedValidateCallback(processedValue);
          }
        }
      },
      [
        type,
        debouncedParentOnChange,
        validateOnChange,
        validationRules.length,
        handleInputFilter,
        debouncedParentOnChangeCallback,
        debounceMs,
        debouncedValidate,
        debouncedValidateCallback,
        forceQuickChange,
        parentOnChange,
        clearParentDebounce
      ]
    );

    // Handle blur
    const handleBlur = useCallback((): void => {
      setIsTouched(true);
      if (validateOnBlur && validationRules.length > 0) {
        debouncedValidateCallback(internalValue);
      }
    }, [validateOnBlur, validationRules, debouncedValidateCallback, internalValue]);

    // File upload handlers
    const handleDrag = useCallback((e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.type === "dragenter" || e.type === "dragover") {
        setDragActive(true);
      } else if (e.type === "dragleave") {
        setDragActive(false);
      }
    }, []);

    const handleFileUpload = useCallback(
      (file: File) => {
        if (maxFileSize && file.size > maxFileSize) {
          const sizeInMB = maxFileSize / (1024 * 1024);
          setValidationErrors({ custom: t("formInput.file.sizeError", { size: sizeInMB }) });
          return;
        }

        setSelectedFile(file);
        setInternalValue(file);
        clearValidationErrors();
        
        // Call parent onChange with the file
        if (parentOnChange) {
          parentOnChange(file);
        }
      },
      [maxFileSize, clearValidationErrors, setValidationErrors, parentOnChange, t]
    );

    const handleFileInputChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
          handleFileUpload(file);
        }
        // Clear the input value to allow selecting the same file again
        e.target.value = "";
      },
      [handleFileUpload]
    );

    const handleDrop = useCallback(
      (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);

        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
          handleFileUpload(e.dataTransfer.files[0]);
        }
      },
      [handleFileUpload]
    );

    useEffect(() => {
      // Update localDateValue when internalValue changes
      if (type === "date") {
        if (
          internalValue &&
          (dayjs.isDayjs(internalValue) || typeof internalValue === "string" || internalValue instanceof Date)
        ) {
          const dayjsValue = dayjs(internalValue);
          setLocalDateValue(dayjsValue.isValid() ? dayjsValue : null);
        } else {
          setLocalDateValue(null);
        }
      }
      // Update localTimeValue when internalValue changes
      if (type === "time") {
        if (
          internalValue &&
          (dayjs.isDayjs(internalValue) || typeof internalValue === "string" || internalValue instanceof Date)
        ) {
          const dayjsValue = dayjs(internalValue);
          setLocalTimeValue(dayjsValue.isValid() ? dayjsValue : null);
        } else {
          setLocalTimeValue(null);
        }
      }
    }, [internalValue, type]);

    // Cleanup is handled by the useDebounce hook

    // Show errors only after field is touched or if there are validation rules
    const shouldShowErrors =
      showError && (isTouched || (validationRules.length > 0 && Object.keys(validationErrors).length > 0));

    // Get pattern for HTML validation
    const getHtmlPattern = useCallback((): string | undefined => {
      const validationRegex = getValidationRegex();
      if (!validationRegex) return undefined;

      // Convert regex to pattern string (remove ^ and $ and flags)
      return validationRegex.source.replace(/^\^|\$$/g, "");
    }, [getValidationRegex]);

    // Get error message for display
    const getErrorMessage = useMemo((): string => {
      if (Object.keys(validationErrors).length === 0) return "";

      const firstErrorKey = Object.keys(validationErrors)[0] as ValidationErrorType;
      const errorMessage = validationErrors[firstErrorKey];

      return errorMessage || t("formInput.validation.invalid", { field: name || label });
    }, [validationErrors, label, name, t]);

    const renderInput = (): ReactNode => {
      const commonProps = {
        fullWidth,
        error: shouldShowErrors && Object.keys(validationErrors).length > 0
      };

      const componentProps = {
        name,
        label,
        internalValue,
        handleChange,
        handleBlur,
        handleKeyPress,
        placeholder,
        disabled,
        slotProps,
        commonProps,
        getHtmlPattern,
        multiline,
        rows,
        limit,
        readOnly
      };

      switch (type) {
        case "checkbox":
          return (
            <Stack width="fit-content">
              <Checkbox
                sx={{ padding: "9px", aspectRatio: "1/1" }}
                name={name || label}
                checked={internalValue as boolean}
                onChange={(event) => handleChange(event.target.checked)}
                disabled={disabled}
                slotProps={slotProps}
              />
            </Stack>
          );

        case "radio":
          return (
            <Stack width="fit-content">
              <Radio
                sx={{ padding: "9px", aspectRatio: "1/1" }}
                name={name || label}
                checked={internalValue === radioValidValue}
                onChange={() => handleChange(radioValidValue, true)}
                disabled={disabled}
                slotProps={slotProps}
              />
            </Stack>
          );

        case "switch":
          return (
            <Stack width="fit-content">
              <Switch
                name={name || label}
                checked={internalValue as boolean}
                onChange={(event) => handleChange(event.target.checked)}
                disabled={disabled}
                slotProps={slotProps}
              />
            </Stack>
          );

        case "number":
          return (
            <NumberInput
              name={name || label}
              value={internalValue as string | number}
              disabled={disabled}
              onChange={handleChange}
              placeholder={placeholder}
              decimal={decimal}
              allowNegative={allowNegative}
              limit={limit}
              max={max}
              min={min}
              fillDecimal={fillDecimal}
              fullWidth={fullWidth}
              slotProps={slotProps}
              error={shouldShowErrors && Object.keys(validationErrors).length > 0}
            />
          );

        case "email":
          return <EmailInputComponent {...componentProps} />;

        case "textarea":
          return (
            <TextareaInputComponent
              {...componentProps}
              error={shouldShowErrors && Object.keys(validationErrors).length > 0}
            />
          );

        case "file":
          return (
            <FileInputComponent
              name={name}
              label={label}
              internalValue={internalValue}
              handleChange={handleChange}
              handleDrag={handleDrag}
              handleDrop={handleDrop}
              handleFileInputChange={handleFileInputChange}
              fileObjectUrl={fileObjectUrl}
              dragActive={dragActive}
              accept={accept}
              multiple={multiple}
              disabled={disabled}
              t={t}
            />
          );

        case "select":
          return (
            <SelectInputComponent
              name={name}
              label={label}
              internalValue={internalValue}
              handleChange={handleChange}
              handleBlur={handleBlur}
              multiple={multiple}
              placeholder={placeholder}
              disabled={disabled}
              options={options}
              loading={loading}
              slotProps={slotProps}
              commonProps={commonProps}
            />
          );

        case "autocomplete":
          return (
            <AutocompleteInputComponent
              name={name}
              label={label}
              internalValue={internalValue}
              handleChange={handleChange}
              handleBlur={handleBlur}
              multiple={multiple}
              options={options}
              loading={loading}
              freeSolo={freeSolo}
              placeholder={placeholder}
              disabled={disabled}
              fullWidth={fullWidth}
              shouldShowErrors={shouldShowErrors}
              validationErrors={validationErrors}
              slotProps={slotProps}
            />
          );

        case "date":
          return (
            <DateInputComponent
              name={name}
              label={label}
              localDateValue={localDateValue}
              setLocalDateValue={setLocalDateValue}
              localDateValueRef={localDateValueRef}
              handleChange={handleChange}
              handleBlur={handleBlur}
              disabled={disabled}
              dateFormat={dateFormat}
              placeholder={placeholder}
              shouldShowErrors={shouldShowErrors}
              validationErrors={validationErrors}
              fullWidth={fullWidth}
              slotProps={slotProps}
              disablePast={disablePast}
              disableFuture={disableFuture}
              minDate={minDate}
              maxDate={maxDate}
            />
          );

        case "buttonGroup":
          return (
            <ButtonGroupInputComponent
              internalValue={internalValue}
              handleChange={handleChange}
              buttonGroupOptions={buttonGroupOptions}
              disabled={disabled}
              fullWidth={fullWidth}
            />
          );

        case "time":
          return (
            <TimeInputComponent
              name={name}
              label={label}
              localTimeValue={localTimeValue}
              setLocalTimeValue={setLocalTimeValue}
              localTimeValueRef={localTimeValueRef}
              handleChange={handleChange}
              handleBlur={handleBlur}
              disabled={disabled}
              timeFormat={timeFormat}
              placeholder={placeholder}
              shouldShowErrors={shouldShowErrors}
              validationErrors={validationErrors}
              fullWidth={fullWidth}
              slotProps={slotProps}
            />
          );

        default:
          return <TextInputComponent {...componentProps} />;
      }
    };

    return (
      <Stack flex={1} gap={0.6} sx={sx}>
        {showLabel && label && (
          <Typography variant="body2" color="text.primary">
            {label ? label : ""}{" "}
            {label
              ? (required || validationRules.some((rule: ValidationRule) => rule.type === "nonempty")) && (
                  <Typography variant="caption" fontSize="16px !important" lineHeight={1} color="error">
                    *
                  </Typography>
                )
              : null}
          </Typography>
        )}
        {renderInput()}
        {shouldShowErrors && (label || name) && Object.keys(validationErrors).length > 0 && (
          <Tooltip title={getErrorMessage}>
            <Typography
              variant="caption"
              color="error"
              sx={{
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                maxWidth: "100%"
              }}
            >
              {getErrorMessage}
            </Typography>
          </Tooltip>
        )}
      </Stack>
    );
  }
);

interface NumberInputProps extends Omit<TextFieldProps, "onChange" | "onBlur"> {
  value?: string | number | null;
  onChange?: (value: number | null) => void;
  decimal?: number;
  fillDecimal?: boolean;
  min?: number;
  max?: number;
  allowNegative?: boolean;
  onBlur?: (value: number | null) => void;
  limit?: number;
}

export const NumberInput = forwardRef<HTMLDivElement, NumberInputProps>(
  (
    {
      value,
      onChange: handleInputChange,
      decimal = 0,
      fillDecimal = false,
      min,
      max,
      allowNegative = false,
      onBlur,
      limit,
      ...textFieldProps
    },
    ref
  ) => {
    // Track internal display value separately from the numeric value
    const [displayValue, setDisplayValue] = useState(() =>
      value === null || value === undefined ? "" : String(value)
    );

    // eslint-disable-next-line react-hooks/exhaustive-deps
    const onChange = (value: number | string | null): void => {
      handleInputChange?.call?.(null, value as number | null);
    };

    const validateAndFormatInput = useCallback(
      (inputValue: string): string => {
        // Remove any non-numeric characters except decimal point and minus
        const allowedChars = allowNegative ? /[^0-9.-]/g : /[^0-9.]/g;
        let cleanValue = inputValue.replace(allowedChars, "");

        // Handle negative sign - ensure it's only at the beginning
        if (allowNegative && cleanValue.includes("-")) {
          const hasNegative = cleanValue.startsWith("-");
          cleanValue = cleanValue.replace(/-/g, "");
          if (hasNegative) {
            cleanValue = "-" + cleanValue;
          }
        }

        // Ensure only one decimal point
        const parts = cleanValue.split(".");
        if (parts.length > 2) {
          cleanValue = parts[0] + "." + parts.slice(1).join("");
        }

        // Limit decimal places based on decimal prop
        if (parts.length === 2 && decimal > 0 && parts[1].length > decimal) {
          cleanValue = parts[0] + "." + parts[1].substring(0, decimal);
        }

        // Remove decimal point if decimal places not allowed
        if (decimal === 0 && cleanValue.includes(".")) {
          cleanValue = cleanValue.replace(".", "");
        }

        // Apply limit to left side (before decimal) only
        if (limit !== undefined) {
          const isNegative = cleanValue.startsWith("-");
          const hasDecimal = cleanValue.includes(".");

          if (hasDecimal) {
            const [beforeDecimal, afterDecimal] = cleanValue.replace("-", "").split(".");

            // Limit only applies to digits before decimal point
            const limitedBefore = beforeDecimal.substring(0, limit);
            const limitedAfter = afterDecimal.substring(0, decimal);
            cleanValue = limitedBefore + "." + (limitedAfter || "");
            if (isNegative) {
              cleanValue = "-" + cleanValue;
            }
          } else {
            // No decimal point, limit the integer digits
            const digitsOnly = cleanValue.replace(/[^0-9]/g, "");
            if (digitsOnly.length > limit) {
              cleanValue = digitsOnly.substring(0, limit);
              if (isNegative && cleanValue) {
                cleanValue = "-" + cleanValue;
              }
            }
          }
        }

        return cleanValue;
      },
      [decimal, allowNegative, limit]
    );

    const handleKeyDown = useCallback(
      (event: React.KeyboardEvent<HTMLInputElement>) => {
        const char = event.key;

        // Allow navigation and control keys
        if (
          [
            "Backspace",
            "Delete",
            "Tab",
            "Escape",
            "Enter",
            "ArrowLeft",
            "ArrowRight",
            "ArrowUp",
            "ArrowDown",
            "Home",
            "End"
          ].includes(char)
        ) {
          return;
        }

        // Allow Ctrl/Cmd shortcuts (copy, paste, select all, etc.)
        if (event.ctrlKey || event.metaKey) {
          return;
        }

        const currentValue = event.currentTarget?.value || "";
        const selectionStart = event.currentTarget.selectionStart || 0;
        const selectionEnd = event.currentTarget.selectionEnd || 0;

        // Check if character is allowed
        const allowedChars = allowNegative ? /[0-9.-]/ : /[0-9.]/;
        if (!allowedChars.test(char)) {
          event.preventDefault();
          return;
        }

        // Prevent multiple decimal points (unless replacing selected text that contains one)
        if (char === "." && currentValue.includes(".")) {
          const selectedText = currentValue.substring(selectionStart, selectionEnd);
          if (!selectedText.includes(".")) {
            event.preventDefault();
            return;
          }
        }

        // Prevent decimal points if not allowed
        if (char === "." && decimal === 0) {
          event.preventDefault();
          return;
        }

        // Handle negative sign rules
        if (char === "-") {
          if (!allowNegative || selectionStart !== 0 || currentValue.includes("-")) {
            event.preventDefault();
            return;
          }
        }

        // Check limit for digits before decimal point only
        if (limit !== undefined && /[0-9]/.test(char)) {
          const selectionEnd = event.currentTarget.selectionEnd || 0;
          const hasDecimal = currentValue.includes(".");

          if (hasDecimal) {
            // Only check digits before decimal point
            const decimalIndex = currentValue.indexOf(".");
            if (selectionStart <= decimalIndex) {
              // Typing before or at decimal point
              const beforeDecimal = currentValue.substring(0, decimalIndex);
              const selectedTextBefore = currentValue.substring(selectionStart, Math.min(selectionEnd, decimalIndex));
              const beforeDecimalDigits = beforeDecimal.replace(/[^0-9]/g, "");
              const selectedDigitsBefore = selectedTextBefore.replace(/[^0-9]/g, "");
              const newBeforeDigitCount = beforeDecimalDigits.length - selectedDigitsBefore.length + 1;

              if (newBeforeDigitCount > limit) {
                event.preventDefault();
                return;
              }
            }
          } else {
            // No decimal, check total digits
            const selectedText = currentValue.substring(selectionStart, selectionEnd);
            const digitsOnly = currentValue.replace(/[^0-9]/g, "");
            const selectedDigits = selectedText.replace(/[^0-9]/g, "");
            const newDigitCount = digitsOnly.length - selectedDigits.length + 1;

            if (newDigitCount > limit) {
              event.preventDefault();
              return;
            }
          }
        }
      },
      [allowNegative, decimal, limit]
    );

    const handleChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        const rawValue = e.target.value;

        // For very basic cases, allow direct input without heavy validation
        if (rawValue === "" || rawValue === "-" || rawValue === "." || rawValue === "-.") {
          setDisplayValue(rawValue);
          if (onChange) onChange(null);
          return;
        }

        const validatedValue = validateAndFormatInput(rawValue);
        setDisplayValue(validatedValue);

        // Don't call onChange for intermediate states that end with decimal point
        if (validatedValue.endsWith(".") && decimal > 0) {
          return;
        }

        // Convert to number for valid complete numbers
        const numValue = parseFloat(validatedValue);
        if (!isNaN(numValue)) {
          if (onChange) onChange(numValue);
        } else {
          if (onChange) onChange(null);
        }
      },
      [onChange, validateAndFormatInput, decimal]
    );

    const handlePaste = useCallback(
      (event: React.ClipboardEvent) => {
        const pastedText = event.clipboardData.getData("text");
        const validatedValue = validateAndFormatInput(pastedText);

        // Always prevent default paste and use our validated value
        event.preventDefault();
        setDisplayValue(validatedValue);

        if (validatedValue === "" || validatedValue === "-") {
          if (onChange) onChange(null);
          return;
        }

        // Allow intermediate decimal states like "12."
        if (validatedValue.endsWith(".") && decimal > 0) {
          return;
        }

        const numValue = parseFloat(validatedValue);
        if (!isNaN(numValue)) {
          if (onChange) onChange(numValue);
        } else {
          if (onChange) onChange(null);
        }
      },
      [onChange, validateAndFormatInput, decimal]
    );

    const handleBlur = useCallback(
      (e: React.FocusEvent<HTMLInputElement>) => {
        const inputValue = e.target.value.toString();
        let currentValue: number | string = formatNumber(inputValue || "", {
          decimals: decimal,
          forceFill: fillDecimal,
          mode: decimal > 0 ? "loose" : "strict",
          returnType: decimal > 0 ? "float" : "int"
        }) as number;

        if (currentValue && currentValue.toString() !== "-" && currentValue.toString() !== ".") {
          if (!isNaN(currentValue)) {
            if (min !== undefined && parseFloat(currentValue.toString()) < parseFloat(min.toString())) {
              currentValue = min;
            }
            if (max !== undefined && parseFloat(currentValue.toString()) > parseFloat(max.toString())) {
              currentValue = max;
            }
          } else {
            currentValue = "";
          }
        } else {
          currentValue = "";
        }
        currentValue = formatNumber(currentValue, {
          decimals: decimal,
          forceFill: fillDecimal,
          mode: decimal > 0 ? "loose" : "strict",
          returnType: decimal > 0 ? "float" : "int"
        }) as number;
        setDisplayValue(currentValue.toString());
        if (handleInputChange) handleInputChange?.call?.(null, currentValue as number | null);
        if (onBlur) onBlur(currentValue);
      },
      [handleInputChange, onBlur, min, max, fillDecimal, decimal]
    );

    React.useEffect(() => {
      const newDisplayValue = value === null || value === undefined ? "" : String(value);
      if (newDisplayValue !== displayValue) {
        setDisplayValue(newDisplayValue);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value]);

    return (
      <TextField
        {...textFieldProps}
        ref={ref}
        type="number"
        value={displayValue}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        onBlur={handleBlur}
      />
    );
  }
);

NumberInput.displayName = "NumberInput";

FormInput.displayName = "FormInput";
export default FormInput;
