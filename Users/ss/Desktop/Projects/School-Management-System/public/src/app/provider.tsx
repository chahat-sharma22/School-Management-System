"use client";
import type { ReactNode } from "react";

import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import AppShell from "@/components/layout/AppShell";
import { AuthProvider } from "@/lib/context/AuthContext";
import { TranslationProvider } from "@/shared/hooks/useTranslation";
import { ThemeProvider } from "@/shared/lib/theme/mui";
import ToasterProvider from "@/shared/customComponents/ToasterProvider";

const queryClient = new QueryClient();

const Provider = ({ children }: { children: ReactNode }): ReactNode => (
  <TranslationProvider>
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <ToasterProvider />
            <AppShell>{children}</AppShell>
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </LocalizationProvider>
  </TranslationProvider>
);

export default Provider;
