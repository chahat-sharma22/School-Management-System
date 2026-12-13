import type { Dayjs } from "dayjs";

import { formatDate, formatTime } from "@/shared/lib/utils/helper";
import type { ExtendedResponse } from "@/shared/services/http";
import { batchRequest, http } from "@/shared/services/http";

import { useTenantStore } from "@/lib/store/tenantStore";
import { injectTenantInFilters } from "../examination";

// === Tenant Id from tenantstore
const { getTenantId } = useTenantStore.getState();
const tenantId = getTenantId?.();

// ===== Fees Master =====
export interface TransportFeesMasterData {
  id?: number;
  ids?: number[];
  year: number;
  month: string;
  due_date: string | Dayjs | { year: number; month: number; day: number };
  fine_type: "none" | "percentage" | "fix_amount";
  fine_percentage?: string;
  fine_amount?: string;
  tenant?: number;
}

export async function readTransportFeesMasters({ year }: { year: number }): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: TransportFeesMasterData[];
}> {
  const { data } = await http.post("/", {
    method: "model.school.transport.fees.master.search_read",
    params: [
      [["tenant", "=", tenantId], ["year", "=", year]],
      0,
      null,
      null,
      [
        "month", //............. String: month name
        "due_date", //.......... Date: due date
        "fine_type", //......... String: fine type
        "fine_percentage", //... Decimal: fine percentage (null if not applicable)
        "fine_amount", //....... Decimal: fine amount (null if not applicable)
        "active", //............ Boolean: record status
        "tenant" //............. Integer: institution ID
      ],
      {}
    ]
  });
  return {
    ...data,
    data: data.data.map((data: any) => ({
      ...data,
      due_date: formatDate(data.due_date?.year + "-" + data.due_date?.month + "-" + data.due_date?.day),
      fine_percentage: data.fine_percentage?.decimal,
      fine_amount: data.fine_amount?.decimal
    }))
  } as {
    success: boolean;
    error: boolean;
    errorDetails: any;
    successDetails: any;
    data: TransportFeesMasterData[];
  };
}

export async function createTransportFeesMaster(payload: Partial<TransportFeesMasterData>[]): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: TransportFeesMasterData[];
}> {
  const tenantIdValue = Number(localStorage.getItem("tenantIDs")) || 0;

  const normalizedPayload: Partial<TransportFeesMasterData>[] = Array.isArray(payload)
    ? payload
    : Object.values(payload ?? {}) as Partial<TransportFeesMasterData>[];

  const payloadWithTenant = normalizedPayload
    .filter((item): item is Partial<TransportFeesMasterData> => !!item && typeof item === "object")
    .map((item) => ({
      ...item,
      tenant: Number(item.tenant ?? tenantIdValue) || tenantIdValue
    }));

  const { data } = await http.post("/", {
    method: "model.school.transport.fees.master.create",
    params: [payloadWithTenant, {}]
  });
  return data;
}

export async function updateTransportFeesMaster(payload: Partial<TransportFeesMasterData>): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: TransportFeesMasterData[];
}> {
  const { id, ids, ...updatedPayload } = payload;
  const { data } = await http.post("/", {
    method: "model.school.transport.fees.master.write",
    params: [[...(ids || [id])], updatedPayload, {}]
  });
  return data;
}

// ===== Pickup-Point =====

export interface TransportPickupPointData {
  name: string;
  latitude?: string | null;
  longitude?: string | null;
  tenant?: number;
  id?: number;
}

export async function readTransportPickupPoints({
  filter = [],
  options = {}
}: {
  filter?: any[];
  options?: {
    offset?: number | null;
    limit?: number | null;
    sort?: any[] | null;
    fields?: any[];
  };
}): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: TransportPickupPointData[];
}> {
  const { offset = 0, limit = 10, sort = [["create_date", "desc"]], fields } = options || {};
  const tenantInjectFilters = injectTenantInFilters(filter);
  const { data } = await http.post("/", {
    method: "model.school.transport.pickup.point.search_read",
    params: [tenantInjectFilters, offset, limit, sort, fields || ["name", "latitude", "longitude", "active", "tenant", "id"], {}]
  });
  return data;
}

export async function countTransportPickupPoints({ filter = [] }: { filter?: any[] }): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: number;
}> {
  const tenantInjectFilters = injectTenantInFilters(filter);
  const { data } = await http.post("/", {
    method: "model.school.transport.pickup.point.search_count",
    params: [tenantInjectFilters, {}]
  });
  return data;
}

