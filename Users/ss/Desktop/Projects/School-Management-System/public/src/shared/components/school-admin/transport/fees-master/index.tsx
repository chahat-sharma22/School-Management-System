"use client";

// ===== Package Imports =====
import React, { useCallback, useEffect, useState, useTransition } from "react";
import toast from "react-hot-toast";
import dayjs from "dayjs";

// ===== MUI Imports =====
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Checkbox from "@mui/material/Checkbox";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

// ===== Icon Imports =====
import { MdEmojiTransportation } from "react-icons/md";

// ===== Component Imports =====
import Toast from "@/components/ui/Toast";
import Loading from "@/shared/core/Loading";
import CardHeader from "@/shared/core/CardHeader";
import MonthRow from "@/shared/components/school-admin/transport/fees-master/MonthlyRow";
import { useTranslation } from "react-i18next";
import { financialYear } from "@/shared/lib/utils/constants";
import { diffValues, formatDate } from "@/shared/lib/utils/helper";
import {
  readTransportFeesMasters,
  createTransportFeesMaster,
  updateTransportFeesMaster
} from "@/shared/services/transport";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";


// ===== Type Imports =====
import type { TransportFeesMasterData } from "@/shared/services/transport";

// ===== Constants =====
export const PERCENTAGE_LIMIT = 100;
export const FIXED_AMOUNT_LIMIT = 100000;
export const MAX_DECIMAL_PLACES = 2;
export const ALLOWED_CHARS_REGEX = /[0-9.]/;

const actions = getModuleActions("Transport", "Fees Master");

// ===== Validate Fine Data =====
const validateFineData = (data: TransportFeesMasterData): boolean => {
  if (data.fine_type === "percentage") {
    const value = parseFloat(data.fine_percentage || "");
    const decimalPlaces = (value.toString().split(".")[1] || "").length;
    return !(isNaN(value) || value < 0 || value > PERCENTAGE_LIMIT || decimalPlaces > MAX_DECIMAL_PLACES);
  } else if (data.fine_type === "fix_amount") {
    const value = parseFloat(data.fine_amount || "");
    const decimalPlaces = (value.toString().split(".")[1] || "").length;
    return !(isNaN(value) || value < 0 || value > FIXED_AMOUNT_LIMIT || decimalPlaces > MAX_DECIMAL_PLACES);
  }
  return true;
};

// ===== Default Fees Master Data =====
const defaultFeesMasterData = financialYear.reduce(
  (acc, month) => {
    acc[month] = {
      month,
      year: 6,
      due_date: "",
      fine_type: "none" as const,
      fine_percentage: "0",
      fine_amount: "0"
    };
    return acc;
  },
  {} as Record<string, TransportFeesMasterData>
);

