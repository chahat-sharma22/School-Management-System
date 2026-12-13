"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { MdOutlineAssignment } from "react-icons/md";

import { Card, Divider, Stack, TextField, Typography } from "@mui/material";
import { debounce } from "lodash";

import type { Column } from "@/shared/core/CustomTable";
import CustomTable from "@/shared/core/CustomTable";
import PopConfirm from "@/shared/core/PopConfirm";
import CardHeader from "@/shared/core/CardHeader";
import TableListActions from "@/shared/core/TableListActions";
import { showToast } from "@/shared/core/Toast";
import { useResolutionHook } from "@/shared/hooks/useResolution";
import { useTranslation } from "react-i18next";
import type { TransportAssignVehicleData, TransportRoutesData } from "@/shared/services/transport";
import {
  createTransportAssignVehicle,
  readTransportAssignVehicle,
  deleteTransportAssignVehicle,
  readTransportRoutes
} from "@/shared/services/transport";

import AddEditAssignVehicle from "./AddEditAssignVehicle";
import ExportMenu from "@/components/ui/ExportMenu";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";

interface TransportAssignVehicleDataWithVehicles {
  route: number;
  vehicles: number[];
}

export const defaultAssignVehicleData: TransportAssignVehicleDataWithVehicles = {
  route: 0,
  vehicles: []
};

