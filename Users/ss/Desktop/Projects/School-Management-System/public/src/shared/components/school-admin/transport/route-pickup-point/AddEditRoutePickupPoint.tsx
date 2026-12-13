import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { IoMdArrowRoundBack } from "react-icons/io";
import { RiDeleteBin5Fill } from "react-icons/ri";
import { TbMapRoute, TbPlus } from "react-icons/tb";

import {
  Box,
  Button,
  Card,
  CircularProgress,
  Divider,
  IconButton,
  InputAdornment,
  Stack,
  Tooltip
} from "@mui/material";
import { pick } from "lodash";

import FormInput from "@/shared/core/FormInput";

import Loading from "@/shared/core/Loading";
import PopConfirm from "@/shared/core/PopConfirm";
import ResponsiveGrid from "@/shared/core/ResponsiveGrid";
import CardHeader from "@/shared/core/CardHeader";
import { showToast } from "@/shared/core/Toast";
import { useTranslation } from "react-i18next";
import { useUrl } from "@/shared/hooks/useUrl";
import { buildQueryParams, diffValues, formatDate, formatTime, generateId } from "@/shared/lib/utils/helper";
import type { ExtendedResponse } from "@/shared/services/http";
import type {
  TransportPickupPointData,
  TransportRoutePickupPointData,
  TransportRoutesData
} from "@/shared/services/transport";
import {
  createTransportRoute,
  createTransportRoutePickupPoint,
  deleteTransportRoutePickupPoint,
  readTransportRoutePickupPoint,
  readTransportRoutes,
  updateTransportRoute,
  updateTransportRoutePickupPoint
} from "@/shared/services/transport";
import { useCurrencyStore } from "@/lib/store/currencyStore";

const queryOptions = { limit: null, hideTotal: true };

type ExtendedPickupPointData = Omit<TransportRoutePickupPointData, "id"> & {
  id: number | string;
  route?: number;
  isNew?: boolean;
  isDeleted?: boolean;
};