export async function createTransportPickupPoint(payload: Partial<TransportPickupPointData>): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: TransportPickupPointData[];
}> {
  const { data } = await http.post("/", {
    method: "model.school.transport.pickup.point.create",
    params: [[{...payload, tenant: tenantId}], {}]
  });
  return data;
}

export async function updateTransportPickupPoint(payload: Partial<TransportPickupPointData>): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: TransportPickupPointData[];
}> {
  const { data } = await http.post("/", {
    method: "model.school.transport.pickup.point.write",
    params: [[payload.id], payload, {}]
  });
  return data;
}

export async function deleteTransportPickupPoint(payload: Partial<TransportPickupPointData>): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: TransportPickupPointData[];
}> {
  const { data } = await http.post("/", {
    method: "model.school.transport.pickup.point.write",
    params: [[payload.id], { active: false }, {}]
  });
  return data;
}

// ===== Routes =====
export interface TransportRoutesData {
  name?: string;
  tenant?: number;
  id?: number | string;
}

export async function readTransportRoutes({
  filter = [],
  options = {}
}: {
  filter?: any[];
  options?: {
    offset?: number;
    limit?: number | null;
    sort?: any[] | null;
    fields?: any[];
    hideTotal?: boolean;
  };
}): Promise<ExtendedResponse<{ data: TransportRoutesData[]; total: number }>> {
  const { offset = 0, limit = 10, sort = [["create_date", "desc"]], fields } = options || {};
  const tenantInjectFilters = injectTenantInFilters(filter);
  const [{ data, ...rest }, { data: total = 0 } = {}] = await batchRequest([
    {
      method: "model.school.transport.route.search_read",
      params: [tenantInjectFilters, offset, limit, sort, fields || ["name", "active", "tenant", "id"], {}]
    },
    ...(!options?.hideTotal
      ? [
          {
            method: "model.school.transport.route.search_count",
            params: [tenantInjectFilters, {}]
          }
        ]
      : [])
  ]); 
  return {
    ...rest,
    data: { total, data }
  };
}

export async function createTransportRoute(payload: Partial<TransportRoutesData>): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: TransportRoutesData[];
}> {
  const { data } = await http.post("/", {
    method: "model.school.transport.route.create",
    params: [[{...payload, tenant: tenantId}], {}]
  });
  return data;
}

export async function updateTransportRoute(payload: Partial<TransportRoutesData>): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: TransportRoutesData[];
}> {
  const { id, ...restPayload } = payload;
  const { data } = await http.post("/", {
    method: "model.school.transport.route.write",
    params: [[id], restPayload, {}]
  });
  return data;
}

export async function deleteTransportRoute(payload: Partial<TransportRoutesData>): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: TransportRoutesData[];
}> {
  const { data } = await http.post("/", {
    method: "model.school.transport.route.write",
    params: [[payload.id], { active: false }, {}]
  });
  return data;
}

// ===== Vehicles =====
export interface TransportVehiclesData {
  vehicle_number: string;
  vehicle_model: string;
  vehicle_image_url?: string;
  vehicle_image_upload?: string;
  vehicle_image_filename?: string;
  year_made: number | null;
  registration_number: string;
  chasis_number: string;
  max_seating_capacity: number | null;
  driver_name: string;
  driver_licence: string;
  driver_contact: string;
  notes?: string;
  tenant?: number;
  id?: number;
}

export async function readTransportVehicles({
  filter = [],
  options = {}
}: {
  filter?: any[];
  options?: {
    offset?: number | null;
    limit?: number | null;
    sort?: any[] | null;
    fields?: any[];
  };
}): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: TransportVehiclesData[];
}> {
  const { offset = 0, limit = 10, sort = [["create_date", "desc"]], fields } = options || {};
  const tenantInjectFilters = injectTenantInFilters(filter);
  const { data } = await http.post("/", {
    method: "model.school.transport.vehicle.search_read",
    params: [
      tenantInjectFilters,
      offset,
      limit,
      sort,
      fields || [
        "vehicle_number",
        "vehicle_model",
        "vehicle_image_url",
        "vehicle_image_filename",
        "year_made",
        "registration_number",
        "chasis_number",
        "max_seating_capacity",
        "driver_name",
        "driver_licence",
        "driver_contact",
        "active",
        "notes",
        "tenant",
        "id"
      ],
      {}
    ]
  });
  return data;
}

export async function countTransportVehicles({ filter = [] }: { filter?: any[] }): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: number;
}> {
  const tenantInjectFilters = injectTenantInFilters(filter);
  const { data } = await http.post("/", {
    method: "model.school.transport.vehicle.search_count",
    params: [tenantInjectFilters, {}]
  });
  return data;
}

