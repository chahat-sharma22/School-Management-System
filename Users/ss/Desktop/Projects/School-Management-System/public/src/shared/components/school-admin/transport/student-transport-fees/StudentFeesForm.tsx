import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";

import { IoMdArrowRoundBack } from "react-icons/io";
import { PiStudentDuotone } from "react-icons/pi";

import { Box, Button, Card, Checkbox, CircularProgress, Divider, IconButton, Stack, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";

import { useCurrencyStore } from "@/lib/store/currencyStore";
import FormInput from "@/shared/core/FormInput";
import Loading from "@/shared/core/Loading";
import CardHeader from "@/shared/core/CardHeader";
import { showToast } from "@/shared/core/Toast";
import { useTranslation } from "react-i18next";
import { useUrl } from "@/shared/hooks/useUrl";
import { financialYear } from "@/shared/lib/utils/constants";
import { buildQueryParams, formatDate, insertIf, toTitleCase } from "@/shared/lib/utils/helper";
import type { StudentData } from "@/shared/services/student";
import { readStudents, updateStudent, type TransportFeesCommand } from "@/shared/services/student";

export default function StudentFeesForm({
  feesMasters,
  feesMasterLoading,
  initialStudentData = {}
}: {
  feesMasters: any[];
  feesMasterLoading: boolean;
  initialStudentData?: StudentData;
}): ReactNode {
  const { t } = useTranslation();
  const studentFormRef = useRef(null);
  const [feesSelected, setFeesSelected] = useState<number[]>([]);
  const { params, deleteParams } = useUrl();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [initialFeesSelected, setInitialFeesSelected] = useState<number[]>([]);
  const { data: { data: { data: student } = {} } = {}, isLoading: isLoadingStudent } = useQuery({
    queryKey: ["student"],
    queryFn: () =>
      readStudents(
        buildQueryParams({
          andConditions: [{ field: "id", operator: "=", value: params.studentId }],
          options: { limit: 1, page: 1 }
        })
      ),
    ...insertIf(!!initialStudentData?.id, {
      initialData: {
        success: true,
        error: false,
        errorDetails: null,
        successDetails: null,
        data: {
          data: initialStudentData ? [initialStudentData] : [],
          total: initialStudentData ? 1 : 0
        }
      }
    })
  });
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  const studentData = student?.[0] as StudentData;

  useEffect(() => {
    if (studentData?.id) {
      const existingFees = studentData.transport_fees_master || [];
      setFeesSelected(existingFees);
      setInitialFeesSelected(existingFees);
    }
  }, [studentData]);
  if (isLoadingStudent || feesMasterLoading || !studentData?.id) return <Loading />;

  const updatedFeesMasters = feesMasters.reduce((acc, fee) => {
    acc[fee.month] = fee;
    return acc;
  }, {});

  const handleSave = async (): Promise<void> => {
    setIsSubmitting(true);

    const addedFees = feesSelected.filter((feeId) => !initialFeesSelected.includes(feeId));
    const removedFees = initialFeesSelected.filter((feeId) => !feesSelected.includes(feeId));

    const transportFeesPayload: TransportFeesCommand[] = [];

    if (removedFees.length) {
      transportFeesPayload.push(["remove", removedFees]);
    }

    if (addedFees.length) {
      transportFeesPayload.push(["add", addedFees]);
    }

    try {
      const { error } = await updateStudent({
        id: studentData.id,
        ...(transportFeesPayload.length
          ? {
              transport_fees_master: transportFeesPayload
            }
          : {})
      });

      showToast(
        error ? "error" : "success",
        error ? t("transport.studentTransportFees.toast.updateFailed") : t("transport.studentTransportFees.toast.updateSuccess")
      );

      if (!error) {
        setInitialFeesSelected(feesSelected);
        deleteParams(["studentId"]);
      }
    } catch (error) {
      showToast("error", t("transport.studentTransportFees.toast.updateFailed"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFeesSelected = (month?: number): void => {
    const monthInt = Number(month);
    if (isNaN(monthInt)) return;

    setFeesSelected((prevState: number[]) => {
      if (prevState.includes(monthInt)) {
        return prevState.filter((value) => value !== monthInt);
      }
      return [...prevState, monthInt];
    });
  };

  const handleCancel = (): void => {
    deleteParams(["studentId"]);
  };

  return (
    <Stack gap={2}>
      <IconButton className="!w-fit !p-0" onClick={handleCancel}>
        <Stack padding={1.25} borderRadius="50%" className="bg-blue-light text-[#4E99AD]">
          <IoMdArrowRoundBack size={20} />
        </Stack>
      </IconButton>
      <Card className="max-w-screen-2xl w-full mx-auto">
        <Stack padding={3} gap={2}>
          <CardHeader title={t("transport.studentTransportFees.assignFeesTitle")} startIcon={<PiStudentDuotone size={28} />} />
          <Divider />
          <Box ref={studentFormRef} gap={2} display="flex" flexDirection="column" alignItems="flex-start">
            <Stack gap={2} width="100%" display="grid" gridTemplateColumns="repeat(auto-fill, minmax(200px, 1fr))">
              <FormInput
                placeholder={t("transport.studentTransportFees.form.dash")}
                readOnly
                label={t("transport.studentTransportFees.form.studentName")}
                value={
                  studentData.last_name
                    ? `${studentData.first_name} ${studentData.last_name}`
                    : studentData.first_name || "-"
                }
                onChange={() => {}}
              />
              <FormInput
                placeholder={t("transport.studentTransportFees.form.dash")}
                readOnly
                label={t("transport.studentTransportFees.form.classSection")}
                value={`${studentData?.["class_."]?.name} (${studentData?.["section."]?.name})` || "-"}
                onChange={() => {}}
              />
              <FormInput
                placeholder={t("transport.studentTransportFees.form.dash")}
                readOnly
                label={t("transport.studentTransportFees.form.fatherName")}
                value={studentData.father_name || "-"}
                onChange={() => {}}
              />
              <FormInput
                placeholder={t("transport.studentTransportFees.form.dash")}
                readOnly
                label={t("transport.studentTransportFees.form.session")}
                value={studentData?.["current_academic_year."]?.name || "-"}
                onChange={() => {}}
              />
              <FormInput
                placeholder={t("transport.studentTransportFees.form.dash")}
                readOnly
                label={t("transport.studentTransportFees.form.admissionNumber")}
                value={studentData.admission_no || "-"}
                onChange={() => {}}
              />
              <FormInput
                placeholder={t("transport.studentTransportFees.form.dash")}
                readOnly
                label={t("transport.studentTransportFees.form.rollNumber")}
                value={studentData.roll_number || "-"}
                onChange={() => {}}
              />
              <FormInput
                placeholder={t("transport.studentTransportFees.form.dash")}
                readOnly
                label={t("transport.studentTransportFees.form.mobileNumber")}
                value={studentData.mobile_number || "-"}
                onChange={() => {}}
              />
              <FormInput
                placeholder={t("transport.studentTransportFees.form.dash")}
                readOnly
                label={t("transport.studentTransportFees.form.pickup")}
                value={studentData.pickup_point}
                onChange={() => {}}
              />
              <FormInput
                placeholder={t("transport.studentTransportFees.form.dash")}
                readOnly
                label={t("transport.studentTransportFees.form.pickupTime")}
                value={studentData.pickup_time || "-"}
                onChange={() => {}}
              />
              <FormInput
                placeholder={t("transport.studentTransportFees.form.dash")}
                readOnly
                label={t("transport.studentTransportFees.form.fees", { currency: currencySymbol })}
                value={studentData.monthly_transport_fee || "-"}
                onChange={() => {}}
              />
              <FormInput
                placeholder={t("transport.studentTransportFees.form.dash")}
                readOnly
                label={t("transport.studentTransportFees.form.distance")}
                value={studentData.distance || "-"}
                onChange={() => {}}
              />
            </Stack>

            <Divider orientation="horizontal" className="!mt-2" />

            <Stack padding={1} width="100%" borderBottom={1} borderColor="divider">
              <Stack direction="row" gap={2} width="100%">
                <Stack direction="row" gap={1} alignItems="center" className="w-[27.5%]">
                  <Checkbox
                    indeterminate={feesSelected.length > 0 && feesSelected.length < feesMasters.length}
                    checked={feesSelected.length === feesMasters.length}
                    onChange={() =>
                      setFeesSelected(
                        feesSelected.length === feesMasters.length ? [] : feesMasters.map((fee) => fee.id)
                      )
                    }
                    size="small"
                  />
                  <Typography className="!text-sm !font-semibold">{t("transport.studentTransportFees.tableHeader.month")}</Typography>
                </Stack>
                <Stack justifyContent="center" className="w-[22.5%]">
                  <Typography className="!text-sm !font-semibold">{t("transport.studentTransportFees.tableHeader.dueDate")}</Typography>
                </Stack>
                <Stack justifyContent="center" alignItems="center" className="w-[20%]">
                  <Typography className="!text-sm !font-semibold">{t("transport.studentTransportFees.tableHeader.fineType")}</Typography>
                </Stack>
                <Stack justifyContent="center" alignItems="flex-end" className="w-[20%]">
                  <Typography className="!text-sm !font-semibold">{t("transport.studentTransportFees.tableHeader.fineAmount")}</Typography>
                </Stack>
              </Stack>
            </Stack>

            {financialYear.map((month) => (
              <Stack key={month} paddingX={1} width="100%" borderBottom={1} borderColor="#00000010">
                <Stack direction="row" gap={2} width="100%">
                  <Stack direction="row" gap={1} alignItems="center" className="w-[27.5%]">
                    <Checkbox
                      size="small"
                      checked={feesSelected.includes(updatedFeesMasters[month]?.id || 0)}
                      onChange={() => handleFeesSelected(updatedFeesMasters[month]?.id)}
                    />
                    <Typography className="!text-sm !font-medium">{toTitleCase(month)}</Typography>
                  </Stack>
                  <Stack justifyContent="center" className="w-[22.5%]">
                    <Typography className="!text-sm">
                      {updatedFeesMasters[month]?.due_date ? formatDate(updatedFeesMasters[month]?.due_date) : "-"}
                    </Typography>
                  </Stack>
                  <Stack justifyContent="center" alignItems="center" className="w-[20%]">
                    <Typography className="!text-sm">
                      {updatedFeesMasters[month]?.fine_type
                        ? updatedFeesMasters[month]?.fine_type === "percentage"
                          ? t("transport.studentTransportFees.fineType.percentage")
                          : t("transport.studentTransportFees.fineType.fixed")
                        : "-"}
                    </Typography>
                  </Stack>
                  <Stack justifyContent="center" alignItems="flex-end" className="w-[20%]">
                    <Typography className="!text-sm">
                      {updatedFeesMasters[month]?.fine_type === "percentage"
                        ? `${Number(updatedFeesMasters[month]?.fine_percentage || 0)?.toFixed(2)}%`
                        : `${Number(updatedFeesMasters[month]?.fine_amount || 0)?.toFixed(2)} ${currencySymbol}`}
                    </Typography>
                  </Stack>
                </Stack>
              </Stack>
            ))}
          </Box>
          <Stack direction="row" gap={2} width="100%" justifyContent="flex-end">
            <Button variant="contained" color="secondary" onClick={handleCancel} disabled={isSubmitting}>
              {t("transport.studentTransportFees.form.cancel")}
            </Button>
            <Button onClick={handleSave} disabled={isSubmitting}>
              {isSubmitting ? <CircularProgress size={18} color="inherit" className="mr-2" /> : <Fragment />}
              {isSubmitting ? t("transport.studentTransportFees.form.saving") : t("transport.studentTransportFees.form.save")}
            </Button>
          </Stack>
        </Stack>
      </Card>
    </Stack>
  );
}
