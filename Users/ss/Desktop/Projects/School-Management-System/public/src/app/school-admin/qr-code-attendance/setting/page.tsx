/* eslint-disable max-len */
/* eslint-disable @typescript-eslint/explicit-function-return-type */
"use client";
import React, { useState, useEffect } from "react";
import { Settings, Camera, Save, Monitor, Smartphone } from "lucide-react";
import { trytonApiCall } from "@/lib/utils";
import Spinner from "@/components/ui/Spinner";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { useTranslation } from "react-i18next";

interface AttendanceSettings {
  id?: number;
  tenant: number;
  auto_attendance: boolean;
  select_camera: string; // "front" or "back"
}

const SettingsPage = () => {
  const [autoAttendance, setAutoAttendance] = useState(false);
  const [selectedCamera, setSelectedCamera] = useState("back"); // Default to "back" to match API
  const [isLoading, setIsLoading] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  const [isLoadingSettings, setIsLoadingSettings] = useState(true);
  const [existingSettingsId, setExistingSettingsId] = useState<number | null>(null);
  const actions = getModuleActions("QR Code Attendance", "Setting");  
  const { t } = useTranslation();

  const tenantId = parseInt(localStorage.getItem("tenantIDs") ?? "0");

  // Fetch settings from Tryton API
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setIsLoadingSettings(true);

        const readPayload = {
          jsonrpc: "2.0",
          method: "model.school.qr.attendance.settings.search_read",
          params: [
            [["tenant", "=", tenantId]],
            0, // offset
            null, // limit (null = no limit)
            null, // order
            ["id", "tenant", "auto_attendance", "select_camera"],
            {}
          ]
        };

        const response = (await trytonApiCall(readPayload)) as AttendanceSettings[];

        if (response && response.length > 0) {
          // Settings exist, populate the form
          const settings = response[0];
          setAutoAttendance(settings.auto_attendance || false);
          setSelectedCamera(settings.select_camera || "back");
          setExistingSettingsId(settings.id || null);
        } else {
          // No settings exist, use defaults
          setAutoAttendance(false);
          setSelectedCamera("back");
          setExistingSettingsId(null);
        }
      } catch (error) {
        console.error("Error fetching settings:", error);
        // Fallback to defaults on error
        setAutoAttendance(false);
        setSelectedCamera("back");
        setExistingSettingsId(null);
      } finally {
        setIsLoadingSettings(false);
      }
    };

    fetchSettings();
  }, [tenantId]);

  const handleSave = async () => {
    setIsLoading(true);
    setSaveStatus("");

    try {
      if (existingSettingsId) {
        // Update existing settings
        const updatePayload = {
          jsonrpc: "2.0",
          method: "model.school.qr.attendance.settings.write",
          id: 2,
          params: [
            [existingSettingsId], // record IDs to update
            {
              auto_attendance: autoAttendance,
              select_camera: selectedCamera
            },
            {}
          ]
        };

        await trytonApiCall(updatePayload);
      } else {
        // Create new settings
        const createPayload = {
          jsonrpc: "2.0",
          method: "model.school.qr.attendance.settings.create",
          id: 1,
          params: [
            [
              {
                tenant: tenantId,
                auto_attendance: autoAttendance,
                select_camera: selectedCamera
              }
            ],
            {}
          ]
        };

        const result = (await trytonApiCall(createPayload)) as number[];
        if (result && result.length > 0) {
          setExistingSettingsId(result[0]);
        }
      }

      setSaveStatus("success");
      setTimeout(() => setSaveStatus(""), 3000);
    } catch (error) {
      console.error("Error saving settings:", error);
      setSaveStatus("error");
      setTimeout(() => setSaveStatus(""), 3000);
    } finally {
      setIsLoading(false);
    }
  };

  const getCameraIcon = (cameraType: string) =>
    cameraType === "back" ? <Monitor className="w-4 h-4" /> : <Smartphone className="w-4 h-4" />;

  // Map frontend camera values to API values
  const handleCameraChange = (camera: string) => {
    // Map "primary" to "back" and "secondary" to "front" for API
    const apiCameraValue = camera === "primary" ? "back" : "front";
    setSelectedCamera(apiCameraValue);
  };

  // Map API camera values to frontend display values
  const getDisplayCameraValue = () => (selectedCamera === "back" ? "primary" : "secondary");

  if (isLoadingSettings) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={50} color="#4E99AD" />
      </div>
    );
  }

  return (
    <div className="p-2">
      <div className="mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center space-x-3">
            <div className="bg-[#4E99AD] p-2 rounded-lg">
              <Settings className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{t("qrAttendance.setting.headerTitle")}</h1>
              <p className="text-gray-600">{t("qrAttendance.setting.headerSubtitle")}</p>
            </div>
          </div>
        </div>

        {/* Settings Card */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          {/* Camera Selection */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-1">{t("qrAttendance.setting.cameraSectionTitle")}</h3>
                <p className="text-sm text-gray-600">{t("qrAttendance.setting.cameraSectionSubtitle")}</p>
              </div>
              <Camera className="w-5 h-5 text-gray-400" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <button
                onClick={() => handleCameraChange("primary")}
                className={`p-4 rounded-xl border-2 transition-all duration-200 text-left ${
                  getDisplayCameraValue() === "primary"
                    ? "border-[#4E99AD] bg-[#4E99AD]/10 text-[#4E99AD]"
                    : "border-gray-300 bg-white text-gray-600 hover:border-gray-400"
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div
                    className={`p-2 rounded-lg ${
                      getDisplayCameraValue() === "primary" ? "bg-[#4E99AD]/10" : "bg-gray-100"
                    }`}
                  >
                    <Monitor className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-medium">{t("qrAttendance.setting.primaryLabel")}</div>
                    <div className="text-sm opacity-70">{t("qrAttendance.setting.primaryHint")}</div>
                  </div>
                  <div className="ml-auto">
                    <div
                      className={`w-4 h-4 rounded-full border-2 ${
                        getDisplayCameraValue() === "primary" ? "bg-[#4E99AD] border-[#4E99AD]" : "border-gray-400"
                      }`}
                    />
                  </div>
                </div>
              </button>

              <button
                onClick={() => handleCameraChange("secondary")}
                className={`p-4 rounded-xl border-2 transition-all duration-200 text-left ${
                  getDisplayCameraValue() === "secondary"
                    ? "border-[#4E99AD] bg-[#4E99AD]/10 text-[#4E99AD]"
                    : "border-gray-300 bg-white text-gray-600 hover:border-gray-400"
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div
                    className={`p-2 rounded-lg ${
                      getDisplayCameraValue() === "secondary" ? "bg-[#4E99AD]/10" : "bg-gray-100"
                    }`}
                  >
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-medium">{t("qrAttendance.setting.secondaryLabel")}</div>
                    <div className="text-sm opacity-70">{t("qrAttendance.setting.secondaryHint")}</div>
                  </div>
                  <div className="ml-auto">
                    <div
                      className={`w-4 h-4 rounded-full border-2 ${
                        getDisplayCameraValue() === "secondary" ? "bg-[#4E99AD] border-[#4E99AD]" : "border-gray-400"
                      }`}
                    />
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex items-center justify-between pt-6 border-t border-gray-200">
            {actions?.includes("EDIT") && <button
              onClick={handleSave}
              disabled={isLoading}
              className="flex items-center space-x-2 px-6 py-3 bg-[#4E99AD] hover:bg-[#4E99AD]/80 disabled:bg-[#4E99AD]/50 text-white font-medium rounded-lg transition-colors duration-200"
            >
              <span>{isLoading ? t("qrAttendance.setting.saving") : t("qrAttendance.setting.save")}</span>
            </button>}
          </div>

          {/* Save Status */}
          {saveStatus && (
            <div
              className={`mt-4 p-3 rounded-lg ${
                saveStatus === "success"
                  ? "bg-green-50 border border-green-200 text-green-700"
                  : "bg-red-50 border border-red-200 text-red-700"
              }`}
            >
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${saveStatus === "success" ? "bg-green-500" : "bg-red-500"}`} />
                <span className="text-sm font-medium">
                  {saveStatus === "success"
                    ? t("qrAttendance.setting.saveSuccess")
                    : t("qrAttendance.setting.saveFailed")}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
