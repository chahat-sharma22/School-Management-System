"use client"

import type { ReactNode } from "react"
import React, { useMemo, useCallback } from "react"
import { Grid } from "@mui/material"
import { useTranslation } from "react-i18next";
import {
  Box,
  Card,
  Stack,
  Typography,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Paper,
  FormControl,
  Select,
  MenuItem,
  InputLabel,
} from "@mui/material"
import { CheckCircle, AccessTime, Cancel, WatchLater, EventBusy, SwapHoriz } from "@mui/icons-material"
import { styled } from "@mui/material/styles"

import {
  useAttendance,
  type AttendanceEntry,
} from "@/shared/components/school-admin/profile/Services/attendanceAPI" // Adjust path as needed

interface AttendanceRow {
  day: string
  jan: string
  feb: string
  mar: string
  apr: string
  may: string
  jun: string
  jul: string
  aug: string
  sep: string
  oct: string
  nov: string
  dec: string
}

// Styled components for attendance marks
const AttendanceMark = styled(Typography)(({ mark }: { mark: string }) => ({
  fontSize: "0.75rem",
  fontWeight: "bold",
  textAlign: "center",
  minWidth: "25px",
  ...(mark === "A" && { color: "#ef4444" }), // Red for Absent
  ...(mark === "P" && { color: "#10b981" }), // Green for Present
  ...(mark === "L" && { color: "#fbbf24" }), // Yellow for Late
  ...(mark === "F" && { color: "#f97316" }), // Orange for Half Day
  ...(mark === "H" && { color: "#6b7280" }), // Gray for Holiday
  ...(mark === "SH" && { color: "#9ca3af" }), // Gray for Second Shift
}))

// Summary card component
const SummaryCard = ({
  label,
  value,
  icon,
}: {
  label: string
  value: number
  icon: ReactNode
}) => (
  <Card
    aria-label={`${label}: ${value}`}
    sx={(theme) => ({
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      alignItems: "stretch",
      textAlign: "left",
      flexGrow: 1,
      height: "100%",
      p: 2,
      border: "0.5px solid",
      borderColor: "divider",
    })}
  >
    <Box sx={{ display: "flex", alignItems: "center", gap: 1, width: "100%" }}>
      <Typography
        variant="overline"
        sx={{
          color: "text.secondary",
          letterSpacing: "0.08em",
          fontWeight: 600,
          lineHeight: 1.2,
        }}
      >
        {label}
      </Typography>
      <Box
        sx={(theme) => ({
          ml: "auto",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: 32,
          height: 32,
          borderRadius: "9999px",
          bgcolor: theme.palette.mode === "dark" ? "grey.800" : "grey.100",
          color: theme.palette.mode === "dark" ? "grey.300" : "grey.700",
        })}
      >
        {icon}
      </Box>
    </Box>

    <Typography variant="h5" sx={{ fontWeight: 700, lineHeight: 1.1, mt: 0.75 }}>
      {value}
    </Typography>
  </Card>
)

