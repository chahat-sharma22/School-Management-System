"use client";
import React, { useState, useEffect } from "react";
import { Tabs, Tab, Box, Switch, TextField, InputAdornment, CircularProgress } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import { trytonApiCall } from "@/lib/utils";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { useTranslation } from "react-i18next";

type CVFieldsType = {
  last_name: boolean;
  gender: boolean;
  date_of_birth: boolean;
  category: boolean;
  religion: boolean;
  caste: boolean;
  mobile_number: boolean;
  email: boolean;
  student_photo: boolean;
  blood_group: boolean;
  height: boolean;
  weight: boolean;
  father_name: boolean;
  father_phone: boolean;
  father_occupation: boolean;
  father_photo: boolean;
  mother_name: boolean;
  mother_phone: boolean;
  mother_occupation: boolean;
  mother_photo: boolean;
  guardian_is: boolean;
  guardian_name: boolean;
  guardian_relation: boolean;
  guardian_email: boolean;
  guardian_photo: boolean;
  guardian_phone: boolean;
  guardian_occupation: boolean;
  guardian_address: boolean;
  guardian_address_is_current: boolean;
  permanent_address_is_current: boolean;
  national_id_number: boolean;
  local_id_number: boolean;
  personal_details: boolean;
  parent_guardian_detail: boolean;
  work_experience: boolean;
  education: boolean;
  technical_skills: boolean;
  reference: boolean;
  other_details: boolean;
  enable_download: boolean;
};

interface CVField {
  displayName: string;
  key: keyof CVFieldsType;
}

