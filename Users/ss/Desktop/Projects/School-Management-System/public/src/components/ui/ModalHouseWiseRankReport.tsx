import React, { useState, useEffect } from "react";
import { trytonApiCall } from "@/lib/utils";
import { RiDeleteBin5Fill } from "react-icons/ri";
import toast from "react-hot-toast";
import Toast from "./Toast";
import { fetchClasses } from "@/lib/api/academics/classes";
import { fetchSections } from "@/lib/api/academics/sections";

interface StudentIncidentDetail {
  studentId: number;
  admissionNo: string;
  firstName: string;
  classId: number;
  sectionId: number;
  className: string;
  sectionName: string;
  houseName: string; // Added house name
  incidentId: number;
  incidentTitle: string;
  incidentDescription: string;
  incidentPoints: number;
  recordId: number;
}

interface ViewBehaviourReports {
  houseId: number;
  onSave?: () => void;
}

const ViewClassWiseRankReports: React.FC<ViewBehaviourReports> = ({
  houseId,
  onSave,
}) => {
  const [studentIncidents, setStudentIncidents] = useState<
    StudentIncidentDetail[]
  >([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [classes, setClasses] = useState<any[]>([]);
  const [allSections, setAllSections] = useState<any[]>([]);

  // Fetch classes and sections data
  useEffect(() => {
    async function fetchClassesAndSections() {
      try {
        const clsRes = await fetchClasses();
        setClasses(clsRes.result || clsRes);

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
      } catch (error) {
        console.error("Error fetching classes and sections:", error);
      }
    }
    fetchClassesAndSections();
  }, []);

  // Helper functions to resolve names from IDs
  const getClassName = (classId: number): string => {
    const foundClass = classes.find((c) => c.id === classId);
    return foundClass?.name || "Unknown Class";
  };

  const getSectionName = (sectionId: number): string => {
    const foundSection = allSections.find((s) => s.id === sectionId);
    return foundSection?.name || "Unknown Section";
  };

  const fetchStudentIncidents = async (houseId: number) => {
    const payload = {
      jsonrpc: "2.0",
      method: "model.school.student.incident.search_read",
      params: [
        [["student.house", "=", houseId]], // Fixed: Changed from class_ to house
        0,
        null,
        null,
        [
          "id",
          "student.id",
          "student.house.name", // House name field
          "student.admission_no",
          "student.first_name",
          "student.class_",
          "student.section",
          "incident_types.title",
          "incident_types.description",
          "incident_types.point",
          "incident_types.id",
        ],
        {},
      ],
    };
    return trytonApiCall(payload);
  };

  useEffect(() => {
    const loadStudentIncidents = async (houseId: number): Promise<void> => {
      // Don't fetch incidents until classes and sections are loaded
      if (classes.length === 0 || allSections.length === 0) {
        return;
      }

      try {
        setLoading(true);
        const response = await fetchStudentIncidents(houseId);

        if (response && Array.isArray(response)) {
          const detailedIncidents: StudentIncidentDetail[] = [];

          response.forEach((record: any) => {
            const studentData = record["student."];
            const incidentTypes = record["incident_types."] || [];
            incidentTypes.forEach((incident: any) => {
              detailedIncidents.push({
                studentId: studentData.id,
                admissionNo: studentData.admission_no,
                firstName: studentData.first_name,
                classId: studentData.class_,
                sectionId: studentData.section,
                className: getClassName(studentData.class_),
                sectionName: getSectionName(studentData.section),
                houseName: studentData["house."]["name"] || "Unknown House", // Extract house name
                incidentId: incident.id,
                incidentTitle: incident.title || "Unknown Incident",
                incidentDescription: incident.description || "",
                incidentPoints: incident.point || 0,
                recordId: record.id,
              });
            });
          });

          // Sort by student name first, then by incident
          detailedIncidents.sort((a, b) => {
            if (a.firstName !== b.firstName) {
              return a.firstName.localeCompare(b.firstName);
            }
            return a.incidentTitle.localeCompare(b.incidentTitle);
          });

          setStudentIncidents(detailedIncidents);
        } else {
          setStudentIncidents([]);
        }
        setError(null);
      } catch (err: any) {
        setError("Failed to load student incidents");
        console.error("Error fetching student incidents:", err);
      } finally {
        setLoading(false);
      }
    };

    if (houseId && classes.length > 0 && allSections.length > 0) {
      loadStudentIncidents(houseId);
    }
  }, [houseId, classes, allSections]);

  // Helper function to check if this is the first incident for this student
  const isFirstIncidentForStudent = (
    index: number,
    currentStudentId: number
  ) => {
    if (index === 0) return true;
    return studentIncidents[index - 1].studentId !== currentStudentId;
  };

  if (loading) {
    return <div className="text-center py-8">Loading student incidents...</div>;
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
              <th className="w-1/8 px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                Admission No
              </th>
              <th className="w-1/6 px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                Student Name
              </th>
              <th className="w-1/8 px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                House
              </th>
              <th className="w-1/6 px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                Class (Section)
              </th>
              <th className="w-1/4 px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                Assigned Incident
              </th>
              <th className="w-1/6 px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                Description
              </th>
              <th className="w-16 px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                Points
              </th>
            </tr>
          </thead>
          <tbody className="bg-white">
            {studentIncidents.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                  No incidents found for students in this house
                </td>
              </tr>
            ) : (
              studentIncidents.map((incident, index) => (
                <tr
                  key={`${incident.studentId}-${incident.incidentId}-${index}`}
                  className={`hover:bg-gray-50 ${
                    incident.incidentPoints < 0 ? "bg-red-50" : "bg-green-50"
                  } ${
                    isFirstIncidentForStudent(index, incident.studentId) &&
                    index > 0
                      ? "border-t-2 border-gray-300"
                      : ""
                  }`}
                >
                  {/* Admission No */}
                  <td className="px-3 py-4 text-sm text-gray-900 break-words">
                    {isFirstIncidentForStudent(index, incident.studentId)
                      ? incident.admissionNo
                      : ""}
                  </td>

                  {/* Student Name */}
                  <td className="px-3 py-4 text-sm font-medium text-gray-900 break-words">
                    {isFirstIncidentForStudent(index, incident.studentId)
                      ? incident.firstName
                      : ""}
                  </td>

                  {/* House Name */}
                  <td className="px-3 py-4 text-sm text-gray-900 break-words">
                    {isFirstIncidentForStudent(index, incident.studentId)
                      ? incident.houseName
                      : ""}
                  </td>

                  {/* Class (Section) */}
                  <td className="px-3 py-4 text-sm text-gray-900 break-words">
                    {isFirstIncidentForStudent(index, incident.studentId)
                      ? `${incident.className} (${incident.sectionName})`
                      : ""}
                  </td>

                  {/* Incident Title */}
                  <td className="px-3 py-4 text-sm text-gray-900 break-words">
                    <div title={incident.incidentTitle}>
                      {incident.incidentTitle}
                    </div>
                  </td>

                  {/* Description */}
                  <td className="px-3 py-4 text-sm text-gray-900 break-words">
                    <div title={incident.incidentDescription}>
                      {incident.incidentDescription}
                    </div>
                  </td>

                  {/* Points */}
                  <td className="px-2 py-4 text-sm text-gray-900">
                    <span
                      className={`px-2 py-1 rounded text-xs font-bold ${
                        incident.incidentPoints > 0
                          ? "bg-green-100 text-green-800"
                          : incident.incidentPoints < 0
                          ? "bg-red-100 text-red-800"
                          : "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {incident.incidentPoints > 0
                        ? `+${incident.incidentPoints}`
                        : incident.incidentPoints}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ViewClassWiseRankReports;