export async function createTransportVehicle(payload: Partial<TransportVehiclesData>): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: TransportVehiclesData[];
}> {
  const { data } = await http.post("/", {
    method: "model.school.transport.vehicle.create",
    params: [[{...payload, tenant: tenantId}], {}]
  });
  return data;
}

export async function updateTransportVehicle(payload: Partial<TransportVehiclesData>): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: TransportVehiclesData[];
}> {
  const { id, ...updatedPayload } = payload;
  const { data } = await http.post("/", {
    method: "model.school.transport.vehicle.write",
    params: [[id], updatedPayload, {}]
  });
  return data;
}

export async function deleteTransportVehicle(payload: Partial<TransportVehiclesData>): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: TransportVehiclesData[];
}> {
  const { data } = await http.post("/", {
    method: "model.school.transport.vehicle.write",
    params: [[payload.id], { active: false }, {}]
  });
  return data;
}

// ===== Assign Vehicle =====
export interface TransportAssignVehicleData {
  route: number;
  vehicle: number;
  tenant?: number;
  active?: boolean;
  id?: number;
}

export async function readTransportAssignVehicle({
  filter = [],
  options = {}
}: {
  filter?: any[];
  options?: {
    offset?: number | null;
    limit?: number | null;
    sort?: any[] | null;
    fields?: any[];
  };
}): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: TransportAssignVehicleData[];
}> {
  const { offset = 0, limit = 10, sort = [["create_date", "desc"]], fields } = options || {};
  const tenantInjectFilters = injectTenantInFilters(filter);
  const { data } = await http.post("/", {
    method: "model.school.transport.vehicle.route.search_read",
    params: [
      tenantInjectFilters,
      offset,
      limit,
      sort,
      fields || [
        "route",
        "route.name",
        "active",
        "tenant",
        "id",
        "vehicle",
        "vehicle.vehicle_number",
        "vehicle.driver_name"
      ],
      {}
    ]
  });
  return data;
}

export async function countTransportAssignVehicle({ filter = [] }: { filter?: any[] }): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: number;
}> {
  const tenantInjectFilters = injectTenantInFilters(filter);
  const { data } = await http.post("/", {
    method: "model.school.transport.vehicle.route.search_count",
    params: [tenantInjectFilters, {}]
  });
  return data;
}

export async function createTransportAssignVehicle(payload: Partial<TransportAssignVehicleData[]>): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: TransportAssignVehicleData[];
}> {
  const route = payload["0"]?.route;
  const vehicle = payload["0"]?.vehicle;
  const { data } = await http.post("/", {
    method: "model.school.transport.vehicle.route.create",
    params: [[{
      route, 
      vehicle,
      tenant: tenantId
    }], {}]
  });
  return data;
}

export async function TransportAssignVehicle(
  payload: Partial<TransportAssignVehicleData> & { vehicles?: any }
): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: TransportAssignVehicleData[];
}> {
  const { data } = await http.post("/", {
    method: "model.school.transport.vehicle.route.write",
    params: [[payload.id], payload, {}]
  });
  return data;
}

export async function deleteTransportAssignVehicle(payload: Partial<TransportAssignVehicleData>): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: TransportAssignVehicleData[];
}> {
  const { data } = await http.post("/", {
    method: "model.school.transport.vehicle.route.write",
    params: [[payload.id], { is_deleted: true }, {}]
  });
  return data;
}

// ===== Route Pickup Point =====
export interface TransportRoutePickupPointData {
  id?: number;
  route?: number;
  pickup_point?: number;
  sequence?: number;
  distance_km?: number | string;
  pickup_time?: string;
  monthly_fees?: number | string;
  "pickup_point."?: TransportPickupPointData;
}

