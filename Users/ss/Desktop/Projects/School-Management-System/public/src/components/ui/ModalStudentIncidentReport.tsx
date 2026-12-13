import React, { useState, useEffect } from "react";
import { trytonApiCall } from "@/lib/utils";
import { RiDeleteBin5Fill } from "react-icons/ri";
import toast from "react-hot-toast";
import Toast from "./Toast";

interface StudentIncident {
  id: string;
  incidentTypeId: number;
  title: string;
  point: number;
  date: string;
  description: string;
  action?: string;
  assignedBy?: string;
  incidentRecordId: number;
  sessionRange: any;
}

interface ViewBehaviourReports {
  studentId: number;
  onSave?: () => void;
}

const ViewBehaviourReports: React.FC<ViewBehaviourReports> = ({
  studentId,
  onSave,
}) => {
  const [incidents, setIncidents] = useState<StudentIncident[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [showModalOpen, setShowModalOpen] = useState<boolean>(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  const [incidentToDelete, setIncidentToDelete] = useState<{
    incidentRecordId: number;
    incidentTypeId: number;
    id: string;
    title: string;
  } | null>(null);

  const formatDate = (dateObj: any): string => {
    if (!dateObj) return "";

    if (typeof dateObj === "string") return dateObj;

    if (
      dateObj &&
      typeof dateObj === "object" &&
      dateObj.year &&
      dateObj.month &&
      dateObj.day
    ) {
      const year = dateObj.year;
      const month = String(dateObj.month).padStart(2, "0");
      const day = String(dateObj.day).padStart(2, "0");
      return `${year}-${month}-${day}`;
    }

    return "";
  };

  const fetchStudentIncidents = async (id: number) => {
    const baseFields = [
      "id",
      "student",
      "date",
      "student.history_records.academic_year",
      "incident_types.id",
      "incident_types.title",
      "incident_types.point",
      "incident_types.description",
      "incident_types.is_negative",
      "incident_types.active",
      "description",
      "tenant.name",
    ];

    const payload = {
      jsonrpc: "2.0",
      method: "model.school.student.incident.search_read",
      params: [
        [["student", "=", id]],
        0,
        null,
        [["date", "DESC"]],
        baseFields,
        {},
      ],
    };

    return trytonApiCall(payload);
  };

  useEffect(() => {
    const loadStudentIncidents = async (): Promise<void> => {
      try {
        setLoading(true);
        const response = await fetchStudentIncidents(studentId);

        if (response && response.result) {
          const transformedData: StudentIncident[] = [];

          response.result.forEach((incident: any) => {
            const incidentTypes = incident["incident_types."] || [];
            const formattedDate = formatDate(incident.date);

            incidentTypes.forEach((incidentType: any, index: number) => {
              transformedData.push({
                id: `${incident.id}-${incidentType.id}`,
                incidentTypeId: incidentType.id,
                sessionRange:
                  incident["student."]["history_records."]["academic_year"],
                title: incidentType.title || "Unknown Incident",
                point: incidentType.point || 0,
                date: formattedDate,
                description: incidentType.description || "",
                action: "delete",
                incidentRecordId: incident.id,
                assignedBy: incident["tenant."]["name"],
              });
            });
          });

          setIncidents(transformedData);
        } else if (response && Array.isArray(response)) {
          const transformedData: StudentIncident[] = [];

          response.forEach((incident: any) => {
            const incidentTypes = incident["incident_types."] || [];
            const formattedDate = formatDate(incident.date);

            incidentTypes.forEach((incidentType: any) => {
              transformedData.push({
                id: `${incident.id}-${incidentType.id}`,
                incidentTypeId: incidentType.id,
                title: incidentType.title || "Unknown Incident",
                point: incidentType.point || 0,
                sessionRange:
                  incident["student."]["history_records."]["academic_year"],

                date: formattedDate,
                description: incidentType.description || "",
                action: "delete",
                incidentRecordId: incident.id,
                assignedBy: incident["tenant."]["name"],
              });
            });
          });

          setIncidents(transformedData);
        }
        setError(null);
      } catch (err: any) {
        setError("Failed to load student incidents");
        console.error("Error fetching student incidents:", err);
      } finally {
        setLoading(false);
      }
    };

    if (studentId) {
      loadStudentIncidents();
    }
  }, [studentId]);

  // Pagination calculations
  const totalItems = incidents.length;
  const totalPages = Math.ceil(totalItems / pageSize);
  const startItem =
    incidents.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  // Get paginated data
  const paginatedIncidents = incidents.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  // Pagination functions
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const getPageNumbers = () => {
    const maxPagesToShow = 5;
    const pages: (number | string)[] = [];
    const halfWindow = Math.floor(maxPagesToShow / 2);

    let startPage = Math.max(1, currentPage - halfWindow);
    const endPage = Math.min(totalPages, startPage + maxPagesToShow - 1);

    if (endPage - startPage + 1 < maxPagesToShow) {
      startPage = Math.max(1, endPage - maxPagesToShow + 1);
    }

    if (startPage > 1) {
      pages.push(1);
      if (startPage > 2) pages.push("...");
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    if (endPage < totalPages) {
      if (endPage < totalPages - 1) pages.push("...");
      pages.push(totalPages);
    }

    return pages;
  };

  if (loading) {
    return (
      <div className="text-center py-8">Loading assigned incidents...</div>
    );
  }

  if (error) {
    return <div className="text-center py-8 text-red-500">{error}</div>;
  }

  return (
    <div className="w-full p-4">
      <div>
        <table className="w-full bg-white border-gray-200 table-fixed">
          <thead className="bg-gray-50">
            <tr>
              <th className="w-1/5 px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                Title
              </th>
              <th className="w-20 px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                Point
              </th>
              <th className="w-20 px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                Session
              </th>
              <th className="w-24 px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                Date
              </th>
              <th className="w-1/3 px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                Description
              </th>
              <th className="w-1/6 px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                Assign By
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {paginatedIncidents.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                  No incidents assigned to this student
                </td>
              </tr>
            ) : (
              paginatedIncidents.map((incident) => (
                <tr
                  key={incident.id}
                  className={`hover:bg-gray-50 ${
                    incident.point < 0 ? "bg-red-50" : "bg-green-50"
                  }`}
                >
                  <td className="px-3 py-4 text-sm font-medium text-gray-900 truncate">
                    <div className="truncate" title={incident.title}>
                      {incident.title}
                    </div>
                  </td>
                  <td className="px-2 py-4 text-sm text-gray-900">
                    <span className={`px-2 py-1 rounded text-xs font-medium `}>
                      {incident.point}
                    </span>
                  </td>
                  <td className="px-3 py-4 text-sm font-medium text-gray-900 truncate">
                    <div className="truncate" title={incident.sessionRange}>
                      {incident.sessionRange}
                    </div>
                  </td>
                  <td className="px-2 py-4 text-sm text-gray-900 truncate">
                    {incident.date}
                  </td>
                  <td className="px-3 py-4 text-sm text-gray-900 break-words">
                    <div title={incident.description}>
                      {incident.description}
                    </div>
                  </td>

                  <td className="px-2 py-4 text-sm text-gray-900 truncate">
                    <div className="truncate">{incident?.assignedBy}</div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination Section */}
        {totalItems > 0 && (
          <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm text-gray-400 w-full border-t">
            <div className="flex items-center gap-4">
              <span>
                Showing {startItem}–{endItem} of {totalItems}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {currentPage > 1 && (
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage <= 1}
                  className="px-3 py-1 rounded bg-[#4E99AD] text-sm text-white hover:bg-[#4E99AD]/80 disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  Prev
                </button>
              )}

              {getPageNumbers().map((page, index) => (
                <button
                  key={`${page}-${index}`}
                  onClick={() =>
                    typeof page === "number" && handlePageChange(page)
                  }
                  disabled={page === "..."}
                  className={`px-3 py-1 rounded text-sm ${
                    page === currentPage
                      ? "bg-[#4E99AD] text-white"
                      : page === "..."
                      ? "text-gray-600 cursor-default bg-transparent"
                      : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                  }`}
                >
                  {page}
                </button>
              ))}

              {currentPage < totalPages && (
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                  className="px-3 py-1 rounded text-sm bg-[#4E99AD] text-white hover:bg-[#4E99AD]/80 disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ViewBehaviourReports;
