
"use client";

// ===== Package Imports =====
import React, { useState } from "react";

// ===== MUI Imports =====
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

// ===== Component Imports =====
import FormInput from "@/shared/core/FormInput";

import ResponsiveGrid from "@/shared/core/ResponsiveGrid";
import { useTranslation } from "react-i18next";
import type { TransportPickupPointData } from "@/shared/services/transport";

const AddEditPickupPoint = ({
  location,
  setLocation,
  handleSubmit,
  handleCancel,
  isSubmitting
}: {
  location: any;
  setLocation: (key: string, value: string) => void;
  handleSubmit: () => void;
  handleCancel: () => void;
  isSubmitting: boolean;
}): React.ReactNode => {
  // ===== Translation Hook =====
  const { t } = useTranslation();

  // ===== State Hook =====
  const [errorFields, setErrorFields] = useState<{ [Key in keyof TransportPickupPointData]?: string | number }>({});

  // ===== Custom Handlers =====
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

  // ===== Validation =====
  const isValidData = location.name && location.latitude && location.longitude && Object.keys(errorFields).length === 0;

  return (
    <Stack gap={2}>
      {/* ===== Pickup Point Form Container ===== */}
      <ResponsiveGrid
        containerName="pickup-point"
        direction="row"
        gap={2}
        conatinerQuery={{ 660: { flexDirection: "column", "& .MuiInputBase-root": { maxWidth: "300px" } } }}
      >
        <FormInput
          required
          placeholder={t("transport.pickupPoint.form.namePlaceholder")}
          onValidationError={handleInputError("name")}
          disabled={isSubmitting}
          label={t("transport.pickupPoint.form.name")}
          value={location.name}
          onChange={(value) => setLocation("name", value as string)}
        />
        <FormInput
          required
          limit={2}
          decimal={7}
          allowNegative
          type="number"
          placeholder={t("transport.pickupPoint.form.latitudePlaceholder")}
          label={t("transport.pickupPoint.form.latitude")}
          disabled={isSubmitting}
          max={90}
          min={-90}
          value={location.latitude}
          onChange={(value) => setLocation("latitude", value as string)}
        />
        <FormInput
          required
          limit={3}
          decimal={7}
          allowNegative
          type="number"
          placeholder={t("transport.pickupPoint.form.longitudePlaceholder")}
          label={t("transport.pickupPoint.form.longitude")}
          disabled={isSubmitting}
          max={180}
          min={-180}
          value={location.longitude}
          onChange={(value) => setLocation("longitude", value as string)}
        />
      </ResponsiveGrid>

      {/* ===== Actions Container ===== */}
      <Stack className="actions" direction="row" gap={2} flexWrap="wrap" justifyContent="flex-end" alignItems="center">
        <Stack marginRight="auto">
          <Button
            variant="text"
            color="primary"
            size="small"
            onClick={() => window.open("https://www.google.com/maps", "_blank")}
          >
            <Typography variant="body2" fontWeight={500}>
              {t("transport.pickupPoint.form.getCoordinates")}
            </Typography>
          </Button>
        </Stack>
        <Stack direction="row" gap={2}>
          {/* <Button variant="contained" color="secondary" disabled={isSubmitting} size="small" onClick={handleCancel}>
            {t("transport.pickupPoint.form.cancel")}
          </Button> */}
          <Button
            variant="contained"
            color="primary"
            size="small"
            disabled={isSubmitting || !isValidData}
            onClick={handleSubmit}
          >
            {t(location.id ? (isSubmitting ? "transport.pickupPoint.form.updating" : "transport.pickupPoint.form.update") : isSubmitting ? "transport.pickupPoint.form.saving" : "transport.pickupPoint.form.save")}
          </Button>
        </Stack>
      </Stack>
    </Stack>
  );
};
export default AddEditPickupPoint;