// ===== Transport Fees Master Component =====
const TransportFeesMaster = (): React.ReactNode => {
  // ===== Translation Hook =====
  const { t } = useTranslation();

  // ===== State Hooks =====
  const [isPending, startTransition] = useTransition();
  const [isSubmitLoading, setIsSubmitLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [initialFeesMasterData, setInitialFeesMasterData] = useState<Record<string, TransportFeesMasterData>>({});
  const [copyFirstMonth, setCopyFirstMonth] = useState(false);
  const [feesMasterData, setFeesMasterData] = useState<Record<string, TransportFeesMasterData>>(defaultFeesMasterData);

  // ===== Custom Handlers =====
  const handleDueDateChange = useCallback(
    (month: string, newValue: dayjs.Dayjs | null) => {
      const formattedDate = formatDate(newValue?.toDate()?.toISOString());
      startTransition(() => {
        setFeesMasterData((prevData) => ({
          ...prevData,
          [month]: { ...prevData[month], due_date: formattedDate !== "-" ? formattedDate : "" }
        }));
      });
    },
    [startTransition]
  );

  const handleFineTypeChange = useCallback((month: string, fineType: "none" | "percentage" | "fix_amount") => {
    setFeesMasterData((prevData) => ({
      ...prevData,
      [month]: {
        ...prevData[month],
        fine_type: fineType
      }
    }));
  }, []);

  const handleFineValueChange = useCallback((month: string, key: string, value: string | number) => {
    setFeesMasterData((prevData) => ({
      ...prevData,
      [month]: {
        ...prevData[month],
        [key]: parseFloat(value.toString())
      }
    }));
  }, []);

  const handleFirstMonthCheck = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const isChecked = e.target.checked;
    setCopyFirstMonth(isChecked);
    if (isChecked) {
      setFeesMasterData((prevData) =>
        Object.keys(prevData).reduce(
          (acc, month, index) => {
            acc[month] = {
              ...prevData[month],
              month,
              fine_type: prevData["april"]?.fine_type ?? "none",
              fine_percentage: prevData["april"]?.fine_percentage
                ? Number(prevData["april"]?.fine_percentage)?.toFixed(2)
                : "0",
              fine_amount: prevData["april"]?.fine_amount ? Number(prevData["april"]?.fine_amount)?.toFixed(2) : "0",
              ...(prevData["april"]?.due_date
                ? {
                  due_date:
                    month === "april"
                      ? formatDate(prevData["april"].due_date as string)
                      : formatDate(
                        dayjs(prevData["april"].due_date as string)
                          .add(index, "month")
                          .toISOString()
                      )
                }
                : { due_date: "" })
            };
            return acc;
          },
          {} as Record<string, TransportFeesMasterData>
        )
      );
    }
  }, []);

  const handleSave = async (): Promise<void> => {
    const hasValidData = Object.values(feesMasterData).some((data) => !data.due_date);
    const createPayload: Partial<TransportFeesMasterData>[] = [];
    const updatePayload: Partial<TransportFeesMasterData>[] = [];
    const updatedData = Object.values(feesMasterData).map((data) => {
      const updatedMonthData = {
        ...data,
        fine_percentage: data.fine_percentage || "0",
        fine_amount: data.fine_amount || "0"
      };
      if (data.id) {
        const { changed } = diffValues({
          newValue: updatedMonthData,
          originalValue: initialFeesMasterData[data.month]
        });
        if (changed) updatePayload.push(updatedMonthData);
      } else {
        createPayload.push(updatedMonthData);
      }
      return updatedMonthData;
    });

    if (hasValidData) {
      toast.custom((toastInstance) => (
        <Toast
          type="error"
          message="Validation Error"
          subText="Please set due date for all months"
          onClose={() => toast.dismiss(toastInstance.id)}
        />
      ));
      return;
    }
    setCopyFirstMonth(false);

    const invalidFineData = updatedData.find((data) => !validateFineData(data));

    if (invalidFineData) {
      const errorMessage =
        invalidFineData.fine_type === "percentage"
          ? `Percentage must be between 0 and ${PERCENTAGE_LIMIT} with max ${MAX_DECIMAL_PLACES} decimal places`
          : // eslint-disable-next-line max-len
          `Fixed amount must be between 0 and ${FIXED_AMOUNT_LIMIT.toLocaleString()} with max ${MAX_DECIMAL_PLACES} decimal places`;

      toast.custom((toastInstance) => (
        <Toast
          type="error"
          message="Validation Error"
          subText={errorMessage}
          onClose={() => toast.dismiss(toastInstance.id)}
        />
      ));
      return;
    }

    setIsSubmitLoading(true);

    try {
      if (createPayload.length) await createTransportFeesMaster(createPayload);
      await Promise.all(updatePayload.map(async (data) => await updateTransportFeesMaster(data)));

      toast.custom((toastInstance) => (
        <Toast
          type="success"
          message={t("transport.feesMaster.toast.saveSuccess")}
          onClose={() => toast.dismiss(toastInstance.id)}
        />
      ));
    } catch (error: any) {
      toast.custom((toastInstance) => (
        <Toast
          type="error"
          message={t("transport.feesMaster.toast.saveFailed")}
          subText={error?.message || t("transport.feesMaster.toast.tryAgain")}
          onClose={() => toast.dismiss(toastInstance.id)}
        />
      ));
    } finally {
      setCopyFirstMonth(false);
      setIsSubmitLoading(false);
      setInitialFeesMasterData(feesMasterData);
    }
  };

  // ===== Effect Hooks =====
  useEffect(() => {
    const fetchFeesMasters = async (): Promise<void> => {
      const res = await readTransportFeesMasters({ year: 6 });
      const apiData = Object.fromEntries(res.data.map((curr: TransportFeesMasterData) => [curr.month, curr]));
      setFeesMasterData({ ...defaultFeesMasterData, ...apiData } as Record<string, TransportFeesMasterData>);
      setInitialFeesMasterData({ ...defaultFeesMasterData, ...apiData } as Record<string, TransportFeesMasterData>);
      setInitialLoading(false);
    };

    fetchFeesMasters();
  }, []);

  // ===== Loading =====
  if (initialLoading) return <Loading />;

  // ===== Render =====
  return (
    <>
      {actions?.includes("VIEW") && (
        <Stack className="mx-4 my-3">
          <Card className="max-w-screen-2xl w-full mx-auto">
            {/* ===== Card Header ===== */}
            <Stack padding={3}>
              <CardHeader
                title={t("transport.feesMaster.headerTitle")}
                startIcon={<MdEmojiTransportation size={28} />}
                subTitle={t("transport.feesMaster.headerSubtitle")}
              />
            </Stack>

            {/* ===== Card Content ===== */}
            <Stack padding={3}>
              <Stack gap={2}>
                {/* ===== Copy First Fees Detail For All Months ===== */}
                <Stack direction="row" alignItems="center" gap={0.5}>
                  <Checkbox size="small" checked={copyFirstMonth} onChange={handleFirstMonthCheck} />
                  <Typography variant="body2">{t("transport.feesMaster.copyFirstMonthLabel")}</Typography>
                </Stack>

                {/* ===== Monthly Row ===== */}
                {Object.values(feesMasterData).map((data) => (
                  <MonthRow
                    key={data.month}
                    data={data}
                    month={data.month}
                    isSubmitLoading={isSubmitLoading}
                    onDueDateChange={handleDueDateChange}
                    onFineTypeChange={handleFineTypeChange}
                    onFineValueChange={handleFineValueChange}
                  />
                ))}

                <Divider />

                {/* ===== Action Button ===== */}
                <Stack direction="row" justifyContent="flex-end" gap={2} padding={2}>
                  <Button variant="contained" onClick={handleSave} disabled={isSubmitLoading || isPending}>
                    {isSubmitLoading || isPending ? t("transport.feesMaster.saving") : t("transport.feesMaster.save")}
                  </Button>
                </Stack>
              </Stack>
            </Stack>
          </Card>
        </Stack>
      )}
    </>
  );
};

export default TransportFeesMaster;
