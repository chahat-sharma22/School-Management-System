import { trytonApiCall } from "@/lib/utils";

export const getTransportReport = async (
  classId: number | null,
  sectionId: number | null,
  routeId: number | null,
  pickupPointId: number | null,
  vehicleId: number | null,
  page: number | null,
  size: number | null,
  searchQuery: string | ""
) => {
  const offset = page && size ? (page - 1) * size : null;

  const body = {
    "method": "model.school.student.transport.reports.get_student_transport_report",
    "params": [
        classId,   // args[0] - class_id 
        sectionId,   // args[1] - section_id 
        routeId,   // args[2] - route_id 
        pickupPointId,   // args[3] - pickup_point_id 
        vehicleId,   // args[4] - vehicle_id 
        offset,   // args[5] - offset
        size ,  // args[6] - limit
        searchQuery,  // args[7] - search_query
        {}
    ],
    "id": 1
  };

  try {
    const response = await trytonApiCall(body);
    return response; // or return response.result if API wraps data in `result`
  } catch (error) {
    console.error("Error fetching transport student report:", error);
    throw error;
  }
};

export const getPickupPointsAndVehicleByRoute = async (routeId: number) => {
    const body = {
        "jsonrpc": "2.0",
        "method": "model.school.transport.route.search_read",
        "id": 3,
        "params": [
            [
            [  "id",
                "=",
                routeId]
            ],
            0,
            null,
            null,
            [
                "route_pickup_points.pickup_point.name",
                "vehicle_assignments.vehicle.vehicle_model"
            ],
            {}
        ]
    };

    try {
      const response = await trytonApiCall(body);
      return response; // or return response.result if API wraps data in `result`
    } catch (error) {
      console.error("Error fetching pickup points and vehicles by route:", error);
      throw error;
    }
}