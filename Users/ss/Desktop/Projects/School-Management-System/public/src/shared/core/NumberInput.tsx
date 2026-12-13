import React, { forwardRef, useCallback, useState } from "react";

import type { TextFieldProps } from "@mui/material";
import { TextField } from "@mui/material";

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

const NumberInput = forwardRef<HTMLDivElement, NumberInputProps>(
  (
    {
      value,
      onChange,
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
        let currentValue: number | null = null;
        const inputValue = e.target.value.toString();

        if (inputValue && inputValue !== "-" && inputValue !== ".") {
          currentValue = parseFloat(inputValue);

          if (!isNaN(currentValue)) {
            // Apply min/max constraints
            if (min !== undefined && currentValue < min) {
              currentValue = min;
            }
            if (max !== undefined && currentValue > max) {
              currentValue = max;
            }

            // Apply decimal formatting if fillDecimal is enabled
            if (fillDecimal && decimal > 0) {
              const formattedValue = currentValue.toFixed(decimal);
              currentValue = Number(formattedValue);
              setDisplayValue(formattedValue);
            } else {
              // Remove unnecessary leading zeros while preserving the number
              const cleanDisplayValue = currentValue.toString();
              setDisplayValue(cleanDisplayValue);
            }
          } else {
            currentValue = null;
            setDisplayValue("");
          }
        } else {
          currentValue = null;
          setDisplayValue("");
        }

        if (onChange) onChange(currentValue);
        if (onBlur) onBlur(currentValue);
      },
      [decimal, onBlur, min, max, onChange, fillDecimal]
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
export default NumberInput;