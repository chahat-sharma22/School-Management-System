import React, { useState, useEffect } from "react";
import { fetchIncidentsOriginal } from "../../lib/api/behaviourModule/incidentDetails";
import { trytonApiCall } from "@/lib/utils";
import Toast from "./Toast";
import toast from "react-hot-toast";
import ConfirmModal from "./ConfirmModal";
import { useTranslation } from "react-i18next";
interface Incident {
  id: number;
  title: string;
  point: number;
  description: string;
  is_negative: boolean;
  tenant: number;
}

interface AssignIncidentProps {
  studentsId?: number;
  onClose?: () => void;
  onSave?: () => void;
}

const AssignIncident: React.FC<AssignIncidentProps> = ({
  studentsId,
  onClose,
  onSave,
}) => {
  const { t } = useTranslation();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedIncidents, setSelectedIncidents] = useState<number[]>([]);
  const [saving, setSaving] = useState<boolean>(false);
  const [addModalOpen, setAddModalOpen] = useState<boolean>(false);

  useEffect(() => {
    const loadIncidents = async (): Promise<void> => {
      try {
        setLoading(true);
        const response = await fetchIncidentsOriginal();

        if (response && response.result) {
          setIncidents(response.result);
        } else if (response && Array.isArray(response)) {
          setIncidents(response);
        }
        setError(null);
      } catch (err: any) {
        toast.custom((toastId) => (
          <Toast
            type="error"
            message={t("behaviourRecords.modalAllIncidents.toast.fetchFailed")}
            subText={t("behaviourRecords.modalAllIncidents.toast.fetchFailedSubtext")}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
        setError(t("behaviourRecords.modalAllIncidents.error.loadFailed"));
      } finally {
        setLoading(false);
      }
    };

    loadIncidents();
  }, []);

  const handleCheckboxChange = (incidentId: number): void => {
    setSelectedIncidents((prev) => {
      if (prev.includes(incidentId)) {
        return prev.filter((id) => id !== incidentId);
      } else {
        return [...prev, incidentId];
      }
    });
  };

  const handleSave = async (): Promise<void> => {
    if (selectedIncidents.length === 0) {
      toast.custom((toastId) => (
        <Toast
          type="warning"
          message={t("behaviourRecords.modalAllIncidents.toast.selectAtLeastOne")}
          subText={t("behaviourRecords.modalAllIncidents.toast.selectAtLeastOneSubtext")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      return;
    }
    setAddModalOpen(true);
    // Show confirmation toast with OK/Cancel buttons
  };

  // Separate function to handle the actual save after confirmation
  const handleConfirmedSave = async (toastId: string): Promise<void> => {
    // Dismiss the confirmation toast
    toast.dismiss(toastId);

    const payload = {
      jsonrpc: "2.0",
      method: "model.school.student.incident.create",
      params: [
        [
          {
            student: studentsId,
            incident_types: [["add", selectedIncidents]],
            date: new Date().toISOString().split("T")[0],
            description: "Incident assigned",
          },
        ],
        {},
      ],
    };

    try {
      setSaving(true);
      const response = await trytonApiCall(payload);

      // Show success toast
      toast.custom((toastId) => (
        <Toast
          type="success"
          message={t("behaviourRecords.modalAllIncidents.toast.assignSuccess")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));

      if (onSave) {
        onSave();
      } else if (onClose) {
        onClose();
      }
    } catch (error) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("behaviourRecords.modalAllIncidents.toast.assignFailed")}
          subText={t("behaviourRecords.modalAllIncidents.toast.pleaseTryAgain")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setSaving(false);
    }
  };
  if (loading) {
    return <div className="text-center py-8">{t("behaviourRecords.modalAllIncidents.loading")}</div>;
  }

  if (error) {
    return <div className="text-center py-8 text-red-500">{error}</div>;
  }

  return (
    <div className="flex flex-col h-full max-h-[80vh]">
      {/* Scrollable content area */}
      <div className="flex-1 overflow-y-auto">
        <div className="space-y-4 mb-6 pr-5">
          {incidents.map((incident: Incident) => (
            <div
              key={incident.id}
              className="flex items-start justify-between p-2 border-b border-gray-200 bg-gray-100"
            >
              {/* Left side - Title and Description */}
              <div className="flex-1 pr-6 max-w-[90%]">
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {incident.title}
                </h3>
                <p className="text-sm text-gray-600 break-words">
                  {incident.description}
                </p>
              </div>

              {/* Right side - Point and Checkbox */}
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium text-gray-700 whitespace-nowrap">
                  {incident.point}
                </span>
                <input
                  type="checkbox"
                  checked={selectedIncidents.includes(incident.id)}
                  onChange={() => handleCheckboxChange(incident.id)}
                  className="w-4 h-4 text-[#4E99AD] border-gray-300 rounded focus:ring-[#4E99AD]"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Fixed Save Button at bottom */}
      <div className="sticky bottom-0 bg-white border-t border-gray-200 p-4 shadow-lg">
        <div className="flex justify-center">
          <button
            onClick={handleSave}
            disabled={selectedIncidents.length === 0 || saving}
            className="px-6 py-2 bg-[#4E99AD] text-white rounded-md hover:bg-[#4E99AD]/80 disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            {saving ? t("behaviourRecords.modalAllIncidents.saving") : t("behaviourRecords.modalAllIncidents.save")}
          </button>
        </div>
      </div>

      <ConfirmModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onConfirm={() => handleConfirmedSave("")}
        type="save"
        title={t("behaviourRecords.modalAllIncidents.confirm.title")}
        message={t("behaviourRecords.modalAllIncidents.confirm.message")}
        confirmLabel={t("behaviourRecords.modalAllIncidents.confirm.confirmLabel")}
        cancelLabel={t("behaviourRecords.modalAllIncidents.confirm.cancelLabel")}
      />
    </div>
  );
};

export default AssignIncident;
