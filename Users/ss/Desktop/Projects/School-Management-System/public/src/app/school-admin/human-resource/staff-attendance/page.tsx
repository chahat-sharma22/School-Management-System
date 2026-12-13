"use client";
import React, { useState, useEffect } from "react";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import { listRoles } from "@/lib/api/human-resource/roles";
import { trytonApiCall } from '@/lib/utils';
import {
  createBatchStaffAttendance,
  listStaffAttendance,
  updateBatchStaffAttendance
} from "@/lib/api/human-resource/staff-attendance";
import { RiPoliceBadgeFill } from "react-icons/ri";
import { toast } from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";

const attendanceOptions = (t: any) => [
  { value: "present", label: t("humanResource.staffAttendance.status.present") },
  { value: "late", label: t("humanResource.staffAttendance.status.late") },
  { value: "absent", label: t("humanResource.staffAttendance.status.absent") },
  { value: "half day", label: t("humanResource.staffAttendance.status.halfDay") },
  { value: "holiday", label: t("humanResource.staffAttendance.status.holiday") },
  { value: "half day second shift", label: t("humanResource.staffAttendance.status.halfDaySecondShift") },
];

function getToday() {
  const today = new Date();
  return today.toISOString().split("T")[0];
}

export default function StaffAttendancePage() {
  const { t } = useTranslation();
  const [roles, setRoles] = useState<{ id: number; name: string }[]>([]);
  const [role, setRole] = useState("all");
  const [date, setDate] = useState(getToday());
  const [showList, setShowList] = useState(false);
  const [attendanceList, setAttendanceList] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [selectedAllStatus, setSelectedAllStatus] = useState<string>("");
  const actions = getModuleActions("Human Resource", "Staff Attendance");

  useEffect(() => {
    async function fetchRoles() {
      const res = await listRoles();
      let rolesArr = [];
      if (Array.isArray(res)) rolesArr = res;
      else if (res && res.result && Array.isArray(res.result))
        rolesArr = res.result;
      setRoles(rolesArr);
    }
    fetchRoles();
  }, []);

  const handleAttendanceChange = (
    index: number,
    field: string,
    value: string
  ) => {
    setAttendance((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleSetAllAttendance = (status: string) => {
  setAttendance((prev) => prev.map((a) => ({ ...a, attendance: status })));
  setSelectedAllStatus(status); 
};

  // Extract search logic into a reusable function
  const fetchStaffAttendance = async (searchRole?: string, searchDate?: string) => {
    const searchRoleValue = searchRole ?? role;
    const searchDateValue = searchDate ?? date;

    async function getStaffWithAttendance(
      role: string,
      date: string,
      sessionId?: number | null
    ) {
      const tenantId = getCurrentTenantId();

      if (!tenantId) {
        console.error("❌ Tenant ID not found.");
        throw new Error("Tenant ID missing");
      }

      const body = {
        jsonrpc: "2.0",
        method: "model.school.staff.get_with_attendance",
        id: Date.now(),
        params: [
          role !== "all" ? Number(role) : null,
          date,
          Number(tenantId),
          sessionId ?? null, // ✅ handles both undefined or null
          {},
        ],
      };

      return trytonApiCall(body);
    }

    try {
      const sessionId = localStorage.getItem("session_id");
      const res = await getStaffWithAttendance(searchRoleValue, searchDateValue, sessionId ? Number(sessionId) : null);

      const result = Array.isArray(res?.result)
        ? res.result
        : Array.isArray(res)
        ? res
        : [];

      if (result.length === 0) {
        toast.custom((toastInstance) => (
          <Toast
            type="error"
            message={t("humanResource.staffAttendance.toast.noStaffFound")}
            onClose={() => toast.dismiss(toastInstance.id)}
          />
        ));
        setAttendanceList([]);
        setShowList(false);
        return;
      }

      const processedList = result.map((record: any) => ({
        id: record.id, // real staff record id (numeric)
        staff_code: record.staff_id || "", // human-readable staff code (string)
        name: `${record.first_name || ""} ${record.last_name || ""}`.trim() || "Unknown",
        role: record.role || null,
        date: searchDateValue,
        // Handle null values from API - convert to empty string
        entry_time: record.attendance?.entry_time ?? "",
        exit_time: record.attendance?.exit_time ?? "",
        note: record.attendance?.note ?? "",
        attendance: record.attendance || {},
      }));

      // 📊 Logging: Show which records have empty vs existing attendance
      // Empty attendance = {} (object with no keys or no id)
      // Existing attendance = object with id field → UPDATE
      const recordsWithEmptyAttendance = processedList.filter(
        (r: any) => !r.attendance || Object.keys(r.attendance || {}).length === 0 || !r.attendance.id
      );
      const recordsWithExistingAttendance = processedList.filter(
        (r: any) => r.attendance && r.attendance.id
      );

      setAttendanceList(processedList);

      setAttendance(
        processedList.map((r: any) => ({
          staffID: r.id,
          attendance: r.attendance?.status || "",
          // Handle null values - convert to empty string for time inputs
          entryTime: r.entry_time ?? "",
          exitTime: r.exit_time ?? "",
          note: r.note ?? "",
        }))
      );
      setSelectedAllStatus("");
      setShowList(true);
    } catch (error) {
      console.error(error);
      toast.error(t("humanResource.staffAttendance.toast.loadFailed"));
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetchStaffAttendance();
  };
  const isTimeDisabled = (status: string) => {
  return status === "absent" || status === "holiday";
};


  const isAllFilled = attendance.every(
    (a) => a.attendance && a.entryTime && a.exitTime
  );

  function fixTimeFormat(time: string): string | null {
    if (!time || time.trim() === "") return null;
    // If time is in HH:mm format (5 characters), convert to HH:mm:ss
    if (time.length === 5 && time.includes(":")) {
      return `${time}:00`;
    }
    // If already in HH:mm:ss format, return as is
    if (time.length === 8 && time.match(/^\d{2}:\d{2}:\d{2}$/)) {
      return time;
    }
    // Return as is if format is unexpected
    return time;
  }

 const handleSave = async () => {
  // Get session and tenant IDs
  const sessionId = localStorage.getItem("session_id");
  const tenantId = getCurrentTenantId();

  if (!tenantId) {
    toast.custom((toastInstance) => (
      <Toast
        type="error"
        message={t("humanResource.staffAttendance.toast.tenantIdNotFound")}
        onClose={() => toast.dismiss(toastInstance.id)}
      />
    ));
    return;
  }

  // Separate records into create and update arrays
  const recordsToCreate: Array<{
    staff: number;
    date: string;
    status: string;
    note: string;
    source: string;
    entry_time: string | null;
    exit_time: string | null;
    session: number | null;
    tenant: number;
  }> = [];

  // Array of [attendance_id, updates] pairs for batch update
  const recordsToUpdate: Array<[number, Record<string, unknown>]> = [];

  // Process each record - only include records with attendance status
  for (let i = 0; i < attendanceList.length; i++) {
    const record = attendanceList[i];
    const a = attendance[i];

    // Skip records without attendance status
    if (!a.attendance) {
      continue;
    }

    // Check if attendance record already exists by checking for attendance.id
    // Empty attendance = {} (object with no keys or no id) → CREATE
    // Existing attendance = object with id field → UPDATE
    const hasExistingAttendance = record.attendance && record.attendance.id;

    if (hasExistingAttendance) {
      // Record has existing attendance - prepare for batch update
      const attendanceId = record.attendance.id;
      const updatePayload: Record<string, unknown> = {};

      // Include all fields that can be updated
      updatePayload.status = a.attendance;
      
      // Clear time fields if status is "absent" or "holiday"
      if (a.attendance === "absent" || a.attendance === "holiday") {
        updatePayload.entry_time = null;
        updatePayload.exit_time = null;
      } else {
        // Include time fields if status allows them - send null if empty
        updatePayload.entry_time = fixTimeFormat(a.entryTime || "");
        updatePayload.exit_time = fixTimeFormat(a.exitTime || "");
      }
      // Always include note (even if empty, to allow clearing)
      updatePayload.note = a.note !== undefined ? (a.note || "") : "";
      updatePayload.source = "manual";

      // Add to update array as [attendance_id, updates] pair
      recordsToUpdate.push([attendanceId, updatePayload]);
    } else {
      // Record has empty attendance - mark for create
      // Clear time fields if status is "absent" or "holiday" - send null if empty
      const entryTime = (a.attendance === "absent" || a.attendance === "holiday") 
        ? null 
        : fixTimeFormat(a.entryTime || "");
      const exitTime = (a.attendance === "absent" || a.attendance === "holiday") 
        ? null 
        : fixTimeFormat(a.exitTime || "");

      recordsToCreate.push({
        staff: record.id,
        date,
        status: a.attendance,
        note: a.note || "",
        source: "manual",
        entry_time: entryTime,
        exit_time: exitTime,
        session: sessionId ? Number(sessionId) : null,
        tenant: tenantId,
      });
    }
  }

  // Track API call results
  let createSuccess = false;
  let createError = false;
  let updateSuccess = false;
  let updateError = false;

  // Batch create all records in a single API call
  if (recordsToCreate.length > 0) {
    try {
      await createBatchStaffAttendance(recordsToCreate);
      createSuccess = true;
    } catch (error) {
      console.error("❌ Batch create API error:", error);
      createError = true;
    }
  }

  // Batch update all records in a single API call
  if (recordsToUpdate.length > 0) {
    try {
      await updateBatchStaffAttendance(recordsToUpdate);
      updateSuccess = true;
    } catch (error) {
      console.error("❌ Batch update API error:", error);
      updateError = true;
    }
  }

  // Determine toast message based on results
  let toastType: "success" | "error" = "success";
  let toastMessage = "";

  // Both operations attempted
  if (recordsToCreate.length > 0 && recordsToUpdate.length > 0) {
    if (createError && updateError) {
      toastType = "error";
      toastMessage = t("humanResource.staffAttendance.toast.saveErrorBoth");
    } else if (createError) {
      toastType = "error";
      toastMessage = t("humanResource.staffAttendance.toast.createErrorUpdateSuccess");
    } else if (updateError) {
      toastType = "error";
      toastMessage = t("humanResource.staffAttendance.toast.createSuccessUpdateError");
    } else {
      toastType = "success";
      toastMessage = t("humanResource.staffAttendance.toast.saveSuccessBoth", {
        createCount: recordsToCreate.length,
        updateCount: recordsToUpdate.length,
      });
    }
  }
  // Only create operation
  else if (recordsToCreate.length > 0) {
    if (createError) {
      toastType = "error";
      toastMessage = t("humanResource.staffAttendance.toast.createError");
    } else {
      toastType = "success";
      toastMessage = t("humanResource.staffAttendance.toast.createSuccess", {
        count: recordsToCreate.length,
      });
    }
  }
  // Only update operation
  else if (recordsToUpdate.length > 0) {
    if (updateError) {
      toastType = "error";
      toastMessage = t("humanResource.staffAttendance.toast.updateError");
    } else {
      toastType = "success";
      toastMessage = t("humanResource.staffAttendance.toast.updateSuccess", {
        count: recordsToUpdate.length,
      });
    }
  }
  // No operations
  else {
    toastMessage = t("humanResource.staffAttendance.toast.noRecords");
  }

  // Show single toast message
  toast.custom((toastInstance) => (
    <Toast
      type={toastType}
      message={toastMessage}
      onClose={() => toast.dismiss(toastInstance.id)}
    />
  ));

  // Refresh the list after successful save
  if ((createSuccess || updateSuccess) && !createError && !updateError) {
    // Refresh the list by re-searching with current role and date
    await fetchStaffAttendance();
  }
};
 return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
        <div className="flex items-center ">
          <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
            <RiPoliceBadgeFill size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {t("humanResource.staffAttendance.title")}
            </h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
              {t("humanResource.staffAttendance.subtitle")}
            </div>
          </div>
        </div>

        <form onSubmit={handleSearch} className="w-full mt-5">
          <div className="flex items-end gap-4 w-full">
            <FormField
              label={t("humanResource.staffDirectory.form.role")}
              className="w-full max-w-[540px]"
            >
              <select
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="all">
                  {t("humanResource.staffDirectory.form.allRoles")}
                </option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField
              label={t("humanResource.staffAttendance.form.date")}
              className="w-full max-w-[600px]"
            >
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </FormField>
            <div className="pt-5">
              <Button
                className="bg-[#4E99AD] text-white rounded-lg px-4 py-2 mb-1 ml-auto"
                type="submit"
              >
                {t("humanResource.common.search")}
              </Button>
            </div>
          </div>
        </form>
      </section>

      {showList && (
        <div className="bg-white rounded-lg shadow mt-4">
          <Flex justify="between" align="center" className="px-4 pt-4">
            <div className="font-bold text-lg">
              {t("humanResource.staffAttendance.listTitle")}
            </div>
            {actions?.includes("ADD") && (
              <Button
                className="bg-[#4E99AD] text-white rounded-lg px-4 py-1.5 ml-auto"
                onClick={handleSave}
                
              >
                {t("humanResource.staffAttendance.save")}
              </Button>
            )}
          </Flex>

          <div className="px-4 pt-2 pb-3">
            <div className="font-semibold text-gray-700 mb-2 text-sm sm:text-base">
              {t("humanResource.staffAttendance.setAll")}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              {attendanceOptions(t).map((opt) => (
                <label key={opt.value} className="inline-flex items-center gap-1">
                  <input
                    type="radio"
                    name="set-all-attendance"
                    className="text-[#4E99AD]"
                    checked={selectedAllStatus === opt.value}
                    onChange={() => handleSetAllAttendance(opt.value)}
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="whitespace-nowrap">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    {t("humanResource.staffAttendance.table.staffId")}
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    {t("humanResource.staffAttendance.table.name")}
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    {t("humanResource.staffAttendance.table.attendance")}
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    {t("humanResource.staffAttendance.table.date")}
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    {t("humanResource.staffAttendance.table.entryTime")}
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    {t("humanResource.staffAttendance.table.exitTime")}
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    {t("humanResource.staffAttendance.table.note")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {attendanceList.map((record: any, idx: number) => {
                  // Empty attendance = {} (object with no keys or no id) → CREATE
                  // Existing attendance = object with id field → UPDATE
                  const hasExistingAttendance = record.attendance && record.attendance.id;
                  
                  return (
                    <tr key={record.id} className="border-b border-gray-200 text-xs">
                      <td className="px-4 py-2">{record.id}</td>
                      <td className="px-4 py-2 whitespace-nowrap">{record.name}</td>
                      <td className="px-4 py-2">
                        <Flex gap={2}>
                          {attendanceOptions(t).map((opt) => (
                            <label
                              key={opt.value}
                              className="inline-flex items-center whitespace-nowrap gap-1"
                            >
                              <input
                                type="radio"
                                name={`attendance-${record.id}`}
                                className="text-[#4E99AD]"
                                value={opt.value}
                                checked={attendance[idx]?.attendance === opt.value}
                                onChange={() =>
                                  handleAttendanceChange(idx, "attendance", opt.value)
                                }
                              />
                              {opt.label}
                            </label>
                          ))}
                        </Flex>
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap">{record.date}</td>
                      <td className="px-4 py-2">
                        <Input
                          type="time"
                          value={attendance[idx]?.entryTime || ""}
                          onChange={(e) =>
                            handleAttendanceChange(idx, "entryTime", e.target.value)
                          }
                          disabled={isTimeDisabled(attendance[idx]?.attendance)}
                          className={isTimeDisabled(attendance[idx]?.attendance) ? "bg-gray-100 cursor-not-allowed" : ""}
                        />
                      </td>
                      <td className="px-4 py-2">
                        <Input
                          type="time"
                          value={attendance[idx]?.exitTime || ""}
                          onChange={(e) =>
                            handleAttendanceChange(idx, "exitTime", e.target.value)
                          }
                          disabled={isTimeDisabled(attendance[idx]?.attendance)}
                          className={isTimeDisabled(attendance[idx]?.attendance) ? "bg-gray-100 cursor-not-allowed" : ""}
                        />
                      </td>
                      <td className="px-4 py-2">
                        <Input
                          value={attendance[idx]?.note || ""}
                          onChange={(e) =>
                            handleAttendanceChange(idx, "note", e.target.value)
                          }
                          // placeholder="Add note..."
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Stack>
  );
}
