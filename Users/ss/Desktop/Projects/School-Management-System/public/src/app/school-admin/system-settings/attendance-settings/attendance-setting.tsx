/* eslint-disable no-console */
/* eslint-disable @typescript-eslint/explicit-function-return-type */
/* eslint-disable prettier/prettier */
"use client";

import React, { useState, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  TextField,
  Button,
  Typography,
  Box
} from "@mui/material";
import { trytonApiCall } from "@/lib/utils";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { useTranslation } from "react-i18next";

interface AttendanceRow {
  id?: number;
  name: string;
  code: string;
  entry_from: string;
  entry_upto: string;
  total_hour: string;
}

interface AttendanceSettingProps {
  role: "staff" | "student";
}

const formatTimeObj = (timeObj: any): string => {
  if (!timeObj || typeof timeObj !== "object") return "00:00:00";
  const h = String(timeObj.hour ?? 0).padStart(2, "0");
  const m = String(timeObj.minute ?? 0).padStart(2, "0");
  const s = String(timeObj.second ?? 0).padStart(2, "0");
  return `${h}:${m}:${s}`;
};

export default function AttendanceSetting({ role }: AttendanceSettingProps): React.JSX.Element {
  const { t } = useTranslation();

  const [rows, setRows] = useState<AttendanceRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [settingId, setSettingId] = useState<number | null>(null);

  const buildCreatePayload = (rows: AttendanceRow[]) => ({
    jsonrpc: "2.0",
    method: "model.attendance.setting.create",
    params: [
      [
        {
          tenant: localStorage.getItem("tenantIDs"),
          role_type: role,
          attendance_type: [
            [
              "create",
              rows.map((row) => ({
                name: row.name,
                code: row.code,
                entry_from: row.entry_from,
                entry_upto: row.entry_upto,
                total_hour: row.total_hour
              }))
            ]
          ]
        }
      ],
      {}
    ]
  });

  const buildReadPayload = (role: string) => ({
    jsonrpc: "2.0",
    method: "model.attendance.setting.search_read",
    params: [
      [["role_type", "=", role]],
      0,
      null,
      null,
      [
        "id",
        "tenant",
        "role_type",
        "attendance_type.name",
        "attendance_type.code",
        "attendance_type.entry_from",
        "attendance_type.entry_upto",
        "attendance_type.total_hour"
      ],
      {}
    ]
  });

  const buildUpdatePayload = (settingId: number, rows: AttendanceRow[]) => ({
    method: "model.attendance.setting.write",
    params: [
      [settingId],
      {
        attendance_type: rows.map((row) => [
          row.id ? "write" : "create",
          row.id ? [row.id] : [],
          {
            name: row.name,
            code: row.code,
            entry_from: row.entry_from,
            entry_upto: row.entry_upto,
            total_hour: row.total_hour
          }
        ])
      },
      {}
    ]
  });

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const data = await trytonApiCall(buildReadPayload(role));
        console.log("Fetched attendance settings:", data);

        if (data && data.length > 0) {
          const setting = data[0];
          setSettingId(setting.id);

          const attendanceTypes = setting["attendance_type."] || [];
          console.log(`Fetched attendance settings for ${role}:`, attendanceTypes);

          const normalized = attendanceTypes.map((row: any) => ({
            id: row.id,
            name: row.name,
            code: row.code ?? "",
            entry_from: formatTimeObj(row.entry_from),
            entry_upto: formatTimeObj(row.entry_upto),
            total_hour: formatTimeObj(row.total_hour)
          }));
          setRows(normalized);
        } else {
          console.log("No existing settings found, initializing with default data");
          const defaultData = getDefaultData(role);
          setRows(defaultData);
          setSettingId(null);
        }
      } catch (err) {
        console.error("Error fetching:", err);
        const defaultData = getDefaultData(role);
        setRows(defaultData);
        setSettingId(null);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [role]);

  const getDefaultData = (role: "staff" | "student"): AttendanceRow[] => {
    if (role === "student") {
      return [
        {
          name: "Present",
          code: "P",
          entry_from: "09:00:00",
          entry_upto: "09:30:00",
          total_hour: "08:00:00"
        },
        {
          name: "Half Day",
          code: "HD",
          entry_from: "01:00:00",
          entry_upto: "02:00:00",
          total_hour: "08:00:00"
        },
        {
          name: "Late",
          code: "L",
          entry_from: "09:31:00",
          entry_upto: "10:00:00",
          total_hour: "07:30:00"
        }
      ];
    } else {
      return [
        {
          name: "Present",
          code: "P",
          entry_from: "08:45:00",
          entry_upto: "09:05:00",
          total_hour: "09:00:00"
        },
        {
          name: "Late",
          code: "L",
          entry_from: "09:05:00",
          entry_upto: "09:15:00",
          total_hour: "09:00:00"
        },
        {
          name: "Half Day",
          code: "F",
          entry_from: "09:15:00",
          entry_upto: "09:30:00",
          total_hour: "05:00:00"
        },
        {
          name: "Half Day Second Shift",
          code: "SH",
          entry_from: "12:00:00",
          entry_upto: "12:30:00",
          total_hour: "05:00:00"
        }
      ];
    }
  };

  const handleChange = (index: number, field: "entry_from" | "entry_upto" | "total_hour", value: string) => {
    const updated = [...rows];
    updated[index][field] = value;
    setRows(updated);
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      if (settingId) {
        const payload = buildUpdatePayload(settingId, rows);
        const resp = await trytonApiCall(payload);
        console.log("Update response:", resp);
        toast.custom((tItems) => (
          <Toast
            type="success"
            message={t("attendanceSetting.toast.updated")}
            onClose={() => toast.dismiss(tItems.id)}
          />
        ));
      } else {
        const payload = buildCreatePayload(rows);
        const resp = await trytonApiCall(payload);
        console.log("Create response:", resp);

        if (resp && resp.result && resp.result.length > 0) {
          setSettingId(resp.result[0]);

          const data = await trytonApiCall(buildReadPayload(role));
          if (data && data.length > 0) {
            const setting = data[0];
            const attendanceTypes = setting["attendance_type."] || [];
            const updatedRows = rows.map((row, index) => ({
              ...row,
              id: attendanceTypes[index]?.id || row.id
            }));
            setRows(updatedRows);
          }
        }

        toast.custom((tItems) => (
          <Toast
            type="success"
            message={t("attendanceSetting.toast.created")}
            onClose={() => toast.dismiss(tItems.id)}
          />
        ));
      }
    } catch (error) {
      console.error("Error saving settings:", error);
      toast.custom((tItems) => (
        <Toast type="error" message={t("attendanceSetting.toast.error")} onClose={() => toast.dismiss(tItems.id)} />
      ));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box className="max-w-5xl mx-auto p-6">
      <Typography variant="h6" gutterBottom className="mb-4">
        {t(`attendanceSetting.title.${role}`)}
        {settingId ? t("attendanceSetting.existing") : t("attendanceSetting.new")}
      </Typography>

      <TableContainer component={Paper} elevation={0}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell className="font-semibold">{t("attendanceSetting.table.attendanceType")}</TableCell>
              <TableCell className="font-semibold">{t("attendanceSetting.table.entryFrom")}</TableCell>
              <TableCell className="font-semibold">{t("attendanceSetting.table.entryUpto")}</TableCell>
              <TableCell className="font-semibold">{t("attendanceSetting.table.totalHour")}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows &&
              rows.map((row, i) => (
                <TableRow key={i}>
                  <TableCell>
                    {row.name} <span className="text-green-700 font-medium">({row.code})</span>
                  </TableCell>
                  <TableCell>
                    <TextField
                      type="time"
                      value={row.entry_from.substring(0, 5)}
                      onChange={(e) => {
                        const [hours, minutes] = e.target.value.split(":");
                        handleChange(i, "entry_from", `${hours}:${minutes}:00`);
                      }}
                      size="small"
                      inputProps={{ step: 60 }}
                    />
                    <TextField
                      type="number"
                      value={row.entry_from.split(":")[2]}
                      onChange={(e) => {
                        const [hours, minutes] = row.entry_from.split(":");
                        const seconds = e.target.value.padStart(2, "0");
                        handleChange(i, "entry_from", `${hours}:${minutes}:${seconds}`);
                      }}
                      size="small"
                      inputProps={{ min: 0, max: 59, style: { width: "4rem" } }}
                      className="ml-2"
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      type="time"
                      value={row.entry_upto.substring(0, 5)}
                      onChange={(e) => {
                        const [hours, minutes] = e.target.value.split(":");
                        handleChange(i, "entry_upto", `${hours}:${minutes}:00`);
                      }}
                      size="small"
                      inputProps={{ step: 60 }}
                    />
                    <TextField
                      type="number"
                      value={row.entry_upto.split(":")[2]}
                      onChange={(e) => {
                        const [hours, minutes] = row.entry_upto.split(":");
                        const seconds = e.target.value.padStart(2, "0");
                        handleChange(i, "entry_upto", `${hours}:${minutes}:${seconds}`);
                      }}
                      size="small"
                      inputProps={{ min: 0, max: 59, style: { width: "4rem" } }}
                      className="ml-2"
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      type="time"
                      value={row.total_hour.substring(0, 5)}
                      onChange={(e) => {
                        const [hours, minutes] = e.target.value.split(":");
                        handleChange(i, "total_hour", `${hours}:${minutes}:00`);
                      }}
                      size="small"
                      inputProps={{ step: 60 }}
                    />
                    <TextField
                      type="number"
                      value={row.total_hour.split(":")[2]}
                      onChange={(e) => {
                        const [hours, minutes] = row.total_hour.split(":");
                        const seconds = e.target.value.padStart(2, "0");
                        handleChange(i, "total_hour", `${hours}:${minutes}:${seconds}`);
                      }}
                      size="small"
                      inputProps={{ min: 0, max: 59, style: { width: "4rem" } }}
                      className="ml-2"
                    />
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </TableContainer>

      <div className="flex gap-4 mt-8">
        <Button variant="contained" color="primary" onClick={handleSubmit} disabled={loading}>
          {loading
            ? t("attendanceSetting.button.loading")
            : settingId
              ? t("attendanceSetting.button.update")
              : t("attendanceSetting.button.create")}
        </Button>
      </div>
    </Box>
  );
}
