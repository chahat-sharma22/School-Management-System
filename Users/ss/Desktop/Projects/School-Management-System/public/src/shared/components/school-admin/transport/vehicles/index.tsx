"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { FaCar } from "react-icons/fa";

import { Button, Card, Divider, Stack, TextField } from "@mui/material";
import { debounce } from "lodash";

import type { Column } from "@/shared/core/CustomTable";
import CustomTable from "@/shared/core/CustomTable";
import PopConfirm from "@/shared/core/PopConfirm";
import CardHeader from "@/shared/core/CardHeader";
import TableListActions from "@/shared/core/TableListActions";
import { showToast } from "@/shared/core/Toast";
import { useResolutionHook } from "@/shared/hooks/useResolution";
import { useTranslation } from "react-i18next";
import { diffValues, fileToBase64 } from "@/shared/lib/utils/helper";
import type { TransportVehiclesData } from "@/shared/services/transport";
import {
  countTransportVehicles,
  createTransportVehicle,
  readTransportVehicles,
  updateTransportVehicle,
  deleteTransportVehicle
} from "@/shared/services/transport";

import AddEditVehicle from "./AddEditVehicle";
import ExportMenu from "@/components/ui/ExportMenu";
import { getCurrentTenantId } from "@/lib/utils";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

export const defaultVehicleata: TransportVehiclesData = {
  id: 0,
  vehicle_number: "",
  vehicle_model: "",
  vehicle_image_url: "",
  year_made: null,
  registration_number: "",
  chasis_number: "",
  max_seating_capacity: null,
  driver_name: "",
  driver_licence: "",
  driver_contact: "",
  notes: ""
};