export async function readTransportRoutePickupPoint({
  filter = [],
  options = { hideTotal: true }
}: {
  filter?: any[];
  options?: {
    offset?: number;
    limit?: number | null;
    sort?: any[] | null;
    fields?: any[];
    hideTotal?: boolean;
  };
}): Promise<ExtendedResponse<{ data: Record<number, TransportRoutePickupPointData>; total: number }>> {
  const { offset = 0, limit = 10, sort = [["sequence", "asc"]], fields } = options || {};
  const tenantInjectFilters = injectTenantInFilters(filter);
  const [{ data: data, ...rest }, { data: total = 0 } = {}] = await batchRequest([
    {
      method: "model.school.transport.route.pickup.point.search_read",
      params: [
        tenantInjectFilters,
        offset,
        limit,
        sort,
        fields || [
          "pickup_point",
          "sequence",
          "distance_km",
          "pickup_time",
          "monthly_fees",
          "pickup_point.name",
          "is_deleted"
        ],
        {}
      ]
    },
    ...(!options?.hideTotal
      ? [
          {
            method: "model.school.transport.route.pickup.point.search_count",
            params: [tenantInjectFilters, {}]
          }
        ]
      : [])
  ]);

  return {
    ...rest,
    data: {
      total,
      data: data.reduce((acc: Record<number, Record<number, TransportRoutePickupPointData>>, item: any) => {
        const { hour, minute, second, microsecond } = item.pickup_time ?? {};
        acc[item.id] = {
          ...(acc[item.id] || {}),
          ...item,
          distance_km: item.distance_km?.decimal,
          monthly_fees: item.monthly_fees?.decimal,
          pickup_time: item.pickup_time ? formatTime(hour + ":" + minute + ":" + second + " " + microsecond) : null
        };
        return acc;
      }, {})
    }
  };
}

export async function createTransportRoutePickupPoint(payload: Partial<TransportRoutePickupPointData>): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: TransportRoutePickupPointData[];
}> {
  const { data } = await http.post("/", {
    method: "model.school.transport.route.pickup.point.create",
    params: [[{...payload, tenant: tenantId}], {}]
  });
  return data;
}

export async function updateTransportRoutePickupPoint(payload: Partial<TransportRoutePickupPointData>): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: TransportRoutePickupPointData[];
}> {
  const { data } = await http.post("/", {
    method: "model.school.transport.route.pickup.point.write",
    params: [[payload.id], payload, {}]
  });
  return data;
}

export async function deleteTransportRoutePickupPoint(payload: Partial<TransportRoutePickupPointData>): Promise<{
  success: boolean;
  error: boolean;
  errorDetails: any;
  successDetails: any;
  data: TransportRoutePickupPointData[];
}> {
  const { data } = await http.post("/", {
    method: "model.school.transport.route.pickup.point.write",
    params: [[payload.id], { is_deleted: true }, {}]
  });
  return data;
}

// ===== Student Transport Route Details =====

export interface StudentTransportRouteDetailsData {
  id?: number;
  name?: string;
  pickup_points?: any;
}

export async function getStudentTransportRouteDetails({
  filter = [],
  options = { hideTotal: true }
}: {
  filter?: any[];
  options?: {
    offset?: number;
    limit?: number | null;
    sort?: any[] | null;
    fields?: any[];
    hideTotal?: boolean;
  };
}): Promise<ExtendedResponse<{ data: StudentTransportRouteDetailsData[] }>> {
  const { offset = 0, limit = 1, sort, fields } = options || {};
  const tenantInjectFilters = injectTenantInFilters(filter);
  const { data } = await http.post("/", {
    method: "model.school.student.search_read",
    params: [
      tenantInjectFilters,
      offset,
      limit,
      sort,
      fields || [
        "pickup_point",
        "route_list",
        "route_list.route.name",
        "route_list.vehicle.vehicle_number",
        "route_list.vehicle.vehicle_model",
        "route_list.vehicle.year_made",
        "route_list.vehicle.vehicle_image_url",
        "route_list.vehicle.driver_name",
        "route_list.vehicle.driver_licence",
        "route_list.vehicle.driver_contact"
      ],
      {}
    ]
  });

  const studentData = data.data?.[0];
  const routeData = studentData?.["route_list."]?.["route."];
  const vehicleData = studentData?.["route_list."]?.["vehicle."];

  const {
    data: { data: pickupPointsData }
  } = await readTransportRoutePickupPoint({
    filter: [
      ["tenant", "=", tenantId],
      ["route", "=", routeData?.id],
      ["is_deleted", "=", false]
    ],
    options: {
      offset: 0,
      limit: null,
      sort: [["sequence", "asc"]],
      hideTotal: true
    }
  });
  return {
    ...data,
    data: {
      id: studentData.id,
      route: {
        id: routeData?.id,
        name: routeData?.name
      },
      vehicle: {
        id: vehicleData?.id,
        number: vehicleData?.vehicle_number,
        model: vehicleData?.vehicle_model,
        made: vehicleData?.year_made,
        image: vehicleData?.vehicle_image_url,
        driverName: vehicleData?.driver_name,
        driverLicence: vehicleData?.driver_licence,
        driverContact: vehicleData?.driver_contact
      },
      pickup_points: {
        current: 7,
        pickupPoints: Object.values(pickupPointsData)
      }
    }
  };
}
