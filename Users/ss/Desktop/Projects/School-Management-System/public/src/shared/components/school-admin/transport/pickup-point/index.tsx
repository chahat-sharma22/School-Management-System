"use client";

// ===== Package Imports =====
import React, { useCallback, useEffect, useRef, useState } from "react";
import { debounce } from "lodash";

import { MdLocationPin } from "react-icons/md";
import { FaMapMarkerAlt } from "react-icons/fa";

// ===== MUI Imports =====
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";

// ===== Component Imports =====
import CustomTable from "@/shared/core/CustomTable";
import PopConfirm from "@/shared/core/PopConfirm";
import CardHeader from "@/shared/core/CardHeader";
import TableListActions from "@/shared/core/TableListActions";
import { showToast } from "@/shared/core/Toast";
import { useResolutionHook } from "@/shared/hooks/useResolution";
import { useTranslation } from "react-i18next";
import AddEditPickupPoint from "@/shared/components/school-admin/transport/pickup-point/AddEditPickupPoint";
import { MapModal } from "@/components/ui/MapModal";

// ===== Service Imports =====
import {
  countTransportPickupPoints,
  createTransportPickupPoint,
  readTransportPickupPoints,
  updateTransportPickupPoint,
  deleteTransportPickupPoint
} from "@/shared/services/transport";
import ExportMenu from "@/components/ui/ExportMenu";


// ===== Type Imports =====
import type { Column } from "@/shared/core/CustomTable";
import type { TransportPickupPointData } from "@/shared/services/transport";
import { Button, Tooltip } from "@mui/material";
import { insertIf } from "@/shared/lib/utils/helper";
import { getCurrentTenantId } from "@/lib/utils";

import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

export const defaultLocation: TransportPickupPointData = {
  id: 0,
  latitude: "",
  longitude: "",
  name: ""
};

