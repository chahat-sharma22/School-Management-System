import { useRef } from "react";

import type { FormInputHandle } from "@/shared/core/FormInput";

type FieldRefs = Record<string, FormInputHandle | null>;

export function useCustomForm(): {
  register: (name: string) => { ref: (el: FormInputHandle | null) => void; name: string };
  reset: () => void;
  getValues: () => Record<string, any>;
  submit: () => Record<string, any>;
} {
  const refs = useRef<FieldRefs>({});

  const register = (name: string): { ref: (el: FormInputHandle | null) => void; name: string } => ({
    ref: (el: FormInputHandle | null): void => {
      refs.current[name] = el;
    },
    name
  });

  const reset = (): void => {
    Object.values(refs.current).forEach((ref) => ref?.reset());
  };

  const getValues = (): Record<string, any> => {
    const values: Record<string, any> = {};
    for (const key in refs.current) {
      values[key] = refs.current[key]?.getValue();
    }
    return values;
  };

  const submit = (): { values: Record<string, any>; errors: Record<string, any>; isValid: boolean } => {
    const values: any = {};
    const errors: any = {};
    Object.values(refs.current).forEach((ref) => {
      if (!ref?.name) return;
      const { error, value } = ref?.submit() || {};
      values[ref.name] = value;
      if (Object.keys(error).length > 0) errors[ref.name] = error;
    });
    return { values, errors, isValid: Object.keys(errors).length === 0 };
  };

  return { register, reset, getValues, submit };
}
