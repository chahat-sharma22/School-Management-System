"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { FaRoute } from "react-icons/fa6";
import { IoClose } from "react-icons/io5";
import { TbMapRoute } from "react-icons/tb";

import { useCurrencyStore } from "@/lib/store/currencyStore";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import type { DropResult } from "@hello-pangea/dnd";
import {
  Button,
  Card,
  CircularProgress,
  Divider,
  IconButton,
  Modal,
  Skeleton,
  Stack,
  TextField,
  Typography
} from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { debounce } from "lodash";

import type { Column } from "@/shared/core/CustomTable";
import CustomTable from "@/shared/core/CustomTable";
import PopConfirm from "@/shared/core/PopConfirm";
import CardHeader from "@/shared/core/CardHeader";
import TableListActions, { TableListActionButton } from "@/shared/core/TableListActions";
import { showToast } from "@/shared/core/Toast";
import { useResolutionHook } from "@/shared/hooks/useResolution";
import { useTranslation } from "react-i18next";
import { useUrl } from "@/shared/hooks/useUrl";
import { buildQueryParams, formatDate, formatTime } from "@/shared/lib/utils/helper";
import type { TransportRoutePickupPointData, TransportRoutesData } from "@/shared/services/transport";
import {
  readTransportRoutes,
  deleteTransportRoute,
  readTransportRoutePickupPoint,
  readTransportPickupPoints,
  updateTransportRoutePickupPoint,
  deleteTransportRoutePickupPoint
} from "@/shared/services/transport";

import AddEditRoutePickupPoint from "./AddEditRoutePickupPoint";
import { RiArrowUpDownLine } from "react-icons/ri";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import ExportMenu from "@/components/ui/ExportMenu";
import { getCurrentTenantId } from "@/lib/utils";

