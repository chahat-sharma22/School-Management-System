import { useState, type ReactNode } from "react";

import { Button, Stack } from "@mui/material";
import { useQuery } from "@tanstack/react-query";

import FormInput from "@/shared/core/FormInput";

import { useResolutionHook } from "@/shared/hooks/useResolution";
import { useTranslation } from "react-i18next";
import { readClasses, type Class } from "@/shared/services/student";

const SelectCriteria = ({
  classSection = {},
  setClassSection,
  handleSubmit,
  handleCancel,
  isSubmitting
}: {
  classSection: any;
  setClassSection: (key: string, value: string) => void;
  handleSubmit: () => void;
  handleCancel: () => void;
  isSubmitting: boolean;
}): ReactNode => {
  const { t } = useTranslation();
  const { width } = useResolutionHook();
  const [errorFields, setErrorFields] = useState<{ [Key in keyof Class]?: string | number }>({});
  const isValidData = classSection.class && Object.keys(errorFields).length === 0;
  const { data: classesRes, isLoading: isLoadingClasses } = useQuery({
    queryKey: ["classes"],
    queryFn: () => readClasses({ options: { limit: null, hideTotal: true } })
  });
  const classes: Class[] = classesRes?.data?.data || [];

  const handleInputError =
    (key: string) =>
    (errors: string[]): void => {
      setErrorFields((prevState: any) => {
        if (errors.length === 0) {
          delete prevState[key];
        } else {
          prevState[key] = errors;
        }
        return { ...prevState };
      });
    };

  return (
    <Stack gap={2}>
      <Stack gap={2} display="grid" gridTemplateColumns={width >= 768 ? "50% 50%" : "100%"}>
        <FormInput
          required
          type="select"
          options={classes.map((classData) => ({ value: classData.id as number, label: classData.name as string }))}
          placeholder={t("transport.studentTransportFees.form.selectClass")}
          onValidationError={handleInputError("class")}
          limit={70}
          loading={isLoadingClasses}
          label={t("transport.studentTransportFees.form.class")}
          value={classSection.class ? classSection.class : ""}
          onChange={(value) => setClassSection("class", value as string)}
        />
        <FormInput
          type="select"
          options={classes
            ?.find((classData) => classData.id === classSection.class)
            ?.["sectionsData"]?.map((section) => ({
              value: section.id as number,
              label: section.name as string
            }))}
          placeholder={t("transport.studentTransportFees.form.selectSection")}
          onValidationError={handleInputError("section")}
          limit={70}
          disabled={!classSection.class}
          label={t("transport.studentTransportFees.form.section")}
          value={classSection.section ? classSection.section : ""}
          onChange={(value) => setClassSection("section", value as string)}
        />
      </Stack>
      <Stack className="actions" direction="row" gap={2} justifyContent="flex-end" alignItems="center">
        <Stack marginRight="auto" />
        {/* <Button variant="contained" color="secondary" disabled={isSubmitting} size="small" onClick={handleCancel}>
          {t("transport.studentTransportFees.form.cancel")}
        </Button> */}
        <Button
          variant="contained"
          color="primary"
          size="small"
          disabled={isSubmitting || !isValidData}
          onClick={handleSubmit}
        >
          {t("transport.studentTransportFees.form.search")}
        </Button>
      </Stack>
    </Stack>
  );
};
export default SelectCriteria;
