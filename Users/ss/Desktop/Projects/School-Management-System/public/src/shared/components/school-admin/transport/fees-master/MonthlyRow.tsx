"use client";

// ===== Package Imports =====
import { memo, useCallback, useRef } from "react";
import type dayjs from "dayjs";

// ===== MUI Imports =====
import Divider from "@mui/material/Divider";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

// ===== Component Imports =====
import FormInput from "@/shared/core/FormInput";

import { useTranslation } from "react-i18next";
import { toTitleCase } from "@/shared/lib/utils/helper";

// ===== Type Imports =====
import type { TransportFeesMasterData } from "@/shared/services/transport";

// ===== Constants =====
import { FIXED_AMOUNT_LIMIT, PERCENTAGE_LIMIT } from "./index";
import ResponsiveGrid from "@/shared/core/ResponsiveGrid";
import { useCurrencyStore } from "@/lib/store/currencyStore";

// ===== Interface =====
interface MonthRowProps {
  data: TransportFeesMasterData;
  month: string;
  isSubmitLoading: boolean;
  onDueDateChange: (month: string, value: dayjs.Dayjs | null) => void;
  onFineTypeChange: (month: string, fineType: "none" | "percentage" | "fix_amount") => void;
  onFineValueChange: (month: string, key: string, value: number | string) => void;
}

// ===== Monthly Row Component =====
const MonthRow = memo(
  ({ data, month, onDueDateChange, onFineTypeChange, onFineValueChange, isSubmitLoading }: MonthRowProps) => {
    // ===== Translation Hook =====
    const { t } = useTranslation();
    const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
    // ===== Ref Hook =====
    const fineTypeRef = useRef<HTMLDivElement>(null);

    // ===== Custom Handlers =====
    const handleFineValueChange = useCallback(
      (key: string) =>
        (value: number | null): void => {
          const safeValue = value ?? "";
          onFineValueChange(month, key, safeValue);
        },
      [month, onFineValueChange]
    );

    // ===== Render =====
    return (
      <Stack ref={fineTypeRef} width="100%">
        <Divider />
        <ResponsiveGrid
          containerName="monthly-row-conatiner"
          padding={3}
          direction="row"
          conatinerQuery={{ 1060: { flexDirection: "column", gap: 3 } }}
          gap={3}
        >
          {/* ===== Month Name ===== */}
          <Stack className="w-[120px]">
            <Typography variant="h6" fontWeight={600}>
              {toTitleCase(t(data.month))}
            </Typography>
          </Stack>

          {/* ===== Date & Fine Container ===== */}
          <ResponsiveGrid
            containerName="monthly-row-date-container"
            conatinerQuery={{ 860: { flexDirection: "column" } }}
            direction="row"
            gap={3}
            flex={1}
          >
            {/* ===== Due Date ===== */}
            <Stack gap={2} className="w-[180px]">
              <Typography variant="body2">{t("transport.feesMaster.dueDate")}</Typography>
              <FormInput
                type="date"
                disabled={isSubmitLoading}
                value={data.due_date || null}
                onChange={(newValue) => onDueDateChange(month, newValue as any)}
              />
            </Stack>

            {/* ===== Fine Type ===== */}
            <Stack gap={2} flex={1}>
              <Typography variant="body2">{t("transport.feesMaster.fineType")}</Typography>
              <RadioGroup
                name={`fine-type-${month}`}
                value={data.fine_type}
                onChange={(e) => {
                  onFineTypeChange(month, e.target.value as "none" | "percentage" | "fix_amount");
                  onFineValueChange(month, "fine_percentage", "");
                  onFineValueChange(month, "fine_amount", "");
                }}
                aria-label="fine-type"
              >
                <ResponsiveGrid
                  containerName="monthly-row-fine-type-container"
                  conatinerQuery={{ 660: { flexDirection: "column", gap: 2 } }}
                  direction="row"
                  gap={2}
                  flex={1}
                >
                  {/* ===== None ===== */}
                  <Stack direction="row" alignItems="center" gap={2}>
                    <Radio value="none" disabled={isSubmitLoading} />
                    <Typography variant="body2">{t("transport.feesMaster.fine.none")}</Typography>
                  </Stack>

                  {/* ===== Percentage ===== */}
                  <ResponsiveGrid
                    containerName="monthly-row-fine-percentage-container"
                    conatinerQuery={{
                      375: { "@media (width <= 768px)": { flexDirection: "column", alignItems: "unset", gap: 1 } }
                    }}
                    direction="row"
                    alignItems="center"
                    gap={2}
                    flex={1}
                  >
                    <Stack direction="row" alignItems="center" gap={2}>
                      <Radio value="percentage" disabled={isSubmitLoading} />
                      <Typography variant="body2" minWidth={120} whiteSpace="nowrap">
                        {t("transport.feesMaster.fine.percentageLabel")}
                      </Typography>
                    </Stack>
                    <FormInput
                      type="number"
                      value={
                        data.fine_type === "percentage" && typeof data.fine_percentage !== "object"
                          ? data.fine_percentage
                          : null
                      }
                      placeholder="0"
                      name={t("transport.feesMaster.fine.percentageName")}
                      onChange={(value) => handleFineValueChange("fine_percentage")(value as number)}
                      required={data.fine_type === "percentage"}
                      fullWidth
                      fillDecimal
                      decimal={2}
                      limit={5}
                      min={0}
                      max={PERCENTAGE_LIMIT}
                      disabled={data.fine_type !== "percentage" || isSubmitLoading}
                    />
                  </ResponsiveGrid>

                  {/* ===== Fix Amount ===== */}
                  <ResponsiveGrid
                    containerName="monthly-row-fine-amount-container"
                    conatinerQuery={{
                      375: { "@media (width <= 768px)": { flexDirection: "column", alignItems: "unset", gap: 1 } }
                    }}
                    direction="row"
                    alignItems="center"
                    gap={2}
                    flex={1}
                  >
                    <Stack direction="row" alignItems="center" gap={2}>
                      <Radio value="fix_amount" disabled={isSubmitLoading} />
                      <Typography variant="body2" minWidth={120} whiteSpace="nowrap">
                        {`${t("transport.feesMaster.fine.fixedLabel")} ${currencySymbol}`}
                      </Typography>
                    </Stack>
                    <FormInput
                      type="number"
                      value={data.fine_amount}
                      placeholder="0"
                      name={t("transport.feesMaster.fine.amountName")}
                      onChange={(value) => handleFineValueChange("fine_amount")(value as number)}
                      required={data.fine_type === "fix_amount"}
                      fullWidth
                      fillDecimal
                      decimal={2}
                      limit={5}
                      min={0}
                      max={FIXED_AMOUNT_LIMIT}
                      disabled={data.fine_type !== "fix_amount" || isSubmitLoading}
                    />
                  </ResponsiveGrid>
                </ResponsiveGrid>
              </RadioGroup>
            </Stack>
          </ResponsiveGrid>
        </ResponsiveGrid>
      </Stack>
    );
  }
);

export default MonthRow;

MonthRow.displayName = "MonthRow";
