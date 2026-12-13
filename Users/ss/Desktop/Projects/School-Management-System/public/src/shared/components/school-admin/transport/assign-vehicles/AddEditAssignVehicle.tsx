import { useState, type ReactNode } from "react";

import { Button, Stack } from "@mui/material";
import { useQuery } from "@tanstack/react-query";

import FormInput from "@/shared/core/FormInput";
import { useResolutionHook } from "@/shared/hooks/useResolution";
import { useTranslation } from "react-i18next";
import {
  readTransportRoutes,
  readTransportVehicles,
  type TransportAssignVehicleData,
  type TransportRoutesData,
  type TransportVehiclesData
} from "@/shared/services/transport";

const AddEditAssignVehicle = ({
  assignVehicle,
  setAssignVehicle,
  handleSubmit,
  handleCancel,
  isSubmitting
}: {
  assignVehicle: any;
  setAssignVehicle: (key: string, value: string) => void;
  handleSubmit: () => void;
  handleCancel: () => void;
  isSubmitting: boolean;
}): ReactNode => {
  const { t } = useTranslation();
  const { width } = useResolutionHook();
  const [errorFields, setErrorFields] = useState<{ [Key in keyof TransportAssignVehicleData]?: string | number }>({});
  const isValidData = assignVehicle.route && assignVehicle.vehicles.length > 0 && Object.keys(errorFields).length === 0;
  const { data: { data: { data: routesRes = [] } = {} } = {}, isLoading: isLoadingRoutes } = useQuery({
    queryKey: ["routes"],
    queryFn: () => readTransportRoutes({ options: { limit: null } })
  });
  const routes: TransportRoutesData[] = routesRes;
  const { data: { data: vehiclesRes = [] } = {}, isLoading: isLoadingVehicles } = useQuery({
    queryKey: ["vehicles"],
    queryFn: () => readTransportVehicles({ options: { limit: null } })
  });
  const vehicles: TransportVehiclesData[] = vehiclesRes || [];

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
          options={routes.map((route) => ({ value: route.id as number, label: route.name || "" }))}
          placeholder={t("transport.assignVehicles.form.selectRoute")}
          onValidationError={handleInputError("route")}
          limit={70}
          label={t("transport.assignVehicles.form.route")}
          value={assignVehicle.route ? assignVehicle.route : ""}
          onChange={(value) => setAssignVehicle("route", value as string)}
          loading={isLoadingRoutes}
        />
        <FormInput
          required
          type="autocomplete"
          placeholder={t("transport.assignVehicles.form.selectVehicles")}
          multiple
          options={vehicles.map((vehicle) => ({ value: vehicle.id as number, label: vehicle.vehicle_number }))}
          onValidationError={handleInputError("vehicles")}
          limit={70}
          label={t("transport.assignVehicles.form.vehicles")}
          value={assignVehicle.vehicles}
          onChange={(value) => setAssignVehicle("vehicles", value as string)}
          loading={isLoadingVehicles}
        />
      </Stack>
      <Stack className="actions" direction="row" gap={2} justifyContent="flex-end" alignItems="center">
        <Stack marginRight="auto" />
        {/* <Button variant="contained" color="secondary" disabled={isSubmitting} size="small" onClick={handleCancel}>
          {t("transport.assignVehicles.form.cancel")}
        </Button> */}
        <Button
          variant="contained"
          color="primary"
          size="small"
          disabled={isSubmitting || !isValidData}
          onClick={handleSubmit}
        >
          {t(isSubmitting ? "transport.assignVehicles.form.saving" : "transport.assignVehicles.form.save")}
        </Button>
      </Stack>
    </Stack>
  );
};
export default AddEditAssignVehicle;