const AddEditRoutePickupPoint = ({
  routePickupPoint,
  pickupPoints,
  isLoadingPickupPoints
}: {
  routePickupPoint: any;
  pickupPoints: TransportPickupPointData[];
  isLoadingPickupPoints: boolean;
}): ReactNode => {
  const { t } = useTranslation();
  const { params, setParams, deleteParams } = useUrl();
  const formRef = useRef<HTMLDivElement>(null);
  const [errorFields, setErrorFields] = useState<{ [Key in keyof TransportRoutesData]?: string | number }>({});
  const [isRouteSubmitting, setIsRouteSubmitting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRouteLoading, setIsRouteLoading] = useState(true);
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  const defaultValueRef = useRef<{
    route: TransportRoutesData;
    pickupPoints: Record<number | string, ExtendedPickupPointData>;
  }>({
    route: { name: "" },
    pickupPoints: {
      new: {
        id: "new",
        pickup_point: undefined,
        distance_km: undefined,
        pickup_time: undefined,
        monthly_fees: undefined,
        isNew: true
      }
    }
  });

  const handleCancel = (): void => {
    deleteParams("routeId");
  };

  const handleRouteSubmit = async (route: TransportRoutesData): Promise<void> => {
    setIsRouteSubmitting(true);
    if (route.id) {
      const { error } = await updateTransportRoute(route);
      if (error) return showToast("error", t("transport.routePickupPoint.toast.updateRouteFailed"));
      defaultValueRef.current.route = { ...route };
    } else {
      const { data, error } = await createTransportRoute(route);
      if (error) return showToast("error", t("transport.routePickupPoint.toast.createRouteFailed"));
      defaultValueRef.current.route = { ...route, id: data[0] as number };
      setParams({ routeId: data[0] });
      setRoute((prevState) => ({ ...(prevState || {}), id: data[0] as number }));
    }
    setIsRouteSubmitting(false);
  };

  const [route, setRoute] = useState<TransportRoutesData | null>(null);
  const [routePickupPoints, setRoutePickupPoints] = useState<Record<number | string, ExtendedPickupPointData>>({
    new: {
      id: "new",
      pickup_point: undefined,
      distance_km: undefined,
      pickup_time: undefined,
      monthly_fees: undefined,
      isNew: true
    }
  });
  const [deleteModalOpen, setDeleteModalOpen] = useState<number | string | null>(null);

  useEffect(() => {
    if (!params.routeId || params.routeId === "new") return;
    if (routePickupPoint.route) {
      setRoute(routePickupPoint.route);
      setRoutePickupPoints(routePickupPoint.pickupPoints as Record<number | string, ExtendedPickupPointData>);
      setIsRouteLoading(false);
      defaultValueRef.current = routePickupPoint;
    } else {
      readTransportRoutePickupPoint(
        buildQueryParams({
          andConditions: [
            { field: "route", operator: "=", value: Number(params.routeId) },
            { field: "is_deleted", operator: "=", value: false }
          ],
          options: queryOptions
        })
      ).then((response: ExtendedResponse<{ data: Record<number, TransportRoutePickupPointData>; total: number }>) => {
        const apiData = response.data?.data ?? {};

        // normalize to ExtendedPickupPointData
        let pickupPoints: Record<string | number, ExtendedPickupPointData> = Object.fromEntries(
          Object.entries(apiData).map(([key, point]) => [
            key,
            {
              id: point.id ?? key, // ensure id always exists
              pickup_point: point.pickup_point,
              distance_km: point.distance_km,
              pickup_time: point.pickup_time,
              monthly_fees: point.monthly_fees,
              // add extra fields if needed
              isNew: false,
              isDeleted: false
            } satisfies ExtendedPickupPointData
          ])
        );

        if (Object.keys(pickupPoints).length === 0) {
          pickupPoints = {
            new: {
              id: "new",
              pickup_point: undefined,
              distance_km: undefined,
              pickup_time: undefined,
              monthly_fees: undefined,
              isNew: true
            }
          };
        }

        defaultValueRef.current = {
          ...defaultValueRef.current,
          pickupPoints
        };

        setRoutePickupPoints(pickupPoints);
      });
      setIsRouteLoading(true);

      readTransportRoutes(
        buildQueryParams({
          andConditions: [{ field: "id", operator: "=", value: Number(params.routeId) }],
          options: queryOptions
        })
      )
        .then(({ data: { data } }) => {
          defaultValueRef.current = {
            ...defaultValueRef.current,
            route: data?.[0] || null
          };
          setRoute(data?.[0] || null);
        })
        .finally(() => {
          setIsRouteLoading(false);
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { changed: routeChanged } = useMemo(
    () =>
      diffValues({ originalValue: defaultValueRef.current.route, newValue: route || {}, checkKeys: ["id", "name"] }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [route, defaultValueRef.current.route]
  );
  // const { changed, changedSettings } = useCallback(
  //   () => diffValues(defaultValueRef.current.route, route || {}),
  //   [route]
  // );

  const isValidRouteData = Object.keys(errorFields).length === 0 && routeChanged && route?.name;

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

  const handleDelete = (): void => {
    if (deleteModalOpen) {
      setRoutePickupPoints((points) => ({
        ...points,
        [deleteModalOpen]: { ...(points[deleteModalOpen] || {}), isDeleted: true }
      }));
    }
    setDeleteModalOpen(null);
  };

  const handlePickupPointsSubmit = async (): Promise<void> => {
    setIsSubmitting(true);

    const updatePickupPoints: ExtendedPickupPointData[] = [];
    const createPickupPoints: ExtendedPickupPointData[] = [];
    const deletePickupPoints: ExtendedPickupPointData[] = [];

    Object.values(routePickupPoints)
      .flatMap((point) => {
        if (point.isDeleted) {
          deletePickupPoints.push(point);
          return [];
        } else {
          return point;
        }
      })
      .forEach((point, index) => {
        point.route = route?.id as number;
        point.sequence = index + 1;
        point.pickup_time = formatTime(point.pickup_time);
        point.distance_km = Number(point.distance_km)?.toFixed(1);
        point.monthly_fees = Number(point.monthly_fees)?.toFixed(2);
        if (point.isNew) createPickupPoints.push(point);
        else if (!point.isNew) updatePickupPoints.push(point);
      });

    const deleteData = await Promise.all(
      deletePickupPoints.map((point) =>
        deleteTransportRoutePickupPoint(pick(point, ["id"]) as Partial<TransportRoutePickupPointData>)
      )
    );

    const promises: Promise<any>[] = [
      ...updatePickupPoints.map((point) =>
        updateTransportRoutePickupPoint(
          pick(point, [
            "id",
            "route",
            "sequence",
            "pickup_point",
            "distance_km",
            "pickup_time",
            "monthly_fees"
          ]) as Partial<TransportRoutePickupPointData>
        )
      ),
      ...createPickupPoints.map((point) =>
        createTransportRoutePickupPoint(
          pick(point, [
            "pickup_point",
            "distance_km",
            "pickup_time",
            "monthly_fees",
            "route",
            "sequence"
          ]) as Partial<TransportRoutePickupPointData>
        )
      )
    ];

    const updateData = await Promise.all(promises);
    const hasError = deleteData.some((item: any) => item.error) || updateData.some((item: any) => item.error);
    if (hasError) {
      showToast("error", t("transport.routePickupPoint.toast.updatePickupPointsFailed"));
    } else {
      showToast("success", t("transport.routePickupPoint.toast.updatePickupPointsSuccess"));
    }
    setIsSubmitting(false);
    handleCancel();
  };

  const isValidRoutePickupPointsData = useMemo(
    () =>
      Object.values(routePickupPoints).every((point) => {
        // skip deleted
        if (point.isDeleted === true) return true;

        // active points must have all fields
        return Boolean(point.monthly_fees && point.distance_km && point.pickup_time && point.pickup_point);
      }),
    [routePickupPoints]
  );

  if (!isRouteLoading && !route?.id && params.routeId !== "new") {
    return (
      <Loading title={t("transport.routePickupPoint.noRouteFound.title")} subtitle={t("transport.routePickupPoint.noRouteFound.subtitle")}>
        <Button onClick={() => deleteParams("routeId")}>{t("transport.routePickupPoint.noRouteFound.createRoute")}</Button>
      </Loading>
    );
  }
  if (isLoadingPickupPoints || (!route?.id && params.routeId !== "new")) return <Loading />;

  return (
    <Stack gap={2}>
      <IconButton className="!w-fit !p-0" onClick={handleCancel}>
        <Stack padding={1.25} borderRadius="50%" className="bg-blue-light text-[#4E99AD]">
          <IoMdArrowRoundBack size={20} />
        </Stack>
      </IconButton>
      <Card className="max-w-screen-2xl w-full mx-auto">
        <Stack padding={3} gap={2}>
          <CardHeader
            title={t("transport.routePickupPoint.headerTitle")}
            startIcon={<TbMapRoute size={28} className="bg-blue-100 text-[#4E99AD]"/>}
            subTitle={t("transport.routePickupPoint.headerSubtitle")}
          />
          <Divider />

          <Box gap={2} display="flex" flexDirection="column" ref={formRef}>
            <ResponsiveGrid
              gap={2}
              display="grid"
              alignItems="flex-end"
              containerName="route"
              gridTemplateColumns="1fr 1fr"
              conatinerQuery={{ 600: { gridTemplateColumns: "1fr" } }}
            >
              <FormInput
                required
                placeholder={t("transport.routePickupPoint.form.routeNamePlaceholder")}
                onValidationError={handleInputError("name")}
                limit={70}
                label={t("transport.routePickupPoint.form.route")}
                value={route?.name || ""}
                onChange={(value) => setRoute((route) => ({ ...(route || {}), name: String(value) }))}
              />
              <Stack className="actions" direction="row" gap={2} justifyContent="flex-end" alignItems="center">
                <Stack marginRight="auto" />
                <Button
                  variant="contained"
                  color="secondary"
                  disabled={isRouteSubmitting}
                  size="small"
                  onClick={handleCancel}
                >
                  {t("transport.routePickupPoint.form.cancel")}
                </Button>
                <Button
                  variant="contained"
                  color="primary"
                  size="small"
                  disabled={isRouteSubmitting || !isValidRouteData}
                  onClick={() => (route ? handleRouteSubmit(route) : null)}
                >
                  {isRouteSubmitting ? <CircularProgress size={18} color="inherit" className="mr-2" /> : <Fragment />}
                  {t(
                    params.routeId !== "new"
                      ? isRouteSubmitting
                        ? "transport.routePickupPoint.form.updating"
                        : "transport.routePickupPoint.form.update"
                      : isRouteSubmitting
                        ? "transport.routePickupPoint.form.saving"
                        : "transport.routePickupPoint.form.save"
                  )}
                </Button>
              </Stack>
            </ResponsiveGrid>

            <Divider />
            <Stack gap={2}>
              <Stack direction="row" gap={2} justifyContent="flex-end">
                <Button
                  variant="outlined"
                  color="primary"
                  size="small"
                  onClick={() => {
                    const newId = generateId();
                    setRoutePickupPoints((points) => ({
                      ...points,
                      [newId]: {
                        id: newId,
                        pickup_point: undefined,
                        distance_km: undefined,
                        pickup_time: undefined,
                        monthly_fees: undefined,
                        isNew: true
                      } as ExtendedPickupPointData
                    }));
                  }}
                >
                  <TbPlus size={18} className="mr-2" />
                  {t("transport.routePickupPoint.form.addPickupPoint")}
                </Button>
              </Stack>
              {Object.values(routePickupPoints).flatMap((point) =>
                point.isDeleted ? (
                  []
                ) : (
                  <Stack key={point.id} direction="row" gap={2} borderBottom="1px solid #e0e0e0" paddingBottom={2}>
                    <ResponsiveGrid
                      gap={2}
                      display="grid"
                      containerName="route-pickup-point"
                      gridTemplateColumns="repeat(auto-fit, minmax(200px, 1fr))"
                      conatinerQuery={{
                        420: { gridTemplateColumns: "1fr" },
                        860: { gridTemplateColumns: "repeat(2, calc(50% - 8px))" }
                      }}
                    >
                      <FormInput
                        type="autocomplete"
                        required
                        placeholder={t("transport.routePickupPoint.form.selectPickupPoint")}
                        onValidationError={handleInputError("pickup_point")}
                        label={t("transport.routePickupPoint.form.pickupPoint")}
                        options={pickupPoints.map((point) => ({ value: point.id || "", label: point.name }))}
                        value={point?.pickup_point || ""}
                        onChange={(value) =>
                          setRoutePickupPoints((points) => ({
                            ...points,
                            [point.id]: { ...(points[point.id] || {}), pickup_point: Number(value) }
                          }))
                        }
                      />
                      <FormInput
                        required
                        type="number"
                        placeholder={t("transport.routePickupPoint.form.distancePlaceholder")}
                        onValidationError={handleInputError("distance_km")}
                        limit={70}
                        decimal={1}
                        fillDecimal
                        label={t("transport.routePickupPoint.form.distance")}
                        options={[]}
                        value={point?.distance_km || ""}
                        slotProps={{
                          input: {
                            endAdornment: <InputAdornment position="end">km</InputAdornment>
                          }
                        }}
                        onChange={(value) =>
                          setRoutePickupPoints((points) => ({
                            ...points,
                            [point.id]: { ...(points[point.id] || {}), distance_km: parseFloat(value as string) }
                          }))
                        }
                      />
                      <FormInput
                        type="time"
                        required
                        placeholder={t("transport.routePickupPoint.form.pickupTimePlaceholder")}
                        onValidationError={handleInputError("pickup_time")}
                        limit={70}
                        label={t("transport.routePickupPoint.form.pickupTime")}
                        options={[]}
                        timeFormat="HH:mm:ss"
                        value={new Date(formatDate(new Date(), "dd-MM-yyyy ") + formatTime(point?.pickup_time)) || ""}
                        onChange={(value) =>
                          setRoutePickupPoints((points) => ({
                            ...points,
                            [point.id]: { ...(points[point.id] || {}), pickup_time: String(value) }
                          }))
                        }
                      />
                      <FormInput
                        type="number"
                        required
                        decimal={2}
                        fillDecimal
                        placeholder={t("transport.routePickupPoint.form.monthlyFeesPlaceholder")}
                        onValidationError={handleInputError("monthly_fees")}
                        limit={70}
                        label={t("transport.routePickupPoint.form.monthlyFees")}
                        options={[]}
                        value={point?.monthly_fees || ""}
                        slotProps={{
                          input: {
                            endAdornment: <InputAdornment position="end">{currencySymbol}</InputAdornment>
                          }
                        }}
                        onChange={(value) =>
                          setRoutePickupPoints((points) => ({
                            ...points,
                            [point.id]: { ...(points[point.id] || {}), monthly_fees: parseFloat(value as string) }
                          }))
                        }
                      />
                    </ResponsiveGrid>
                    <Tooltip title={t("transport.routePickupPoint.delete")}>
                      <Button
                        variant="text"
                        className="h-fit self-center !mt-4 !min-w-0 !p-[0.4rem]"
                        onClick={() => setDeleteModalOpen(point.id)}
                      >
                        <RiDeleteBin5Fill size={22} className={`${"text-gray-400 hover:text-red-700"}`} />
                      </Button>
                    </Tooltip>
                  </Stack>
                )
              )}
              <Stack direction="row" gap={2} justifyContent="flex-end">
                {/* <Button
                  color="secondary"
                  className="w-fit"
                  size="small"
                  onClick={() =>
                    setRoutePickupPoints(
                      (defaultValueRef.current.pickupPoints ?? {}) as Record<number | string, ExtendedPickupPointData>
                    )
                  }
                >
                  {t("Cancel")}
                </Button> */}
                <Button
                  className="w-fit"
                  size="small"
                  onClick={handlePickupPointsSubmit}
                  disabled={!isValidRoutePickupPointsData || isSubmitting || !route?.id}
                >
                  {isSubmitting ? <CircularProgress size={18} color="inherit" className="mr-2" /> : <Fragment />}
                  {t(isSubmitting ? "transport.routePickupPoint.form.updatingPickupPoints" : "transport.routePickupPoint.form.updatePickupPoints")}
                </Button>
              </Stack>
            </Stack>
            <PopConfirm
              isOpen={Boolean(deleteModalOpen)}
              onClose={() => setDeleteModalOpen(null)}
              onConfirm={handleDelete}
              title={t("transport.routePickupPoint.confirm.deleteTitle")}
              message={t("transport.routePickupPoint.confirm.deletePickupPointMessage")}
              confirmLabel={t("transport.routePickupPoint.confirm.confirm")}
              cancelLabel={t("transport.routePickupPoint.confirm.cancel")}
            />
          </Box>
        </Stack>
      </Card>
    </Stack>
  );
};
export default AddEditRoutePickupPoint;