export default function TransportPickupPoint(): React.ReactNode {
  // ===== Translation Hook =====
  const { t } = useTranslation();
  
  
  // ===== get action =====
  const actions = getModuleActions("Transport", "Pickup Point");

  // ===== Resolution Hook =====
  const { width } = useResolutionHook();

  const [pickupPoints, setPickupPoints] = useState<TransportPickupPointData[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const [total, setTotal] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const searchQueryRef = useRef("");
  searchQueryRef.current = searchQuery;
  const [deleteModalOpen, setDeleteModalOpen] = useState<number | null>(null);

  const [location, setLocation] = useState<TransportPickupPointData>(defaultLocation);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [mapModalOpen, setMapModalOpen] = useState<TransportPickupPointData | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  const handleSubmit = (): void => {
    if (!location.name) {
      showToast("error", t("transport.pickupPoint.toast.nameRequired"));
      return;
    }

    setIsSubmitting(true);
    const api = location?.id ? updateTransportPickupPoint : createTransportPickupPoint;
    api({
      name: location.name,
      ...(location?.id ? { id: location.id } : {}),
      latitude: location?.latitude?.toString() || null,
      longitude: location?.longitude?.toString() || null
    })
      .then(({ error, errorDetails }) => {
        if (error) {
          showToast(
            "error",
            t(errorDetails?.message || location?.id ? "transport.pickupPoint.toast.updateFailed" : "transport.pickupPoint.toast.createFailed")
          );
        } else {
          showToast("success", t(location?.id ? "transport.pickupPoint.toast.updateSuccess" : "transport.pickupPoint.toast.createSuccess"));

          getPickupPointsList([], (pagination.page - 1) * pagination.limit, pagination.limit);

          setLocation(defaultLocation);
        }
      })
      .finally(() => {
        setIsSubmitting(false);
      });
  };

  const handleCancel = (): void => {
    setLocation(defaultLocation);
  };

  const getPickupPointsList = useCallback((filter: any, offset: number, limit: number) => {
    setLoadingList(true);
    readTransportPickupPoints({
      filter,
      options: {
        offset,
        limit
      }
    })
      .then(async (res) => {
        const { data, error } = await countTransportPickupPoints({ filter });
        if (error) throw new Error("Failed to fetch pickup points");
        setTotal(data || 0);
        setPickupPoints(
          (res?.data?.map((item: any, index: number) => ({
            ...item,
            latitude: item.latitude?.decimal || "",
            longitude: item.longitude?.decimal || "",
            serialNo: offset + index + 1
          })) as TransportPickupPointData[]) || []
        );
      })
      .finally(() => {
        setLoadingList(false);
      });
  }, []);

  const handleDelete = async (): Promise<void> => {
    setIsDeleting(true);
    const { error } = await deleteTransportPickupPoint({
      id: deleteModalOpen as number
    });
    setDeleteModalOpen(null);
    if (error) {
      showToast("error", t("transport.pickupPoint.toast.deleteFailed"));
    } else {
      showToast("success", t("transport.pickupPoint.toast.deleteSuccess"));
      getPickupPointsList([], (pagination.page - 1) * pagination.limit, pagination.limit);
    }
    if (deleteModalOpen === location.id) setLocation(defaultLocation);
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
          ["tenant", "=", Number(tenantId)],
          [
            "OR",
            ["name", "ilike", `%${search}%`],
            ...insertIf(Number(search).toString() !== "NaN", [
              ["latitude", "=", `${search}`],
              ["longitude", "=", `${search}`]
            ])
          ]
        ]
      ]);
    }
    return filters;
  };

  useEffect(() => {
    getPickupPointsList(
      searchQueryRef.current
        ? [
            "AND",
            ["active", "=", true],
            [
              "OR",
              ["name", "ilike", `%${searchQueryRef.current}%`],
              ...insertIf(Number(searchQueryRef.current).toString() !== "NaN", [
                ["latitude", "=", `${searchQueryRef.current}`],
                ["longitude", "=", `${searchQueryRef.current}`]
              ])
            ]
          ]
        : [],
      (pagination.page - 1) * pagination.limit,
      pagination.limit
    );
  }, [getPickupPointsList, pagination]);

  const columns = [
    // {
    //   header: "S.No.",
    //   accessor: "serialNo",
    //   minWidth: "40px",
    //   align: "center",
    //   cell: (value: string): ReactNode => (
    //     <Typography fontWeight="500" fontSize="12px !important">
    //       {value}
    //     </Typography>
    //   )
    // },
    { header: t("transport.pickupPoint.table.pickupPoint"), accessor: "name", minWidth: "200px" },
    { header: t("transport.pickupPoint.table.latitude"), accessor: "latitude", minWidth: "150px" },
    { header: t("transport.pickupPoint.table.longitude"), accessor: "longitude", minWidth: "150px" },
    {
      header: t("transport.pickupPoint.table.action"),
      accessor: "action",
      minWidth: "150px",
      align: "center",
      cell: (_: unknown, row: TransportPickupPointData): React.ReactNode => (
        <TableListActions
          onEdit={actions?.includes("EDIT") ? () => setLocation(row) : undefined}
          onDelete={actions?.includes("DELETE") ? () => setDeleteModalOpen(row.id as number) : undefined}
          actions={
            <Tooltip title={t("transport.pickupPoint.viewLocation")}>
              <Button variant="text" sx={{ padding: 0.4, minWidth: 0 }} onClick={() => setMapModalOpen(row)}>
                <FaMapMarkerAlt size={22} className={`${"text-gray-400 hover:text-[#4E99AD]"}`} />
              </Button>
            </Tooltip>
          }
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
            title={t("transport.pickupPoint.headerTitle")}
            startIcon={<MdLocationPin size={28} className="bg-blue-100 text-[#4E99AD] "/>}
            subTitle={t("transport.pickupPoint.headerSubtitle")}
          />
          <Divider />
          <AddEditPickupPoint
            location={location}
            setLocation={(key, value) => setLocation((prevState) => ({ ...prevState, [key]: value }))}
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
            title={t("transport.pickupPoint.listTitle")}
            startIcon={<MdLocationPin size={28}className="bg-blue-100 text-[#4E99AD]"/>}
            subTitle={t("transport.pickupPoint.listSubtitle")}
            action={
              <div className="flex items-center justify-between w-full max-w-md">
                <TextField
                  sx={{ width: "200px" }}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("transport.pickupPoint.searchPlaceholder")}
                />
                <ExportMenu
                  model="school.transport.pickup.point"
                  userId={Number(localStorage.getItem("userId")) || 1}
                  fields={["name", "longitude", "latitude"]}
                  filters={buildExportFilters(searchQuery)}
                  options={["csv", "excel", "pdf", "print"]}
                  tableRef={tableRef}
                  disabled={loadingList || total === 0}
                />
              </div>
            }
          />
          <Divider />
          <div ref={tableRef} className="table-print-container">
            {actions?.includes("VIEW") && (
            <CustomTable
              columns={columns}
              data={pickupPoints as any}
              loading={loadingList}
              totalItems={total}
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
        title={t("transport.pickupPoint.confirm.deleteTitle")}
        message={t("transport.pickupPoint.confirm.deleteMessage")}
        confirmLabel={t("transport.pickupPoint.confirm.confirm")}
        cancelLabel={t("transport.pickupPoint.confirm.cancel")}
      />

      <MapModal
        isOpen={Boolean(mapModalOpen)}
        onClose={() => setMapModalOpen(null)}
        latitude={mapModalOpen?.latitude?.toString() || ""}
        longitude={mapModalOpen?.longitude?.toString() || ""}
        locationName={mapModalOpen?.name}
      />
    </Stack>
  );
}
