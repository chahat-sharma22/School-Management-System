export const CalendarMonths = {
  jan: "january",
  feb: "february",
  mar: "march",
  apr: "april",
  may: "may",
  jun: "june",
  jul: "july",
  aug: "august",
  sep: "september",
  oct: "october",
  nov: "november",
  dec: "december"
} as const;

export const financialYear = [...Object.values(CalendarMonths).slice(3), ...Object.values(CalendarMonths).slice(0, 3)];

export const ValidationRules = {
  nonempty: (): { type: "nonempty" } => ({ type: "nonempty" as const }),
  regex: (pattern: RegExp, message?: string): { type: "regex"; pattern: RegExp; message: string } => ({
    type: "regex" as const,
    pattern,
    message: message || "Invalid input format"
  }),
  minLength: (min: number): { type: "minlength"; min: number } => ({
    type: "minlength" as const,
    min
  }),
  maxLength: (max: number): { type: "maxlength"; max: number } => ({
    type: "maxlength" as const,
    max
  }),
  min: (value: number): { type: "min"; value: number } => ({
    type: "min" as const,
    value
  }),
  max: (value: number): { type: "max"; value: number } => ({
    type: "max" as const,
    value
  }),
  email: (): { type: "email" } => ({ type: "email" as const }),
  custom: (
    validator: (value: any) => boolean,
    message?: string
  ): { type: "custom"; validator: (value: any) => boolean; message: string } => ({
    type: "custom" as const,
    validator,
    message: message || "Invalid input"
  }),
  password: (options?: {
    minLength?: number;
    requireUppercase?: boolean;
    requireLowercase?: boolean;
    requireNumbers?: boolean;
    requireSpecialChars?: boolean;
    message?: string;
  }): { type: "password"; options: any } => ({
    type: "password" as const,
    options: {
      minLength: options?.minLength || 8,
      requireUppercase: options?.requireUppercase ?? true,
      requireLowercase: options?.requireLowercase ?? true,
      requireNumbers: options?.requireNumbers ?? true,
      requireSpecialChars: options?.requireSpecialChars ?? true,
      message: options?.message || "Password must meet security requirements"
    }
  })
};