// AttendanceTab component
const AttendanceTab = () => {
  const { t } = useTranslation();
  const [year, setYear] = React.useState(new Date().getFullYear().toString())
  const productRole = localStorage.getItem('productRole')?.toLowerCase()
  const isStudent = productRole === 'student'

  const { attendanceData, loading, error } = useAttendance()

  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ]
  const monthKeys = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]

  const getMark = useCallback(
    (entry: AttendanceEntry): string => {
      if (isStudent) {
        // For students, use the status field directly
        switch (entry.status.toLowerCase()) {
          case "present":
            return "P"
          case "absent":
            return "A"
          case "half day":
            return "F"
          case "late":
            return "L"
          case "holiday":
            return "H"
          default:
            return ""
        }
      } else {
        // For staff, use the aggregated counts
        if (entry.total_late > 0) return "L"
        if (entry.total_present > 0) return "P"
        if (entry.total_absent > 0) return "A"
        if (entry.total_half_day > 0) return "F"
        if (entry.total_holiday > 0) return "H"
        if (entry.total_half_day_second_shift && entry.total_half_day_second_shift > 0) return "SH"
        return ""
      }
    },
    [isStudent]
  )

  const yearlyData = useMemo(() => {
    return attendanceData.filter((entry: AttendanceEntry) => {
      const d = new Date(entry.date)
      return d.getFullYear() === Number.parseInt(year)
    })
  }, [attendanceData, year])

  const summaryData = useMemo(() => {
    if (isStudent) {
      // For students, use the aggregated counts from the first record (if available)
      const firstEntry = yearlyData[0]
      return {
        totalPresent: firstEntry ? firstEntry.total_present : 0,
        totalLate: firstEntry ? firstEntry.total_late : 0,
        totalAbsent: firstEntry ? firstEntry.total_absent : 0,
        totalHalfDay: firstEntry ? firstEntry.total_half_day : 0,
        totalHoliday: firstEntry ? firstEntry.total_holiday : 0,
        totalHalfDaySecondShift: 0,
      }
    } else {
      // For staff, count entries based on status
      return {
        totalPresent: yearlyData.filter((e) => getMark(e) === "P").length,
        totalLate: yearlyData.filter((e) => getMark(e) === "L").length,
        totalAbsent: yearlyData.filter((e) => getMark(e) === "A").length,
        totalHalfDay: yearlyData.filter((e) => getMark(e) === "F").length,
        totalHoliday: yearlyData.filter((e) => getMark(e) === "H").length,
        totalHalfDaySecondShift: yearlyData.filter((e) => getMark(e) === "SH").length,
      }
    }
  }, [yearlyData, getMark, isStudent])

  const dynamicAttendanceData = useMemo<AttendanceRow[]>(() => {
    const dayMap: Record<number, Partial<AttendanceRow>> = {}
    yearlyData.forEach((entry) => {
      const d = new Date(entry.date)
      const day = d.getDate()
      const monthIdx = d.getMonth()
      const mark = getMark(entry)
      const monthKey = monthKeys[monthIdx]
      if (!dayMap[day]) {
        dayMap[day] = { day: day.toString().padStart(2, "0") }
      }
      dayMap[day]![monthKey as keyof AttendanceRow] = mark
    })
    return Array.from({ length: 31 }, (_, i) => {
      const dayNum = i + 1
      const row = dayMap[dayNum] || { day: dayNum.toString().padStart(2, "0") }
      monthKeys.forEach((key) => {
        if (row[key as keyof AttendanceRow] === undefined) {
          row[key as keyof AttendanceRow] = ""
        }
      })
      return row as AttendanceRow
    })
  }, [yearlyData, getMark, monthKeys])

  const renderAttendanceCell = (mark: string) =>
    mark ? <AttendanceMark mark={mark}>{mark}</AttendanceMark> : <Box sx={{ minWidth: "25px" }} />

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 mt-6">
        <div className="w-8 h-8 border-3 border-[#4E99AD] border-t-transparent rounded-full animate-spin"></div>
        <span className="text-sm text-slate-600 font-medium">{t("studentInformation.profileDetail.Loading Attendance records...")}</span>
      </div>
    )
  }

  if (error) {
    return (
      <Box sx={{ p: 2, backgroundColor: "#f9fafb" }}>
        <Typography color="error">{error}</Typography>
      </Box>
    )
  }

  return (
    <Box sx={{ p: 2, backgroundColor: "white" }}>
      {/* Summary cards */}
      <Grid
        container
        sx={(theme) => ({
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: theme.spacing(2),
          mb: theme.spacing(2),
          alignItems: "stretch",
        })}
      >
        {[
          {
            label: t("studentInformation.profileDetail.Total Present"),
            value: summaryData.totalPresent,
            icon: <CheckCircle sx={{ fontSize: 20, color: "grey.400" }} />,
          },
          {
            label: t("studentInformation.profileDetail.Total Late"),
            value: summaryData.totalLate,
            icon: <AccessTime sx={{ fontSize: 20, color: "grey.400" }} />,
          },
          {
            label: t("studentInformation.profileDetail.Total Absent"),
            value: summaryData.totalAbsent,
            icon: <Cancel sx={{ fontSize: 20, color: "grey.400" }} />,
          },
          {
            label: t("studentInformation.profileDetail.Total Half Day"),
            value: summaryData.totalHalfDay,
            icon: <WatchLater sx={{ fontSize: 20, color: "grey.400" }} />,
          },
          {
            label: t("studentInformation.profileDetail.Total Holiday"),
            value: summaryData.totalHoliday,
            icon: <EventBusy sx={{ fontSize: 20, color: "grey.400" }} />,
          },
          ...(isStudent
            ? []
            : [
                {
                  label: t("studentInformation.profileDetail.Half Day Second Shift"),
                  value: summaryData.totalHalfDaySecondShift,
                  icon: <SwapHoriz sx={{ fontSize: 20, color: "grey.400" }} />,
                },
              ]),
        ].map((item, index) => (
          <Box key={index} sx={{ display: "flex", height: "100%" }}>
            <SummaryCard label={item.label} value={item.value} icon={item.icon} />
          </Box>
        ))}
      </Grid>

      <Stack direction="row" spacing={4} mb={4} mt={4}>
        <FormControl size="small">
          <InputLabel>{t("studentInformation.profileDetail.Year")}</InputLabel>
          <Select value={year} label="Year" onChange={(e) => setYear(e.target.value)}>
            <MenuItem value="2025">{t("studentInformation.profileDetail.2025")}</MenuItem>
            <MenuItem value="2024">{t("studentInformation.profileDetail.2024")}</MenuItem>
            <MenuItem value="2023">{t("studentInformation.profileDetail.2023")}</MenuItem>
          </Select>
        </FormControl>
        <Typography color="text.secondary" sx={{ display: "block", fontSize: "0.75rem" }}>
          {t("studentInformation.profileDetail.Present")} | {t("studentInformation.profileDetail.Late")}| {t("studentInformation.profileDetail.Absent")}| {t("studentInformation.profileDetail.Half Day")} | {t("studentInformation.profileDetail.Holiday")}{isStudent ? "" :t("studentInformation.profileDetail.|Half Day Second Shift")}
        </Typography>
      </Stack>

      <TableContainer component={Paper} sx={{ mb: 2, borderRadius: 1, overflow: "hidden", boxShadow: 1 }}>
        <Table sx={{ minWidth: 650 }} aria-label="Attendance table">
          <TableHead sx={{ backgroundColor: "#4E99AD" }}>
            <TableRow>
              <TableCell
                sx={{
                  fontWeight: "bold",
                  minWidth: "60px",
                  color: "white",
                  fontSize: "0.95rem",
                  border: "1px solid rgba(255, 255, 255, 0.2)",
                }}
              >
                {t("studentInformation.profileDetail.Day")}
              </TableCell>
              {months.map((month) => (
                <TableCell
                  key={month}
                  sx={{
                    fontWeight: "bold",
                    textAlign: "center",
                    minWidth: "50px",
                    color: "white",
                    fontSize: "0.75rem",
                    border: "1px solid rgba(255, 255, 255, 0.2)",
                    py: 1.5,
                  }}
                >
                  {month.substring(0, 3).toUpperCase()}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {dynamicAttendanceData.map((row, index) => (
              <TableRow
                key={row.day}
                sx={{
                  "&:nth-of-type(odd)": { backgroundColor: "grey.50" },
                  "&:hover": { backgroundColor: "grey.100" },
                  transition: "background-color 0.15s ease-in-out",
                }}
              >
                <TableCell
                  sx={{
                    fontWeight: "",
                    minWidth: "60px",
                    fontSize: "0.9rem",
                    borderRight: 1,
                    py: 1.5,
                    backgroundColor: index % 2 === 0 ? "grey.50" : "white",
                  }}
                >
                  {row.day}
                </TableCell>
                <TableCell sx={{ textAlign: "center", py: 1.5, border: "1px solid", borderColor: "grey.200" }}>
                  {renderAttendanceCell(row.jan)}
                </TableCell>
                <TableCell sx={{ textAlign: "center", py: 1.5, border: "1px solid", borderColor: "grey.200" }}>
                  {renderAttendanceCell(row.feb)}
                </TableCell>
                <TableCell sx={{ textAlign: "center", py: 1.5, border: "1px solid", borderColor: "grey.200" }}>
                  {renderAttendanceCell(row.mar)}
                </TableCell>
                <TableCell sx={{ textAlign: "center", py: 1.5, border: "1px solid", borderColor: "grey.200" }}>
                  {renderAttendanceCell(row.apr)}
                </TableCell>
                <TableCell sx={{ textAlign: "center", py: 1.5, border: "1px solid", borderColor: "grey.200" }}>
                  {renderAttendanceCell(row.may)}
                </TableCell>
                <TableCell sx={{ textAlign: "center", py: 1.5, border: "1px solid", borderColor: "grey.200" }}>
                  {renderAttendanceCell(row.jun)}
                </TableCell>
                <TableCell sx={{ textAlign: "center", py: 1.5, border: "1px solid", borderColor: "grey.200" }}>
                  {renderAttendanceCell(row.jul)}
                </TableCell>
                <TableCell sx={{ textAlign: "center", py: 1.5, border: "1px solid", borderColor: "grey.200" }}>
                  {renderAttendanceCell(row.aug)}
                </TableCell>
                <TableCell sx={{ textAlign: "center", py: 1.5, border: "1px solid", borderColor: "grey.200" }}>
                  {renderAttendanceCell(row.sep)}
                </TableCell>
                <TableCell sx={{ textAlign: "center", py: 1.5, border: "1px solid", borderColor: "grey.200" }}>
                  {renderAttendanceCell(row.oct)}
                </TableCell>
                <TableCell sx={{ textAlign: "center", py: 1.5, border: "1px solid", borderColor: "grey.200" }}>
                  {renderAttendanceCell(row.nov)}
                </TableCell>
                <TableCell sx={{ textAlign: "center", py: 1.5, border: "1px solid", borderColor: "grey.200" }}>
                  {renderAttendanceCell(row.dec)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  )
}

export default AttendanceTab