export default function TransportRoute(): ReactNode {
  const { t } = useTranslation();
  const { width } = useResolutionHook();
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  const actions = getModuleActions("Transport", "Route Pickup Point");
  const [routes, setRoutes] = useState<Record<number, TransportRoutesData>>({});
  const [routePickupPoints, setRoutePickupPoints] = useState<
    Record<number, Record<number, TransportRoutePickupPointData>>
  >({});
  const [loadingList, setLoadingList] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const [total, setTotal] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const searchQueryRef = useRef("");
  searchQueryRef.current = searchQuery;
  const { params, setParams } = useUrl();
  const tableRef = useRef<HTMLDivElement>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState<number | null>(null);

  const [orderOfRouteData, setOrderOfRouteData] = useState<any>(null);
  const [isOrderSaving, setIsOrderSaving] = useState(false);
  const handleDragEnd = (result: DropResult): void => {
    if (!result.destination || !orderOfRouteData?.pickupPoints) {
      return;
    }

    const items = Array.from(orderOfRouteData.pickupPoints);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    // Update sequence numbers after reordering
    const updatedItems = items.map((item: any, index: number) => ({
      ...item,
      sequence: index + 1
    }));

    setOrderOfRouteData({
      ...orderOfRouteData,
      pickupPoints: updatedItems
    });
  };

  const { data: { data: pickupPointsRes = [] } = {}, isLoading: isLoadingPickupPoints } = useQuery({
    queryKey: ["routePickupPoints"],
    queryFn: () => readTransportPickupPoints({ options: { limit: null } })
  });

  const pickupPoints = pickupPointsRes || [];

  const routePickupPointData = useMemo(
    () => ({
      route: routes?.[Number(params?.routeId)],
      pickupPoints: routePickupPoints?.[Number(params?.routeId)]
    }),
    [routes, routePickupPoints, params.routeId]
  );

  const [isDeleting, setIsDeleting] = useState(false);

  const getRoutesList = useCallback(
    (filter: any, offset: number, limit: number) => {
      if (params.routeId) return;
      setLoadingList(true);
      readTransportRoutes({
        filter,
        options: {
          offset,
          limit
        }
      })
        .then(async ({ data: { data, total }, error }) => {
          if (error) return;
          setTotal(total || 0);
          const routesData = data?.reduce((acc: Record<number, TransportRoutesData>, item: any) => {
            acc[item.id] = item;
            return acc;
          }, {}) as Record<number, TransportRoutesData>;
          setRoutes(routesData);
          Object.keys(routesData).forEach((routeId) => {
            readTransportRoutePickupPoint(
              buildQueryParams({
                andConditions: [
                  { field: "route", operator: "=", value: Number(routeId) },
                  { field: "is_deleted", operator: "=", value: false }
                ],
                options: { limit: null, sort: null, hideTotal: true }
              })
            ).then((res) => {
              setRoutePickupPoints((prev) => ({ ...prev, [Number(routeId)]: res.data.data }));
            });
          });
        })
        .finally(() => {
          setLoadingList(false);
        });
    },
    [params.routeId]
  );

  const handleDelete = async (): Promise<void> => {
    setIsDeleting(true);
    const { error } = await deleteTransportRoute({
      id: deleteModalOpen as number
    });
    const data = await Promise.all(
      Object.values(routePickupPoints?.[deleteModalOpen as number]).map((routePickupPoint: any) =>
        deleteTransportRoutePickupPoint({ id: routePickupPoint.id })
      )
    );
    const hasError = error || data.some((item: any) => item.error);
    setDeleteModalOpen(null);
    if (hasError) {
      showToast("error", t("transport.routePickupPoint.toast.deleteRouteFailed"));
    } else {
      showToast("success", t("transport.routePickupPoint.toast.deleteRouteSuccess"));
      getRoutesList([], (pagination.page - 1) * pagination.limit, pagination.limit);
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
    getRoutesList(
      searchQueryRef.current ? [["name", "ilike", `%${searchQueryRef.current}%`]] : [],
      (pagination.page - 1) * pagination.limit,
      pagination.limit
    );
  }, [getRoutesList, pagination]);

  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;
    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)]);
    }
    filters.push(["is_deleted", "=", false]);
    if (search) {
      filters.push([
        "AND",
        [
          ["is_deleted", "=", false],
          [
            "OR",
            ["route.name", "ilike", `%${search}%`],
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
    { header: t("transport.routePickupPoint.table.route"), accessor: "name", width: "150px", bodyClassName: "!align-top !font-semibold" },
    {
      header: t("transport.routePickupPoint.table.pickupPoint"),
      accessor: "id",
      minWidth: "200px",
      cell: (value: string): ReactNode => (
        <Stack gap={1}>
          {routePickupPoints?.[Number(value)] ? (
            Object.values(routePickupPoints?.[Number(value)]).length > 0 ? (
              Object.values(routePickupPoints?.[Number(value)])
                .sort((a, b) => (a?.sequence || 0) - (b?.sequence || 0))
                .map((item) => (
                  <Typography key={item.id} fontSize="14px !important">
                    {item?.sequence}. {item?.["pickup_point."]?.name}
                  </Typography>
                ))
            ) : (
              <Typography className="!font-semibold !text-gray-500">-</Typography>
            )
          ) : (
            Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} variant="rounded" height={20} />)
          )}
        </Stack>
      )
    },
    {
      header: (
        <Typography fontWeight="500" fontSize="12.4px !important" textAlign="right">
          {t("transport.routePickupPoint.table.monthlyFees", { currency: currencySymbol })}
        </Typography>
      ),
      accessor: "id",
      width: "152px",
      cell: (value: string): ReactNode => (
        <Stack gap={1}>
          {routePickupPoints?.[Number(value)] ? (
            Object.values(routePickupPoints?.[Number(value)]).length > 0 ? (
              Object.values(routePickupPoints?.[Number(value)])
                .sort((a, b) => (a?.sequence || 0) - (b?.sequence || 0)) 
                .map((item) => (
                  <Typography key={item.id} fontSize="14px !important" textAlign="right">
                    {item?.monthly_fees ? Number(item?.monthly_fees)?.toFixed(2) : "-"}
                  </Typography>
                ))
            ) : (
              <Typography className="!font-semibold !text-gray-500">-</Typography>
            )
          ) : (
            Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} variant="rounded" height={20} />)
          )}
        </Stack>
      )
    },
    {
      header: t("transport.routePickupPoint.table.distance"),
      accessor: "id",
      width: "150px",
      cell: (value: string): ReactNode => (
        <Stack gap={1}>
          {routePickupPoints?.[Number(value)] ? (
            Object.values(routePickupPoints?.[Number(value)]).length > 0 ? (
              Object.values(routePickupPoints?.[Number(value)])
                .sort((a, b) => (a?.sequence || 0) - (b?.sequence || 0)) 
                .map((item) => (
                  <Typography key={item.id} fontSize="14px !important">
                    {item?.distance_km}
                  </Typography>
                ))
            ) : (
              <Typography className="!font-semibold !text-gray-500">-</Typography>
            )
          ) : (
            Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} variant="rounded" height={18} />)
          )}
        </Stack>
      )
    },
    {
      header: t("transport.routePickupPoint.table.pickupTime"),
      accessor: "id",
      width: "150px",
      cell: (value: string): ReactNode => (
        <Stack gap={1}>
          {routePickupPoints?.[Number(value)] ? (
            Object.values(routePickupPoints?.[Number(value)]).length > 0 ? (
              Object.values(routePickupPoints?.[Number(value)])
                .sort((a, b) => (a?.sequence || 0) - (b?.sequence || 0)) 
                .map((item) => (
                  <Typography key={item.id} fontSize="14px !important">
                    {formatTime(formatDate(new Date(), "dd-MM-yyyy ") + item?.pickup_time, "hh:mm A")}
                  </Typography>
                ))
            ) : (
              <Typography className="!font-semibold !text-gray-500">-</Typography>
            )
          ) : (
            Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} variant="rounded" height={20} />)
          )}
        </Stack>
      )
    },
    {
      header: t("transport.routePickupPoint.table.action"),
      accessor: "action",
      minWidth: "136px",
      bodyClassName: "!align-top",
      align: "center",
      cell: (_: unknown, row: TransportRoutesData): ReactNode => (
        <TableListActions
          onEdit={actions?.includes("EDIT") ? () => setParams({ routeId: row.id as number }) : undefined}
          onDelete={actions?.includes("DELETE") ? () => setDeleteModalOpen(row.id as number) : undefined}
          actions={
            <TableListActionButton
              title={t("transport.routePickupPoint.reorder")}
              icon={<RiArrowUpDownLine color="#4688fd" size={22} />}
              onClick={() => {
                const routePickupPointsData = routePickupPoints?.[Number(row.id)];
                if (routePickupPointsData) {
                  const pickupPointsArray = Object.values(routePickupPointsData);
                  const sortedPickupPoints = pickupPointsArray.sort((a, b) => (a?.sequence || 0) - (b?.sequence || 0));
                  setOrderOfRouteData({ route: row.id, pickupPoints: sortedPickupPoints });
                }
              }}
            />
          }
        />
      )
    }
  ] as Column[];

  const handleSave = async (): Promise<void> => {
    setIsOrderSaving(true);
    await Promise.all(
      orderOfRouteData.pickupPoints.map(
        (point: any, index: number) =>
          updateTransportRoutePickupPoint({
            id: point.id,
            sequence: index + 1
          }) as Partial<TransportRoutePickupPointData>
      )
    );
    setOrderOfRouteData(null);
    showToast("success", t("transport.routePickupPoint.toast.orderUpdateSuccess"));
    setIsOrderSaving(false);
    getRoutesList(
      searchQueryRef.current ? [["name", "ilike", `%${searchQueryRef.current}%`]] : [],
      (pagination.page - 1) * pagination.limit,
      pagination.limit
    );
  };

  const routeId = useMemo(() => params.routeId, [params.routeId]);

  return (
    <Stack className={width > 1000 ? "mx-4 my-3" : "mx-2 my-1"} gap={3}>
      {routeId ? (
        <AddEditRoutePickupPoint
          pickupPoints={pickupPoints}
          isLoadingPickupPoints={isLoadingPickupPoints}
          routePickupPoint={routePickupPointData}
        />
      ) : (
        <Card className="max-w-screen-2xl w-full mx-auto">
          <Stack padding={3} gap={2}>
            <CardHeader
              title={t("transport.routePickupPoint.listTitle")}
              startIcon={<TbMapRoute size={28}className="bg-blue-100 text-[#4E99AD]"/>}
              subTitle={t("transport.routePickupPoint.listSubtitle")}
              action={
                <Stack direction="row" gap={1} alignItems="center">
                  <TextField
                    sx={{ width: "200px" }}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t("transport.routePickupPoint.searchPlaceholder")}
                  />
                  {actions?.includes("ADD") && (
                    <Button onClick={() => setParams({ routeId: "new" })}>{t("transport.routePickupPoint.add")}</Button>
                  )}
                  <ExportMenu
                    model="school.transport.route.pickup.point"
                    userId={Number(localStorage.getItem("userId")) || 1}
                    fields={["route.name", "pickup_point.name", "sequence", "distance_km", "pickup_time", "monthly_fees"]}
                    filters={buildExportFilters(searchQuery)}
                    options={["csv", "excel", "pdf", "print"]}
                    tableRef={tableRef}
                    disabled={loadingList || total === 0}
                  />
                </Stack>
              }
            />
            <Divider />
            <div ref={tableRef} className="table-print-container">
              <CustomTable
                columns={columns}
                data={Object.values(routes) as any}
                loading={loadingList}
                totalItems={total}
                pagination={pagination}
                onPaginationChange={setPagination}
              />
            </div>
          </Stack>
        </Card>
      )}
      <Modal open={Boolean(orderOfRouteData?.route)} onClose={() => setOrderOfRouteData(null)}>
        <Stack justifyContent="center" alignItems="center" height="100vh" width="100vw">
          <Card className="max-w-screen-lg w-full mx-auto">
            <Stack padding={3} gap={2}>
              <CardHeader
                title={t("transport.routePickupPoint.orderModal.title")}
                subTitle={t("transport.routePickupPoint.orderModal.subtitle")}
                startIcon={<FaRoute size={28} />}
                action={
                  <IconButton onClick={() => setOrderOfRouteData(null)}>
                    <IoClose size={24} />
                  </IconButton>
                }
              />
              <Divider />
              <Stack minHeight="60vh" gap={2} height="fit-content">
                <Stack direction="row" gap={2} width="100%" paddingX={1}>
                  <Stack width="80px">
                    <Typography variant="body1" fontWeight="500" textAlign="center">
                      {t("transport.routePickupPoint.orderModal.serialNo")}
                    </Typography>
                  </Stack>
                  <Stack width="calc(25% - 36px)">
                    <Typography variant="body1" fontWeight="500">
                      {t("transport.routePickupPoint.orderModal.pickupPoint")}
                    </Typography>
                  </Stack>
                  <Stack width="calc(25% - 36px)">
                    <Typography variant="body1" fontWeight="500">
                      {t("transport.routePickupPoint.orderModal.distance")}
                    </Typography>
                  </Stack>
                  <Stack width="calc(25% - 36px)">
                    <Typography variant="body1" fontWeight="500">
                      {t("transport.routePickupPoint.orderModal.pickupTime")}
                    </Typography>
                  </Stack>
                  <Stack width="calc(25% - 36px)">
                    <Typography textAlign="right" variant="body1" fontWeight="500">
                      {t("transport.routePickupPoint.orderModal.monthlyFees", { currency: currencySymbol })}
                    </Typography>
                  </Stack>
                </Stack>
                <DragDropContext onDragEnd={handleDragEnd}>
                  <Droppable droppableId="pickup-points">
                    {(provided) => {
                      if (!orderOfRouteData?.pickupPoints || orderOfRouteData.pickupPoints.length === 0) {
                        return (
                          <Stack ref={provided.innerRef} {...provided.droppableProps}>
                            <Typography>{t("transport.routePickupPoint.orderModal.noPickupPoints")}</Typography>
                            {provided.placeholder}
                          </Stack>
                        );
                      }

                      return (
                        <Stack ref={provided.innerRef} {...provided.droppableProps}>
                          {orderOfRouteData.pickupPoints.map((point: any, index: number) => (
                            <Draggable
                              key={point.id || `point-${index}`}
                              draggableId={String(point.id || `point-${index}`)}
                              index={index}
                            >
                              {(provided, snapshot) => (
                                <Stack
                                  ref={provided.innerRef}
                                  {...provided.draggableProps}
                                  {...provided.dragHandleProps}
                                  direction="row"
                                  gap={2}
                                  width="100%"
                                  borderTop="1px solid #e0e0e0"
                                  padding={2}
                                  sx={{
                                    backgroundColor: snapshot.isDragging ? "#f5f5f5" : "transparent",
                                    transition: "background-color 0.2s ease",
                                    cursor: "grab"
                                  }}
                                >
                                  <Stack width="80px" alignItems="center" justifyContent="center">
                                    <Typography variant="body1" fontWeight="500">
                                      {index + 1}
                                    </Typography>
                                  </Stack>
                                  <Stack width="calc(25% - 36px)">
                                    <Typography variant="body1" fontWeight="500">
                                      {point["pickup_point."]?.name || "Unknown"}
                                    </Typography>
                                  </Stack>
                                  <Stack width="calc(25% - 36px)">
                                    <Typography variant="body1" fontWeight="500">
                                      {point.distance_km || "-"}
                                    </Typography>
                                  </Stack>
                                  <Stack width="calc(25% - 36px)">
                                    <Typography variant="body1" fontWeight="500">
                                      {point.pickup_time ? formatTime(point.pickup_time, "hh:mm A") : "-"}
                                    </Typography>
                                  </Stack>
                                  <Stack width="calc(25% - 36px)">
                                    <Typography textAlign="right" variant="body1" fontWeight="500">
                                      {point.monthly_fees || "-"}
                                    </Typography>
                                  </Stack>
                                </Stack>
                              )}
                            </Draggable>
                          ))}
                          {provided.placeholder}
                        </Stack>
                      );
                    }}
                  </Droppable>
                </DragDropContext>
                <Stack direction="row" gap={2} marginTop="auto" justifyContent="flex-end">
                  <Button color="secondary" disabled={isOrderSaving} onClick={() => setOrderOfRouteData(null)}>
                    {t("transport.routePickupPoint.orderModal.cancel")}
                  </Button>
                  <Button onClick={handleSave} disabled={isOrderSaving}>
                    {isOrderSaving ? <CircularProgress size={18} color="inherit" className="mr-2" /> : <Fragment />}
                    {isOrderSaving ? t("transport.routePickupPoint.orderModal.saving") : t("transport.routePickupPoint.orderModal.save")}
                  </Button>
                </Stack>
              </Stack>
            </Stack>
          </Card>
        </Stack>
      </Modal>
      <PopConfirm
        isOpen={Boolean(deleteModalOpen)}
        onClose={() => setDeleteModalOpen(null)}
        onConfirm={handleDelete}
        loading={isDeleting}
        title={t("transport.routePickupPoint.confirm.deleteTitle")}
        message={t("transport.routePickupPoint.confirm.deleteRouteMessage")}
        confirmLabel={t("transport.routePickupPoint.confirm.confirm")}
        cancelLabel={t("transport.routePickupPoint.confirm.cancel")}
      />
    </Stack>
  );
}