export default function TransportVehicle(): ReactNode {
  const { t } = useTranslation();
  const { width } = useResolutionHook();
  const actions = getModuleActions("Transport", "Vehicles");


  const [addEditVehicle, setAddEditVehicle] = useState<boolean>(false);
  const [vehiclesList, setVehiclesList] = useState<Record<number, TransportVehiclesData>>({});
  const [loadingList, setLoadingList] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const [total, setTotal] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const searchQueryRef = useRef("");
  searchQueryRef.current = searchQuery;
  const [deleteModalOpen, setDeleteModalOpen] = useState<number | null>(null);
  const [vehicle, setVehicle] = useState<TransportVehiclesData>(defaultVehicleata);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const tableRef = useRef<HTMLDivElement>(null);

  const handleSubmit = async (): Promise<void> => {
    setIsSubmitting(true);
    const id = vehicle.id;
    const { changed, changedSettings } = diffValues({
      newValue: vehicle,
      originalValue: vehiclesList[vehicle.id as number],
      ignoreList: ["id", "active", "tenant", "serialNo"]
    });
    if (changed && "vehicle_image_url" in changedSettings) {
      changedSettings.vehicle_image_upload = changedSettings.vehicle_image_url
        ? await fileToBase64(changedSettings.vehicle_image_url as unknown as File)
        : "";
      changedSettings.vehicle_image_upload_filename =
        changedSettings.vehicle_image_url instanceof File
          ? changedSettings.vehicle_image_url.name
          : (changedSettings.vehicle_image_url as { filename: string })?.filename || "";
      delete changedSettings.vehicle_image_url;
      delete changedSettings.vehicle_image_filename;
    }
    const api = id ? updateTransportVehicle : createTransportVehicle;
    api({ id, ...changedSettings })
      .then(({ error, errorDetails }) => {
        if (error) {
          showToast("error", t(errorDetails?.message || vehicle?.id ? "transport.vehicles.toast.updateFailed" : "transport.vehicles.toast.createFailed"));
        } else {
          showToast("success", t(vehicle?.id ? "transport.vehicles.toast.updateSuccess" : "transport.vehicles.toast.createSuccess"));
          getVehiclesList([], (pagination.page - 1) * pagination.limit, pagination.limit);
          setVehicle(defaultVehicleata);
        }
      })
      .finally(() => {
        setIsSubmitting(false);
        setAddEditVehicle(false);
        getVehiclesList([], (pagination.page - 1) * pagination.limit, pagination.limit);
      });
  };

  const handleCancel = (): void => {
    setAddEditVehicle(false);
    setVehicle(defaultVehicleata);
  };

  const getVehiclesList = useCallback((filter: any, offset: number, limit: number) => {
    setLoadingList(true);
    readTransportVehicles({
      filter,
      options: {
        offset,
        limit
      }
    })
      .then(async (res) => {
        const { data, error } = await countTransportVehicles({ filter });
        if (error) throw new Error("Failed to fetch vehiclesList");
        setTotal(data || 0);
        setVehiclesList(
          (res?.data?.reduce(
            (acc: any, item: any, index: number) => ({
              ...acc,
              [item.id]: {
                ...item,
                serialNo: offset + index + 1
              }
            }),
            {}
          ) as Record<number, TransportVehiclesData>) || {}
        );
      })
      .finally(() => {
        setLoadingList(false);
      });
  }, []);

  const handleDelete = async (): Promise<void> => {
    setIsDeleting(true);
    const { error } = await deleteTransportVehicle({
      id: deleteModalOpen as number
    });
    setDeleteModalOpen(null);
    if (error) {
      showToast("error", t("transport.vehicles.toast.deleteFailed"));
    } else {
      showToast("error", t("transport.vehicles.toast.deleteSuccess"));
      getVehiclesList([], (pagination.page - 1) * pagination.limit, pagination.limit);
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
    getVehiclesList(
      searchQueryRef.current
        ? [
            "AND",
            ["active", "=", true],
            [
              "OR",
              ["vehicle_number", "ilike", `%${searchQueryRef.current}%`],
              ["vehicle_model", "ilike", `%${searchQueryRef.current}%`],
              ["chasis_number", "ilike", `%${searchQueryRef.current}%`]
            ]
          ]
        : [],
      (pagination.page - 1) * pagination.limit,
      pagination.limit
    );
  }, [getVehiclesList, pagination]);

  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;
    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)], ["active", "=", true]);
    }
    if (search) {
      filters.push([
        "AND",
        [
          ["active", "=", true],
          [
            "OR",
            ["vehicle_number", "ilike", `%${search}%`],
            ["vehicle_model", "ilike", `%${search}%`],
            ["chasis_number", "ilike", `%${search}%`]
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
    //   minWidth: "70px",
    //   align: "center",
    //   cell: (value: string): ReactNode => (
    //     <Typography fontWeight="500" fontSize="14px !important">
    //       {value}
    //     </Typography>
    //   )
    // },
    { header: t("transport.vehicles.table.vehicleNumber"), accessor: "vehicle_number", minWidth: "150px" },
    { header: t("transport.vehicles.table.vehicleModel"), accessor: "vehicle_model", minWidth: "150px" },
    { header: t("transport.vehicles.table.yearMade"), accessor: "year_made", minWidth: "110px" },
    { header: t("transport.vehicles.table.registrationNumber"), accessor: "registration_number", minWidth: "190px" },
    { header: t("transport.vehicles.table.chasisNumber"), accessor: "chasis_number", minWidth: "150px" },
    { header: t("transport.vehicles.table.maxSeatingCapacity"), accessor: "max_seating_capacity", minWidth: "200px" },
    { header: t("transport.vehicles.table.driverName"), accessor: "driver_name", minWidth: "150px" },
    { header: t("transport.vehicles.table.driverLicence"), accessor: "driver_licence", minWidth: "150px" },
    { header: t("transport.vehicles.table.driverContact"), accessor: "driver_contact", minWidth: "150px" },
    {
      header: t("transport.vehicles.table.action"),
      accessor: "action",
      minWidth: "100px",
      align: "center",
      cell: (_: unknown, row: TransportVehiclesData): ReactNode => (
        <TableListActions
          onEdit={ actions?.includes("EDIT") ? () => {
            setVehicle(row);
            setAddEditVehicle(true);
          } : undefined}
          onDelete={actions?.includes("DELETE") ? () => setDeleteModalOpen(row.id as number) : undefined}
        />
      )
    }
  ] as Column[];

  return (
    <Stack className={width > 1000 ? "mx-4 my-3" : "mx-2 my-1"} gap={3}>
      {addEditVehicle ? (
        <Card className="max-w-screen-2xl w-full mx-auto">
          <Stack padding={3} gap={2}>
            <CardHeader
              title={t(vehicle.id ? "transport.vehicles.editTitle" : "transport.vehicles.addTitle")}
              startIcon={<FaCar size={28} className="bg-blue-100 text-[#4E99AD]"/>}
              subTitle={t("transport.vehicles.headerSubtitle")}
            />
            <Divider />
            <AddEditVehicle
              vehicle={vehicle}
              setVehicle={(key: string, value: string | number) =>
                setVehicle((prevState) => ({ ...prevState, [key]: value }))
              }
              isSubmitting={isSubmitting}
              handleSubmit={handleSubmit}
              handleCancel={handleCancel}
            />
          </Stack>
        </Card>
      ) : (
        <Card className="max-w-screen-2xl w-full mx-auto">
          <Stack padding={3} gap={2}>
            <CardHeader
              title={t("transport.vehicles.listTitle")}
              startIcon={<FaCar size={28} className="bg-blue-100 text-[#4E99AD]"/>}
              subTitle={t("transport.vehicles.listSubtitle")}
              action={
                <Stack direction="row" gap={2}>
                  <div className="flex items-center justify-between w-full max-w-md gap-x-4">
                    <TextField
                      sx={{ width: "200px" }}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t("transport.vehicles.searchPlaceholder")}
                    />
                    {actions?.includes("ADD") && ( <Button size="small" onClick={() => setAddEditVehicle(true)}>
                        {t("transport.vehicles.addButton")}
                      </Button>
                    )}
                    <ExportMenu
                      model="school.transport.vehicle"
                      userId={Number(localStorage.getItem("userId")) || 1}
                      fields={[
                        "vehicle_number",
                        "vehicle_model",
                        "year_made",
                        "registration_number",
                        "chasis_number",
                        "max_seating_capacity",
                        "driver_name",
                        "driver_licence",
                        "driver_contact"
                      ]}
                      filters={buildExportFilters(searchQuery)}
                      options={["csv", "excel", "pdf", "print"]}
                      tableRef={tableRef}
                      disabled={loadingList || total === 0}
                    />
                  </div>
                </Stack>
              }
            />
            <Divider />
            {actions?.includes("VIEW") && (
            <div ref={tableRef} className="table-print-container">
              <CustomTable
                columns={columns}
                data={Object.values(vehiclesList) as any}
                loading={loadingList}
                totalItems={total}
                pagination={pagination}
                onPaginationChange={setPagination}
              />
            </div>
            )}
          </Stack>
        </Card>
      )}

      <PopConfirm
        isOpen={Boolean(deleteModalOpen)}
        onClose={() => setDeleteModalOpen(null)}
        onConfirm={handleDelete}
        loading={isDeleting}
        title={t("transport.vehicles.confirm.deleteTitle")}
        message={t("transport.vehicles.confirm.deleteMessage")}
        confirmLabel={t("transport.vehicles.confirm.confirm")}
        cancelLabel={t("transport.vehicles.confirm.cancel")}
      />
    </Stack>
  );
}