const CVSettings = () => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [settingsId, setSettingsId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [cvFields, setCvFields] = useState<CVFieldsType>({
    last_name: true,
    gender: true,
    date_of_birth: true,
    category: true,
    religion: true,
    caste: true,
    mobile_number: true,
    email: true,
    student_photo: true,
    blood_group: true,
    height: true,
    weight: true,
    father_name: true,
    father_phone: true,
    father_occupation: true,
    father_photo: true,
    mother_name: true,
    mother_phone: true,
    mother_occupation: true,
    mother_photo: true,
    guardian_is: true,
    guardian_name: true,
    guardian_relation: true,
    guardian_email: true,
    guardian_photo: true,
    guardian_phone: true,
    guardian_occupation: true,
    guardian_address: true,
    guardian_address_is_current: true,
    permanent_address_is_current: true,
    national_id_number: true,
    local_id_number: true,
    personal_details: true,
    parent_guardian_detail: true,
    work_experience: true,
    education: true,
    technical_skills: true,
    reference: true,
    other_details: true,
    enable_download: false
  });

  // Confirmation modal state
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [pendingField, setPendingField] = useState<keyof CVFieldsType | null>(null);
  const [pendingValue, setPendingValue] = useState<boolean>(false);

  const getTenantId = (): number => {
    if (typeof window === "undefined") return 0;
    return parseInt(localStorage.getItem("tenantIDs") ?? "0");
  };

  const tenantId = getTenantId();

  const saveSettings = async (field: keyof CVFieldsType, value: boolean) => {
    setSaving(true);
    try {
      const settingsData = {
        tenant: tenantId,
        [field]: value
      };

      let payload;
      let method;

      if (settingsId) {
        method = "model.school.cv.settings.write";
        payload = {
          jsonrpc: "2.0",
          method,
          params: [[settingsId], settingsData, {}]
        };
      } else {
        method = "model.school.cv.settings.create";
        payload = {
          jsonrpc: "2.0",
          method,
          params: [[{ tenant: tenantId, ...cvFields, [field]: value }], {}]
        };
      }

      const response = await trytonApiCall(payload);

      if (!settingsId && response && response.length > 0) {
        setSettingsId(response[0]);
      }

      toast.custom(
        (tItem) => (
          <Toast
            type="success"
            message={t("cvSettings.toast.saveSuccess")}
            subText={t(`cvSettings.fields.${field}`)}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ),
        { duration: 3000 }
      );
    } catch (error) {
      console.error("Error saving CV settings:", error);
      toast.custom(
        (tItem) => (
          <Toast
            type="error"
            message={t("cvSettings.toast.saveError")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ),
        { duration: 5000 }
      );

      // Revert on error
      setCvFields((prev) => ({
        ...prev,
        [field]: !value
      }));
    } finally {
      setSaving(false);
    }
  };

  const confirmToggle = () => {
    if (pendingField !== null) {
      setCvFields((prev) => ({
        ...prev,
        [pendingField]: pendingValue
      }));
      saveSettings(pendingField, pendingValue);
    }
    setConfirmModalOpen(false);
    setPendingField(null);
    setPendingValue(false);
  };

  const handleToggleChange = (field: keyof CVFieldsType) => (event: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = event.target.checked;

    setPendingField(field);
    setPendingValue(newValue);
    setConfirmModalOpen(true);
  };

  useEffect(() => {
    const fetchSettings = async () => {
      if (!settingsId) return;

      setLoading(true);
      try {
        const readPayload = {
          jsonrpc: "2.0",
          method: "model.school.cv.settings.read",
          params: [
            [settingsId],
            [
              "last_name", "gender", "date_of_birth", "category", "religion", "caste",
              "mobile_number", "email", "student_photo", "blood_group", "height", "weight",
              "father_name", "father_phone", "father_occupation", "father_photo",
              "mother_name", "mother_phone", "mother_occupation", "mother_photo",
              "guardian_is", "guardian_name", "guardian_relation", "guardian_email",
              "guardian_photo", "guardian_phone", "guardian_occupation", "guardian_address",
              "guardian_address_is_current", "permanent_address_is_current",
              "national_id_number", "local_id_number", "personal_details", "parent_guardian_detail",
              "work_experience", "education", "technical_skills", "reference", "other_details",
              "enable_download"
            ],
            {}
          ]
        };

        const response = await trytonApiCall(readPayload);

        if (response && response.length > 0) {
          const settings = response[0];
          const updatedFields = { ...cvFields };
          (Object.keys(updatedFields) as Array<keyof CVFieldsType>).forEach((key) => {
            if (settings[key] !== undefined) {
              updatedFields[key] = settings[key];
            }
          });
          setCvFields(updatedFields);
        }
      } catch (err) {
        console.error("Error fetching CV settings:", err);
      } finally {
        setLoading(false);
      }
    };

    if (settingsId) {
      fetchSettings();
    }
  }, [settingsId, t]);

  useEffect(() => {
    const fetchInitialSettings = async () => {
      setLoading(true);
      try {
        const searchPayload = {
          jsonrpc: "2.0",
          method: "model.school.cv.settings.search_read",
          params: [[["tenant", "=", tenantId]], 0, 1, null, ["id"], {}]
        };

        const response = await trytonApiCall(searchPayload);

        if (response && response.length > 0) {
          const settings = response[0];
          setSettingsId(settings.id);
        }
      } catch (err) {
        console.error("Error fetching initial CV settings:", err);
      } finally {
        setLoading(false);
      }
    };

    if (tenantId) {
      fetchInitialSettings();
    }
  }, [tenantId, t]);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(event.target.value);
  };

  const filteredFields = (fields: CVField[]) =>
    fields.filter((field) => t(`cvSettings.fields.${field.key}`).toLowerCase().includes(searchTerm.toLowerCase()));

  const cvFieldsList: CVField[] = [
    { displayName: t("cvSettings.fields.last_name"), key: "last_name" },
    { displayName: t("cvSettings.fields.gender"), key: "gender" },
    { displayName: t("cvSettings.fields.date_of_birth"), key: "date_of_birth" },
    { displayName: t("cvSettings.fields.category"), key: "category" },
    { displayName: t("cvSettings.fields.religion"), key: "religion" },
    { displayName: t("cvSettings.fields.caste"), key: "caste" },
    { displayName: t("cvSettings.fields.mobile_number"), key: "mobile_number" },
    { displayName: t("cvSettings.fields.email"), key: "email" },
    { displayName: t("cvSettings.fields.student_photo"), key: "student_photo" },
    { displayName: t("cvSettings.fields.blood_group"), key: "blood_group" },
    { displayName: t("cvSettings.fields.height"), key: "height" },
    { displayName: t("cvSettings.fields.weight"), key: "weight" },
    { displayName: t("cvSettings.fields.father_name"), key: "father_name" },
    { displayName: t("cvSettings.fields.father_phone"), key: "father_phone" },
    { displayName: t("cvSettings.fields.father_occupation"), key: "father_occupation" },
    { displayName: t("cvSettings.fields.father_photo"), key: "father_photo" },
    { displayName: t("cvSettings.fields.mother_name"), key: "mother_name" },
    { displayName: t("cvSettings.fields.mother_phone"), key: "mother_phone" },
    { displayName: t("cvSettings.fields.mother_occupation"), key: "mother_occupation" },
    { displayName: t("cvSettings.fields.mother_photo"), key: "mother_photo" },
    { displayName: t("cvSettings.fields.guardian_is"), key: "guardian_is" },
    { displayName: t("cvSettings.fields.guardian_name"), key: "guardian_name" },
    { displayName: t("cvSettings.fields.guardian_relation"), key: "guardian_relation" },
    { displayName: t("cvSettings.fields.guardian_email"), key: "guardian_email" },
    { displayName: t("cvSettings.fields.guardian_photo"), key: "guardian_photo" },
    { displayName: t("cvSettings.fields.guardian_phone"), key: "guardian_phone" },
    { displayName: t("cvSettings.fields.guardian_occupation"), key: "guardian_occupation" },
    { displayName: t("cvSettings.fields.guardian_address"), key: "guardian_address" },
    { displayName: t("cvSettings.fields.guardian_address_is_current"), key: "guardian_address_is_current" },
    { displayName: t("cvSettings.fields.permanent_address_is_current"), key: "permanent_address_is_current" },
    { displayName: t("cvSettings.fields.national_id_number"), key: "national_id_number" },
    { displayName: t("cvSettings.fields.local_id_number"), key: "local_id_number" },
    { displayName: t("cvSettings.fields.personal_details"), key: "personal_details" },
    { displayName: t("cvSettings.fields.parent_guardian_detail"), key: "parent_guardian_detail" }
  ];

  const cvOtherFieldsList: CVField[] = [
    { displayName: t("cvSettings.fields.work_experience"), key: "work_experience" },
    { displayName: t("cvSettings.fields.education"), key: "education" },
    { displayName: t("cvSettings.fields.technical_skills"), key: "technical_skills" },
    { displayName: t("cvSettings.fields.reference"), key: "reference" },
    { displayName: t("cvSettings.fields.other_details"), key: "other_details" }
  ];

  const studentPanelFields: CVField[] = [
    { displayName: t("cvSettings.fields.enable_download"), key: "enable_download" }
  ];

  const renderFieldList = (fields: CVField[]) => (
    <div className="space-y-4">
      {filteredFields(fields).map((field) => (
        <div
          key={field.key}
          className="flex items-center justify-between p-3 bg-white rounded-lg shadow-sm border border-gray-200"
        >
          <span className="text-sm font-medium text-gray-700">{field.displayName}</span>
          <div className="flex items-center gap-2">
            {saving && pendingField === field.key && <CircularProgress size={20} />}
            <Switch
              checked={cvFields[field.key]}
              onChange={handleToggleChange(field.key)}
              color="primary"
              disabled={saving}
            />
          </div>
        </div>
      ))}
    </div>
  );

  const enabledFieldsCount = Object.values(cvFields).filter(Boolean).length;
  const totalFieldsCount = Object.keys(cvFields).length;

  const actionText = pendingValue
    ? t("cvSettings.confirm.enableMessage")
    : t("cvSettings.confirm.disableMessage");

  return (
    <div className="mx-auto bg-gray-50 min-h-screen">
      <div className="bg-white rounded-lg shadow-lg">
        <div className="px-6 py-4 border-b border-gray-200">
          <h1 className="text-2xl font-bold text-gray-800">{t("cvSettings.title")}</h1>
          <p className="text-gray-600 mt-1">{t("cvSettings.subTitle")}</p>
        </div>

        <div className="border-b border-gray-200">
          <Tabs value={activeTab} onChange={handleTabChange} variant="fullWidth" className="bg-gray-50">
            <Tab label={t("cvSettings.tabs.cvFields")} className="font-semibold" />
            <Tab label={t("cvSettings.tabs.cvOtherFields")} className="font-semibold" />
            <Tab label={t("cvSettings.tabs.studentPanel")} className="font-semibold" />
          </Tabs>
        </div>

        <div className="p-6">
          <div className="mb-6">
            <TextField
              fullWidth
              placeholder={t("cvSettings.searchPlaceholder")}
              value={searchTerm}
              onChange={handleSearchChange}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon className="text-gray-400" />
                  </InputAdornment>
                )
              }}
              className="bg-white"
            />
          </div>

          {loading ? (
            <div className="flex justify-center py-10">
              <CircularProgress />
            </div>
          ) : (
            <div className="min-h-[400px]">
              {activeTab === 0 && (
                <div>
                  <div className="grid grid-cols-2 gap-2 mb-4 p-2 bg-gray-100 rounded-lg">
                    <span className="text-sm font-semibold text-gray-700">{t("cvSettings.header.name")}</span>
                    <span className="text-sm font-semibold text-gray-700 text-right">
                      {t("cvSettings.header.action")}
                    </span>
                  </div>
                  {renderFieldList(cvFieldsList)}
                </div>
              )}

              {activeTab === 1 && (
                <div>
                  <div className="grid grid-cols-2 gap-2 mb-4 p-2 bg-gray-100 rounded-lg">
                    <span className="text-sm font-semibold text-gray-700">{t("cvSettings.header.fieldName")}</span>
                    <span className="text-sm font-semibold text-gray-700 text-right">
                      {t("cvSettings.header.action")}
                    </span>
                  </div>
                  {renderFieldList(cvOtherFieldsList)}
                </div>
              )}

              {activeTab === 2 && (
                <div>
                  <div className="grid grid-cols-2 gap-2 mb-4 p-2 bg-gray-100 rounded-lg">
                    <span className="text-sm font-semibold text-gray-700">{t("cvSettings.header.setting")}</span>
                    <span className="text-sm font-semibold text-gray-700 text-right">
                      {t("cvSettings.header.status")}
                    </span>
                  </div>
                  {renderFieldList(studentPanelFields)}
                  <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <p
                      className="text-sm text-[#4E99AD]"
                      dangerouslySetInnerHTML={{ __html: t("cvSettings.enableDownloadNote") }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 rounded-b-lg">
          <div className="flex justify-between items-center">
            <div>
              <span className="text-sm text-gray-600">
                {t("cvSettings.footer.enabledCount", { count: enabledFieldsCount, total: totalFieldsCount })}
              </span>
              {settingsId && (
                <span className="text-sm text-green-600 ml-4">{t("cvSettings.footer.settingsLoaded")}</span>
              )}
            </div>
            <div className="text-sm text-gray-500">{t("cvSettings.footer.autoSave")}</div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        onConfirm={confirmToggle}
        type="save"
        title={pendingValue ? t("cvSettings.confirm.enableTitle") : t("cvSettings.confirm.disableTitle")}
        message={
          pendingField
            ? actionText.replace("{{field}}", t(`cvSettings.fields.${pendingField}`))
            : ""
        }
        confirmLabel={pendingValue ? t("cvSettings.confirm.enableButton") : t("cvSettings.confirm.disableButton")}
        cancelLabel={t("cvSettings.confirm.cancelButton")}
      />
    </div>
  );
};

export default CVSettings;