export default function TransportAssignVehicle(): ReactNode {
  const { t } = useTranslation();
  const { width } = useResolutionHook();

  const [assignVehiclesList, setAssignVehiclesList] = useState<
    Record<string, Record<string, TransportAssignVehicleData>>
  >({});
  // const defaultAssignRouteDataWithVehicles = useRef<Record<string, Record<string, TransportAssignVehicleData>>>({});
  const [routes, setRoutes] = useState<Record<string, TransportRoutesData>>({});
  const [loadingList, setLoadingList] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const [total, setTotal] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const searchQueryRef = useRef("");
  searchQueryRef.current = searchQuery;
  const [deleteModalOpen, setDeleteModalOpen] = useState<number | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  const [assignVehicle, setAssignVehicle] = useState<TransportAssignVehicleDataWithVehicles>(defaultAssignVehicleData);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editOriginalRouteId, setEditOriginalRouteId] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const actions = getModuleActions("Transport", "Assign Vehicles");


  const handleSubmit = async (): Promise<void> => {
    if (!assignVehicle.route) return showToast("error", t("transport.assignVehicles.toast.routeRequired"));
    setIsSubmitting(true);

    const { vehicles, route } = assignVehicle;

    const existingForRoute = assignVehiclesList[`route-${route}`] || {};

    // CREATE: block if any assignments already exist for this route
    if (!isEditMode) {
      if (existingForRoute && Object.keys(existingForRoute).length > 0) {
        showToast("error", t("transport.assignVehicles.toast.recordExists"));
        setIsSubmitting(false);
        return;
      }
    }

    // EDIT: if route changed and new route already has assignments, block
    if (isEditMode && editOriginalRouteId && route !== editOriginalRouteId) {
      const existingForNewRoute = assignVehiclesList[`route-${route}`];
      if (existingForNewRoute && Object.keys(existingForNewRoute).length > 0) {
        showToast("error", t("transport.assignVehicles.toast.recordExists"));
        setIsSubmitting(false);
        return;
      }
    }

    // Compute diffs
    const sourceRouteId = isEditMode && editOriginalRouteId ? editOriginalRouteId : route;
    const existingForSourceRoute = assignVehiclesList[`route-${sourceRouteId}`] || {};

    const deleteVehicles = (
      isEditMode && editOriginalRouteId && route !== editOriginalRouteId
        ? // If route changed during edit, delete all from original route
          Object.values(existingForSourceRoute).map((item: any) => Number(item?.id))
        : // Otherwise, delete only removed vehicles
          Object.keys(existingForSourceRoute).flatMap((vehicle) =>
            !vehicles.includes(Number(vehicle)) ? [Number(existingForSourceRoute?.[vehicle]?.id)] : []
          )
    ) as number[];

    const createVehicles = vehicles.flatMap((vehicle) =>
      (assignVehiclesList[`route-${route}`] || {})?.[vehicle]?.id
        ? []
        : {
            route,
            vehicle
          }
    );

    let hasError: boolean = false;
    const data = await Promise.all(
      deleteVehicles.map(async (vehicle) => await deleteTransportAssignVehicle({ id: vehicle as unknown as number }))
    );
    hasError = data.some((item: any) => item.error) || false;
    if (createVehicles.length > 0) {
      const { error } = await createTransportAssignVehicle(createVehicles);
      hasError = error || false;
    }
    if (hasError) {
      showToast("error", t("transport.assignVehicles.toast.saveFailed"));
    } else {
      showToast("success", t("transport.assignVehicles.toast.saveSuccess"));
    }

    getAssignVehiclesList(
      searchQueryRef.current ? [["name", "ilike", `%${searchQueryRef.current}%`]] : [],
      (pagination.page - 1) * pagination.limit,
      pagination.limit
    );
    setAssignVehicle(defaultAssignVehicleData);
    setIsEditMode(false);
    setEditOriginalRouteId(null);
    setIsSubmitting(false);
  };

  const handleCancel = (): void => {
    setAssignVehicle(defaultAssignVehicleData);
    setIsEditMode(false);
    setEditOriginalRouteId(null);
  };

  const getAssignVehiclesList = useCallback(async (filter: any, offset: number, limit: number) => {
    setLoadingList(true);
    try {

      const {
        data: { data = [], total }
      } = await readTransportRoutes({ filter, options: { offset, limit } });

      setTotal(total || 0);

      setRoutes(
        data.reduce((acc: Record<string, TransportRoutesData>, curr: TransportRoutesData) => {
          acc[curr.id as string] = curr;
          return acc;
        }, {})
      );

      const assignVehicleData: Record<string, Record<string, TransportAssignVehicleData>> = {};
      await Promise.all(
        data.map(async (item: TransportRoutesData) => {
          try {
            const { data: vehicles } = await readTransportAssignVehicle({
              filter: [
                ["route", "=", item.id],
                ["is_deleted", "=", false]
              ],
              options: { limit: null }
            });
            if (item.id && vehicles.length > 0) {
              assignVehicleData["route-" + item.id] = vehicles.reduce(
                (acc: Record<string, TransportAssignVehicleData>, curr: TransportAssignVehicleData) => {
                  acc[curr.vehicle] = curr;
                  return acc;
                },
                {}
              );
            }
          } catch (err) {
            console.error(`Error fetching vehicles for route ${item.id}`, err);
          }
        })
      );

      setAssignVehiclesList(assignVehicleData);
    } catch (err) {
      console.error("Error fetching transport routes", err);
    } finally {
      setLoadingList(false);
    }
  }, []);

  const handleDelete = async (): Promise<void> => {
    setIsDeleting(true);
    const data = await Promise.all(
      Object.values(assignVehiclesList?.[`route-${deleteModalOpen}`])?.map((assignVehicle: any) =>
        deleteTransportAssignVehicle({ id: assignVehicle.id })
      )
    );
    if (assignVehicle.route === deleteModalOpen) {
      setAssignVehicle(defaultAssignVehicleData);
    }
    setDeleteModalOpen(null);
    if (data.some((item: any) => item.error)) {
      showToast("error", t("transport.assignVehicles.toast.deleteFailed"));
    } else {
      showToast("error", t("transport.assignVehicles.toast.deleteSuccess"));
      getAssignVehiclesList(
        searchQueryRef.current ? [["name", "ilike", `%${searchQueryRef.current}%`]] : [],
        (pagination.page - 1) * pagination.limit,
        pagination.limit
      );
    }
    setIsDeleting(false);
  };

  useEffect(() => {
    const handleSearchChange = debounce(() => {
      setPagination((prev) => JSON.parse(JSON.stringify({ ...prev, page: 1 })));
    }, 500);
    handleSearchChange();
    return (): void => {
      handleSearchChange.cancel();
    };
  }, [searchQuery]);

  useEffect(() => {
    getAssignVehiclesList(
      searchQueryRef.current ? [["name", "ilike", `%${searchQueryRef.current}%`]] : [],
      (pagination.page - 1) * pagination.limit,
      pagination.limit
    );
  }, [getAssignVehiclesList, pagination]);

  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;
    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)], ["is_deleted", "=", false]);
    } else {
      filters.push(["is_deleted", "=", false]);
    }
    if (search) {
      filters.push([
        "AND",
        [
          ["is_deleted", "=", false],
          [
            "OR",
            ["route.name", "ilike", `%${search}%`],
            ["vehicle.vehicle_number", "ilike", `%${search}%`],
          ]
        ]
      ]);
    }
    return filters;
  };

  const columns = [
    // {
    //   header: "S.No.",
    //   accessor: "serialNo",
    //   width: "10%",
    //   align: "center",
    //   cell: (value: string): ReactNode => (
    //     <Typography fontWeight="500" fontSize="14px !important">
    //       {value}
    //     </Typography>
    //   )
    // },
    {
      header: t("transport.assignVehicles.table.route"),
      accessor: "route",
      cell: (value: any): ReactNode => (
        <Typography fontWeight="500" fontSize="14px !important">
          {value?.name}
        </Typography>
      )
    },
    {
      header: t("transport.assignVehicles.table.vehicles"),
      accessor: "vehicles",
      cell: (value: any): ReactNode => (
        <Typography fontWeight="500" fontSize="14px !important">
          {value?.map((vehicle: any) => vehicle?.vehicle_number).join(", ")}
        </Typography>
      )
    },
    {
      header: t("transport.assignVehicles.table.action"),
      accessor: "action",
      minWidth: "80px",
      align: "center",
      cell: (_: unknown, row: any): ReactNode => (
        <TableListActions
          onEdit={actions?.includes("EDIT") ? () => {
            setAssignVehicle({
              route: row.route?.id,
              vehicles: row.vehicles?.map((vehicle: any) => vehicle?.id)
            } as unknown as TransportAssignVehicleDataWithVehicles);
            setIsEditMode(true);
            setEditOriginalRouteId(row.route?.id as number);
          } : undefined}
          onDelete={actions?.includes("DELETE") ? () => setDeleteModalOpen(row.route?.id as number) : undefined}
        />
      )
    }
  ] as Column[];

  return (
    <Stack className={width > 1000 ? "mx-4 my-3" : "mx-2 my-1"} gap={3}>
      <Card className="max-w-screen-2xl w-full mx-auto">
        {actions?.includes("ADD") && (
        <Stack padding={3} gap={2}>
          <CardHeader
            title={t("transport.assignVehicles.headerTitle")}
            startIcon={<MdOutlineAssignment size={28} className="bg-blue-100 text-[#4E99AD] "/>}
            subTitle={t("transport.assignVehicles.headerSubtitle")}
          />
          <Divider />

          <AddEditAssignVehicle
            assignVehicle={assignVehicle}
            setAssignVehicle={(key: string, value: string) =>
              setAssignVehicle((prevState) => ({ ...prevState, [key]: value }))
            }
            isSubmitting={isSubmitting}
            handleSubmit={handleSubmit}
            handleCancel={handleCancel}
          />
        </Stack>
        )}
      </Card>

      <Card className="max-w-screen-2xl w-full mx-auto">
        <Stack padding={3} gap={2}>
          <CardHeader
            title={t("transport.assignVehicles.listTitle")}
            startIcon={<MdOutlineAssignment size={28} className="bg-blue-100 text-[#4E99AD]"/>}
            subTitle={t("transport.assignVehicles.listSubtitle")}
            action={
              <Stack direction="row" gap={1} alignItems="center">
                <TextField
                  sx={{ width: "200px" }}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("transport.assignVehicles.searchPlaceholder")}
                />
                <ExportMenu
                  model="school.transport.vehicle.route"
                  userId={Number(localStorage.getItem("userId")) || 1}
                  fields={["route.name", "vehicle.vehicle_number"]}
                  filters={buildExportFilters(searchQuery)}
                  options={["csv", "excel", "pdf", "print"]}
                  tableRef={tableRef}
                  disabled={loadingList || Object.keys(assignVehiclesList).length === 0}
                />
              </Stack>
            }
          />
          <Divider />
          <div ref={tableRef} className="table-print-container">
            {actions?.includes("VIEW") && (
            <CustomTable
              columns={columns}
              data={
                Object.keys(assignVehiclesList)?.map((key) => ({
                  route: routes[key.split("-")[1]],
                  vehicles: Object.values(assignVehiclesList[key])?.map((vehicle: any) => vehicle?.["vehicle."])
                })) as any
              }
              loading={loadingList}
              // totalItems={total}
              totalItems={Object.keys(assignVehiclesList).length}
              pagination={pagination}
              onPaginationChange={setPagination}
            />
            )}
          </div>
        </Stack>
      </Card>

      <PopConfirm
        isOpen={Boolean(deleteModalOpen)}
        onClose={() => setDeleteModalOpen(null)}
        onConfirm={handleDelete}
        loading={isDeleting}
        title={t("transport.assignVehicles.confirm.deleteTitle")}
        message={t("transport.assignVehicles.confirm.deleteMessage")}
        confirmLabel={t("transport.assignVehicles.confirm.confirm")}
        cancelLabel={t("transport.assignVehicles.confirm.cancel")}
      />
    </Stack>
  );
}
