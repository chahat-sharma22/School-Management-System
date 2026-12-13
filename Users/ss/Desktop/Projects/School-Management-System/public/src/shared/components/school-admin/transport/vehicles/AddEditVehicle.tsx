import { useRef, useState, type ReactNode } from "react";

import { Box, Button, Stack } from "@mui/material";

import FormInput from "@/shared/core/FormInput";

import { useResolutionHook } from "@/shared/hooks/useResolution";
import { useTranslation } from "react-i18next";
import { ValidationRules } from "@/shared/lib/utils/constants";
import type { TransportVehiclesData } from "@/shared/services/transport";

const AddEditVehicles = ({
  vehicle,
  setVehicle,
  handleSubmit,
  handleCancel,
  isSubmitting
}: {
  vehicle: any;
  setVehicle: (key: string, value: string | number) => void;
  handleSubmit: () => void;
  handleCancel: () => void;
  isSubmitting: boolean;
}): ReactNode => {
  const { t } = useTranslation();
  const formRef = useRef<HTMLFormElement>(null);
  const { width } = useResolutionHook({ ref: formRef });
  const [errorFields, setErrorFields] = useState<{ [Key in keyof TransportVehiclesData]?: string | number }>({});

  const isValidData =
    vehicle.vehicle_number &&
    vehicle.vehicle_model &&
    vehicle.year_made &&
    vehicle.registration_number &&
    vehicle.chasis_number &&
    vehicle.max_seating_capacity &&
    vehicle.driver_name &&
    vehicle.driver_licence &&
    vehicle.driver_contact &&
    Object.keys(errorFields).length === 0;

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
    <Box ref={formRef} display="flex" flexDirection="column" gap={2}>
      <Stack
        direction="row"
        gap={2}
        rowGap={2.4}
        display="grid"
        gridTemplateColumns={width > 800 ? "repeat(3, 1fr)" : width > 472 ? "repeat(2, 1fr)" : "repeat(1, 1fr)"}
      >
        <FormInput
          required
          placeholder={t("transport.vehicles.form.vehicleNumberPlaceholder")}
          onValidationError={handleInputError("vehicle_number")}
          limit={70}
          label={t("transport.vehicles.form.vehicleNumber")}
          value={vehicle.vehicle_number}
          onChange={(value) => setVehicle("vehicle_number", value as string)}
        />
        <FormInput
          required
          placeholder={t("transport.vehicles.form.vehicleModelPlaceholder")}
          onValidationError={handleInputError("vehicle_model")}
          limit={70}
          label={t("transport.vehicles.form.vehicleModel")}
          value={vehicle.vehicle_model}
          onChange={(value) => setVehicle("vehicle_model", value as string)}
        />
        <FormInput
          required
          type="number"
          placeholder={t("transport.vehicles.form.yearMadePlaceholder")}
          validationRules={[ValidationRules.min(1900), ValidationRules.max(new Date().getFullYear())]}
          onValidationError={handleInputError("year_made")}
          limit={4}
          min={1900}
          max={new Date().getFullYear()}
          label={t("transport.vehicles.form.yearMade")}
          value={vehicle.year_made}
          onChange={(value) => setVehicle("year_made", Number(value))}
        />
        <FormInput
          required
          placeholder={t("transport.vehicles.form.registrationNumberPlaceholder")}
          onValidationError={handleInputError("registration_number")}
          label={t("transport.vehicles.form.registrationNumber")}
          limit={70}
          value={vehicle.registration_number}
          onChange={(value) => setVehicle("registration_number", value as string)}
        />
        <FormInput
          required
          placeholder={t("transport.vehicles.form.chasisNumberPlaceholder")}
          onValidationError={handleInputError("chasis_number")}
          label={t("transport.vehicles.form.chasisNumber")}
          limit={10}
          value={vehicle.chasis_number}
          onChange={(value) => setVehicle("chasis_number", value as string)}
        />
        <FormInput
          required
          type="number"
          min={1}
          max={100}
          limit={3}
          placeholder={t("transport.vehicles.form.maxSeatingCapacityPlaceholder")}
          validationRules={[ValidationRules.nonempty(), ValidationRules.min(1), ValidationRules.max(100)]}
          onValidationError={handleInputError("max_seating_capacity")}
          label={t("transport.vehicles.form.maxSeatingCapacity")}
          value={vehicle.max_seating_capacity}
          onChange={(value) => setVehicle("max_seating_capacity", Number(value))}
        />
        <FormInput
          required
          placeholder={t("transport.vehicles.form.driverNamePlaceholder")}
          onValidationError={handleInputError("driver_name")}
          label={t("transport.vehicles.form.driverName")}
          limit={70}
          value={vehicle.driver_name}
          onChange={(value) => setVehicle("driver_name", value as string)}
        />
        <FormInput
          required
          placeholder={t("transport.vehicles.form.driverLicencePlaceholder")}
          onValidationError={handleInputError("driver_licence")}
          label={t("transport.vehicles.form.driverLicence")}
          limit={70}
          value={vehicle.driver_licence}
          onChange={(value) => setVehicle("driver_licence", value as string)}
        />
        <FormInput
          required
          placeholder={t("transport.vehicles.form.driverContactPlaceholder")}
          onValidationError={handleInputError("driver_contact")}
          label={t("transport.vehicles.form.driverContact")}
          limit={15}
          value={vehicle.driver_contact}
          onChange={(value) => setVehicle("driver_contact", value as string)}
        />
      </Stack>
      <FormInput
        type="file"
        placeholder={t("transport.vehicles.form.vehiclePhotoPlaceholder")}
        label={t("transport.vehicles.form.vehiclePhoto")}
        value={
          typeof vehicle.vehicle_image_url === "string"
            ? { url: vehicle.vehicle_image_url, filename: vehicle.vehicle_image_filename }
            : vehicle.vehicle_image_url
        }
        onChange={(value) => setVehicle("vehicle_image_url", value as string)}
      />
      <FormInput
        type="textarea"
        placeholder={t("transport.vehicles.form.notePlaceholder")}
        label={t("transport.vehicles.form.note")}
        rows={4}
        value={vehicle.notes}
        onChange={(value) => setVehicle("notes", value as string)}
      />
      <Stack className="actions" direction="row" gap={2} justifyContent="flex-end" alignItems="center">
        <Stack marginRight="auto" />
        <Button variant="contained" color="secondary" disabled={isSubmitting} size="small" onClick={handleCancel}>
          {t("transport.vehicles.form.cancel")}
        </Button>
        <Button
          variant="contained"
          color="primary"
          size="small"
          disabled={isSubmitting || !isValidData}
          onClick={handleSubmit}
        >
          {t(vehicle.id ? (isSubmitting ? "transport.vehicles.form.updating" : "transport.vehicles.form.update") : isSubmitting ? "transport.vehicles.form.saving" : "transport.vehicles.form.save")}
        </Button>
      </Stack>
    </Box>
  );
};
export default AddEditVehicles;
