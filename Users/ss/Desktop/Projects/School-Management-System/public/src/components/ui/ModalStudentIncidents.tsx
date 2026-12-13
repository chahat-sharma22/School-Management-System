import React, { useState, useEffect } from "react";
import { trytonApiCall } from "@/lib/utils";
import { RiDeleteBin5Fill } from "react-icons/ri";
import toast from "react-hot-toast";
import Toast from "./Toast";
import DeleteConfirmationModal from "./ConfirmModal";
import { useTranslation } from "react-i18next";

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
}

interface ViewAssignedIncidentsProps {
  studentId: number;
  onSave?: () => void;
}

const ViewAssignedIncidents: React.FC<ViewAssignedIncidentsProps> = ({
  studentId,
  onSave,
}) => {
  const { t } = useTranslation();
  const [incidents, setIncidents] = useState<StudentIncident[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState<boolean>(false);
  // State to store the incident to be deleted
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
    const payload = {
      jsonrpc: "2.0",
      method: "model.school.student.incident.search_read",
      params: [
        [["student", "=", id]],
        0,
        null,
        [["create_date", "DESC"]],
        [
          "id",
          "student",
          "date",
          "create_date",
          "incident_types.id",
          "incident_types.title",
          "incident_types.point",
          "incident_types.description",
          "incident_types.is_negative",
          "incident_types.active",
          "description",
          "tenant.name",
        ],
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
        console.log("Student incidents response:", response);

        if (response && response.result) {
          const transformedData: StudentIncident[] = [];

          response.result.forEach((incident: any) => {
            const incidentTypes = incident["incident_types."] || [];
            const formattedDate = formatDate(incident.date);

            incidentTypes.forEach((incidentType: any, index: number) => {
              transformedData.push({
                id: `${incident.id}-${incidentType.id}`,
                incidentTypeId: incidentType.id,
                title: incidentType.title || t("behaviourRecords.modalStudentIncidents.unknownIncident"),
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
                title: incidentType.title || t("behaviourRecords.modalStudentIncidents.unknownIncident"),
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
        }
        setError(null);
      } catch (err: any) {
        setError(t("behaviourRecords.modalStudentIncidents.error.loadFailed"));
        console.error("Error fetching student incidents:", err);
      } finally {
        setLoading(false);
      }
    };

    if (studentId) {
      loadStudentIncidents();
    }
  }, [studentId]);

  // Handler to open delete modal
  const handleDeleteClick = (
    incidentRecordId: number,
    incidentTypeId: number,
    id: string,
    incidentTitle: string
  ) => {
    // Store the incident details for deletion
    setIncidentToDelete({
      incidentRecordId,
      incidentTypeId,
      id,
      title: incidentTitle,
    });
    setDeleteModalOpen(true);
  };

  // Actual delete function - called when modal confirms deletion
  const handleDeleteConfirm = async () => {
    if (!incidentToDelete) return;

    try {
      const deletePayload = {
        jsonrpc: "2.0",
        method: "model.school.student.incident.remove_incident_type",
        params: [
          incidentToDelete.incidentRecordId,
          incidentToDelete.incidentTypeId,
          {},
        ],
      };

      const response = await trytonApiCall(deletePayload);

      if (response.success !== false) {
        setIncidents((prev) =>
          prev.filter((incident) => incident.id !== incidentToDelete.id)
        );

        toast.custom((toastId) => (
          <Toast
            type="success"
            message={t("behaviourRecords.modalStudentIncidents.toast.deleteSuccess")}
            subText={t("behaviourRecords.modalStudentIncidents.toast.deleteSuccessSubtext")}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));

        if (onSave) {
          onSave();
        }
      } else {
        throw new Error("Delete operation failed");
      }
    } catch (error) {
      console.error("Error deleting incident:", error);
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("behaviourRecords.modalStudentIncidents.toast.deleteFailed")}
          subText={t("behaviourRecords.modalStudentIncidents.toast.pleaseTryAgain")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      // Close modal and reset state
      setDeleteModalOpen(false);
      setIncidentToDelete(null);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-8">{t("behaviourRecords.modalStudentIncidents.loading")}</div>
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
                {t("behaviourRecords.modalStudentIncidents.table.title")}
              </th>
              <th className="w-20 px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                {t("behaviourRecords.modalStudentIncidents.table.point")}
              </th>
              <th className="w-24 px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                {t("behaviourRecords.modalStudentIncidents.table.date")}
              </th>
              <th className="w-1/3 px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                {t("behaviourRecords.modalStudentIncidents.table.description")}
              </th>
              <th className="w-1/6 px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                {t("behaviourRecords.modalStudentIncidents.table.assignBy")}
              </th>
              <th className="w-16 px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                {t("behaviourRecords.modalStudentIncidents.table.action")}
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {incidents.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  {t("behaviourRecords.modalStudentIncidents.noIncidents")}
                </td>
              </tr>
            ) : (
              incidents.map((incident) => (
                <tr
                  key={incident.id}
                  className={`hover:bg-gray-50 ${
                    incident.point < 0 ? "bg-red-50" : ""
                  }`}
                >
                  <td className="px-3 py-4 text-sm font-medium text-gray-900 truncate">
                    <div className="truncate" title={incident.title}>
                      {incident.title}
                    </div>
                  </td>
                  <td className="px-2 py-4 text-sm text-gray-900">
                    <span className={`px-2 py-1 rounded text-xs font-medium `}>
                      {incident.point > 0
                        ? `+${incident.point}`
                        : incident.point}
                    </span>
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
                  <td className="px-2 py-4 text-sm text-gray-900">
                    <button
                      onClick={() =>
                        handleDeleteClick(
                          incident.incidentRecordId,
                          incident.incidentTypeId,
                          incident.id,
                          incident.title
                        )
                      }
                      className="p-1 rounded hover:bg-red-50 transition-colors flex items-center justify-center"
                      title={t("behaviourRecords.modalStudentIncidents.deleteIncident")}
                    >
                      <RiDeleteBin5Fill
                        size={16}
                        className="text-red-500 hover:text-red-700 transition-colors"
                      />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={deleteModalOpen}
        onClose={() => {
          setDeleteModalOpen(false);
          setIncidentToDelete(null);
        }}
        onConfirm={handleDeleteConfirm}
        title={t("behaviourRecords.modalStudentIncidents.confirm.title")}
        message={t("behaviourRecords.modalStudentIncidents.confirm.message", { title: incidentToDelete?.title })}
        confirmLabel={t("behaviourRecords.modalStudentIncidents.confirm.confirmLabel")}
        cancelLabel={t("behaviourRecords.modalStudentIncidents.confirm.cancelLabel")}
        type="delete"
      />
    </div>
  );
};

export default ViewAssignedIncidents;
