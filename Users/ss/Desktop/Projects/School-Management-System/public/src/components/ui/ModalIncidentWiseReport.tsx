import React, { useState, useEffect } from "react";
import { trytonApiCall } from "@/lib/utils";
import { fetchClasses } from "@/lib/api/academics/classes";
import { fetchSections } from "@/lib/api/academics/sections";
import { RiDeleteBin5Fill } from "react-icons/ri";
import toast from "react-hot-toast";
import Toast from "./Toast";

interface StudentIncident {
  id: string;
  admission_number: number;
  className: string;
  studentName: string;
  date: string;
}

interface ViewIncidentWiseReports {
  studentId: number;
  onSave?: () => void;
}

const ViewIncidentWiseReports: React.FC<ViewIncidentWiseReports> = ({
  studentId,
  onSave,
}) => {
  const [incidents, setIncidents] = useState<StudentIncident[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [showModalOpen, setShowModalOpen] = useState<boolean>(false);

  // Class and Section data
  const [classes, setClasses] = useState<
    { id: number; name: string; sections: number[] }[]
  >([]);
  const [allSections, setAllSections] = useState<
    { id: number; name: string }[]
  >([]);

  // Add loading states for classes and sections
  const [classesLoading, setClassesLoading] = useState<boolean>(true);
  const [sectionsLoading, setSectionsLoading] = useState<boolean>(true);

  // Pagination state
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  const [incidentToDelete, setIncidentToDelete] = useState<{
    incidentRecordId: number;
    incidentTypeId: number;
    id: string;
    title: string;
  } | null>(null);

  // Fetch classes and sections data with proper loading states
  useEffect(() => {
    async function fetchClassesAndSections() {
      try {
        setClassesLoading(true);
        setSectionsLoading(true);

        // Fetch classes
        const clsRes = await fetchClasses();
        setClasses(clsRes.result || clsRes);
        setClassesLoading(false);

        // Fetch sections
        const secRes = await fetchSections();

        let sectionsData: any[] = [];
        if (secRes && typeof secRes === "object" && "sections" in secRes) {
          sectionsData = (secRes as { sections: any[] }).sections || [];
        } else if (secRes && typeof secRes === "object" && "result" in secRes) {
          const result = (secRes as { result: unknown }).result;
          sectionsData = Array.isArray(result) ? result : [];
        } else if (Array.isArray(secRes)) {
          sectionsData = secRes as any[];
        }
        setAllSections(sectionsData);
        setSectionsLoading(false);
      } catch (error) {
        console.error("Error fetching classes and sections:", error);
        setClassesLoading(false);
        setSectionsLoading(false);
      }
    }
    fetchClassesAndSections();
  }, []);

  // Helper functions to resolve names from IDs
  const getClassName = (classId: number): string => {
    if (!classId) return "Unknown Class";
    const foundClass = classes.find((c) => c.id === classId);
    return foundClass?.name || "Unknown Class";
  };

  const getSectionName = (sectionId: number): string => {
    if (!sectionId) return "Unknown Section";
    const foundSection = allSections.find((s) => s.id === sectionId);
    return foundSection?.name || "Unknown Section";
  };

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

  const fetchStudentIncidents = async (incidentTypeId: number) => {
    const payload = {
      jsonrpc: "2.0",
      method: "model.school.student.incident.search_read",
      params: [
        [["incident_types.id", "=", incidentTypeId]],
        0,
        null,
        [["date", "DESC"]],
        [
          "id",
          "student.admission_no",
          "student.class_",
          "student.section",
          "student.first_name",
          "student.last_name",
          "date",
        ],
        {},
      ],
    };

    return trytonApiCall(payload);
  };

  // Load student incidents only when classes and sections are ready
  useEffect(() => {
    const loadStudentIncidents = async (): Promise<void> => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetchStudentIncidents(studentId);

        if (response && Array.isArray(response)) {
          if (response.length === 0) {
            setIncidents([]);
          } else {
            const transformedData: StudentIncident[] = response.map(
              (incident: any, index: number) => {
                // Extract student information
                const admissionNo =
                  incident["student."]["admission_no"] || "N/A";
                const firstName = incident["student."]["first_name"] || "";
                const lastName = incident["student."]["last_name"] || "";
                const studentName = `${firstName} ${lastName}`.trim();

                // Get class and section IDs
                const classId = incident["student."]["class_"];
                const sectionId = incident["student."]["section"];

                // Resolve names using helper functions
                const className = getClassName(classId);
                const sectionName = getSectionName(sectionId);
                const fullClassName =
                  sectionName !== "Unknown Section"
                    ? `${className}(${sectionName})`
                    : className;

                return {
                  id: `${incident.id}-${index}`,
                  admission_number: admissionNo,
                  className: fullClassName,
                  studentName: studentName,
                  date: formatDate(incident.date),
                };
              }
            );

            setIncidents(transformedData);
          }
        } else {
          setIncidents([]);
        }
      } catch (err: any) {
        console.error("Error fetching student incidents:", err);
        setError("Failed to load student incidents");
        setIncidents([]);
      } finally {
        setLoading(false);
      }
    };

    // Only load incidents when we have studentId AND both classes and sections are loaded
    if (
      studentId &&
      !classesLoading &&
      !sectionsLoading &&
      classes.length >= 0 &&
      allSections.length >= 0
    ) {
      loadStudentIncidents();
    } else {
      console.log("Waiting for dependencies:", {
        studentId,
        classesLoading,
        sectionsLoading,
        classesCount: classes.length,
        sectionsCount: allSections.length,
      });
    }
  }, [studentId, classes, allSections]);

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

  if (loading || classesLoading || sectionsLoading) {
    return <div className="text-center py-8">Loading incident reports...</div>;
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
              <th className="w-1/4 px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                Admission Number
              </th>
              <th className="w-1/4 px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                Student Name
              </th>
              <th className="w-1/4 px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                Class(Section)
              </th>
              <th className="w-1/4 px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                Date
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {paginatedIncidents.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                  {loading
                    ? "Loading..."
                    : incidents.length === 0
                    ? "No students found for this incident type"
                    : "No incidents to display"}
                </td>
              </tr>
            ) : (
              paginatedIncidents.map((incident) => (
                <tr key={incident.id} className="hover:bg-gray-50">
                  <td className="px-3 py-4 text-sm font-medium text-gray-900 truncate">
                    <div
                      className="truncate"
                      title={incident.admission_number?.toString()}
                    >
                      {incident.admission_number}
                    </div>
                  </td>
                  <td className="px-2 py-4 text-sm text-gray-900 truncate">
                    <div className="truncate" title={incident.studentName}>
                      {incident.studentName}
                    </div>
                  </td>
                  <td className="px-2 py-4 text-sm text-gray-900 truncate">
                    <div className="truncate" title={incident.className}>
                      {incident.className}
                    </div>
                  </td>
                  <td className="px-2 py-4 text-sm text-gray-900 truncate">
                    <div className="truncate" title={incident.date}>
                      {incident.date}
                    </div>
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

export default ViewIncidentWiseReports;
