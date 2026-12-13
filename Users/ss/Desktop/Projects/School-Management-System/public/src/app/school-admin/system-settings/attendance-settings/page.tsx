"use client";

import React, { useState } from "react";
import { Box, Tabs, Tab, Paper, Typography, Divider } from "@mui/material";
import AttendanceType from "./attendance-type";
import AttendanceSetting from "./attendance-setting";
import { useTranslation } from "react-i18next";

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps): React.ReactElement | null {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`attendance-tabpanel-${index}`}
      aria-labelledby={`attendance-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

export default function AttendanceSettingsPage(): React.ReactElement {
  const { t } = useTranslation();
  const [currentTab, setCurrentTab] = useState(0);

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number): void => {
    setCurrentTab(newValue);
  };

  return (
    <div className="min-h-screen p-6">
      <Paper className="mb-6">
        <Box sx={{ borderBottom: 1, borderColor: "divider" }}>
          <Typography variant="h5" sx={{ p: 2 }}>
            {t("attendanceSettings.pageTitle")}
          </Typography>
          <Divider />
          <Tabs value={currentTab} onChange={handleTabChange} aria-label="attendance settings tabs" sx={{ px: 2 }}>
            {/* <Tab label="Attendance Type" /> */}
            <Tab label={t("attendanceSettings.tabs.staffAttendance")} />
            <Tab label={t("attendanceSettings.tabs.studentAttendance")} />
          </Tabs>
        </Box>
        <TabPanel value={currentTab} index={0}>
        <AttendanceSetting role="staff" />
        </TabPanel>
        <TabPanel value={currentTab} index={1}>
          <AttendanceSetting role="staff" />
        </TabPanel>
        <TabPanel value={currentTab} index={2}>
          <AttendanceSetting role="student" />
        </TabPanel>
      </Paper>
    </div>
  );
}
