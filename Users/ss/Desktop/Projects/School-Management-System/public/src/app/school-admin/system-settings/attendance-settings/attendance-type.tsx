/* eslint-disable prettier/prettier */
/* eslint-disable @typescript-eslint/explicit-function-return-type */
"use client";

import { useState } from "react";
import { Radio, Input } from "@mui/material";
import { useTranslation } from "react-i18next";

export default function AttendanceType() {
  const { t } = useTranslation();

  const [attendance, setAttendance] = useState("day");
  const [status, setStatus] = useState("enabled");
  const [devices, setDevices] = useState("");
  const [limit, setLimit] = useState("75.00");

  return (
    <div className="mx-auto rounded-md bg-white p-6 shadow">
      <h2 className="text-base font-semibold mb-4">{t("attendanceType.title")}</h2>

      <div className="flex items-start gap-6 mb-6 text-sm text-gray-700">
        <div className="flex items-center gap-2 w-1/2">
          <span className="block text-sm font-medium text-gray-700">{t("attendanceType.attendanceLabel")}</span>
          <label className="flex items-center gap-2 cursor-pointer">
            <Radio
              name="attendance"
              value="day"
              checked={attendance === "day"}
              onChange={() => setAttendance("day")}
              size="small"
            />
            <span>{t("attendanceType.dayWise")}</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <Radio
              name="attendance"
              value="period"
              checked={attendance === "period"}
              onChange={() => setAttendance("period")}
              size="small"
            />
            <span>{t("attendanceType.periodWise")}</span>
          </label>
        </div>
        <div className="flex items-center gap-2 w-1/2">
          <span className="block text-sm font-medium text-gray-700">{t("attendanceType.qrLabel")}</span>
          <label className="flex items-center gap-2 cursor-pointer">
            <Radio
              name="status"
              value="disabled"
              checked={status === "disabled"}
              onChange={() => setStatus("disabled")}
              size="small"
            />
            <span>{t("attendanceType.disabled")}</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <Radio
              name="status"
              value="enabled"
              checked={status === "enabled"}
              onChange={() => setStatus("enabled")}
              size="small"
            />
            <span>{t("attendanceType.enabled")}</span>
          </label>
        </div>
      </div>

      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-1">{t("attendanceType.devicesLabel")}</label>
        <Input
          type="text"
          value={devices}
          onChange={(e) => setDevices(e.target.value)}
          placeholder=""
          className="w-full bg-gray-50 px-3 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
        />
      </div>

      <div className="mb-6">
        <label className="text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
          {t("attendanceType.lowAttendanceLimit")}
          <span className="text-[#4E99AD] cursor-pointer">[info]</span>
        </label>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            className="w-28 bg-gray-50 px-3 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
          />
          <span className="text-gray-700">{t("attendanceType.percentage")}</span>
        </div>
      </div>

      <button className="px-6 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition">
        {t("attendanceType.saveButton")}
      </button>
    </div>
  );
}
