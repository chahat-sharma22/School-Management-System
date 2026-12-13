"use client";

import React, { useState, useEffect, useMemo } from "react";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import { PiStudentFill } from "react-icons/pi";
import { RiEdit2Fill, RiDeleteBin5Fill, RiUser3Fill } from "react-icons/ri";
import type { Column } from "@/components/ui/CommonTable";
import { fetchClasses } from "@/lib/api/academics/classes";
import { fetchSections } from "@/lib/api/academics/sections";
import {
  deleteStudent,
  updateStudent,
} from "@/lib/api/student-info/student-details";
import { fetchStudentsIncidentsReports } from "@/lib/api/behaviourModule/reports";
import Toast from "@/components/ui/Toast";
import toast from "react-hot-toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { Modal } from "@/components/ui/Modal";
import { SignalZero } from "lucide-react";
import AssignIncident from "@/components/ui/ModalAllIncidents";
import ViewAssignedIncidents from "@/components/ui/ModalStudentIncidents";
import ViewIncidentWiseReports from "@/components/ui/ModalIncidentWiseReport";
import { fetchIncidentsReports } from "@/lib/api/behaviourModule/reports";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
} from "recharts";

interface ClassSection {
  id: number;
  class_: string;
  "class_.name": string;
  section: number;
  "section.name": string;
  "tenant.name": string;
}

interface StudentIncidents {
  incident_type_id: number;
  incident_name: string;
  student_count: number;
  point_value: number;
  is_negative: boolean;
}

function formatTrytonDate(date: any): string {
  if (typeof date === "string") {
    const d = new Date(date);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString("en-GB");
    }
    return date;
  }
  if (typeof date === "object" && date.__class__ === "date") {
    const y = date.year;
    const m = date.month;
    const d = date.day;
    if (y && m && d) {
      const dd = String(d).padStart(2, "0");
      const mm = String(m).padStart(2, "0");
      return `${dd}/${mm}/${y}`;
    }
  }
  return "";
}

export default function DisabledStudentsPage() {
  const [classes, setClasses] = useState<
    { id: number; name: string; sections: number[] }[]
  >([]);
  const [sections, setSections] = useState<{ id: number; name: string }[]>([]);
  const [allSections, setAllSections] = useState<
    { id: number; name: string }[]
  >([]);
  const [sessionType, setSessionType] = useState<string>("current");
  const [selectedClass, setSelectedClass] = useState<number | null>(null);
  const [selectedSection, setSelectedSection] = useState<number | null>(null);
  const [keyword, setKeyword] = useState("");
  const [showTable, setShowTable] = useState(false);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModalOpen, setShowModalOpen] = useState(false);
  const [studentToShow, setStudentToShow] = useState<any>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [studentToEdit, setStudentToEdit] = useState<any>(null);
  const [editStatus, setEditStatus] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [toggleModalOpen, setToggleModalOpen] = useState(false);
  const [studentToToggle, setStudentToToggle] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [studentId, setStudentId] = useState("");

  // Track hidden legends for ALL incidents (including zero-count ones)
  const [hiddenLegends, setHiddenLegends] = useState<Set<number>>(new Set());

  // Enhanced color palette with more distinct colors
  const BASE_COLORS = [
    "#22c55e", // green
    "#ef4444", // red
    "#3b82f6", // blue
    "#f59e0b", // amber
    "#8b5cf6", // purple
    "#f97316", // orange
    "#06b6d4", // cyan
    "#84cc16", // lime
    "#ec4899", // pink
    "#10b981", // emerald
    "#f43f5e", // rose
    "#8b5a2b", // brown
    "#6366f1", // indigo
    "#14b8a6", // teal
    "#f97316", // orange-red
    "#a855f7", // violet
    "#059669", // emerald-600
    "#dc2626", // red-600
    "#4E99AD", // custom teal
    "#7c3aed", // violet-600
  ];

  // Generate dynamic colors based on HSV color space
  const generateDynamicColors = (count: number) => {
    const colors = [];
    const goldenAngleIncrement = 137.508; // Golden angle in degrees

    for (let i = 0; i < count; i++) {
      const hue = (i * goldenAngleIncrement) % 360;
      const saturation = 70 + ((i * 5) % 30); // 70-100%
      const lightness = 45 + ((i * 3) % 20); // 45-65%

      colors.push(hslToHex(hue, saturation, lightness));
    }

    return colors;
  };

  // Convert HSL to Hex
  const hslToHex = (h: number, s: number, l: number) => {
    s /= 100;
    l /= 100;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0,
      g = 0,
      b = 0;

    if (0 <= h && h < 60) {
      r = c;
      g = x;
      b = 0;
    } else if (60 <= h && h < 120) {
      r = x;
      g = c;
      b = 0;
    } else if (120 <= h && h < 180) {
      r = 0;
      g = c;
      b = x;
    } else if (180 <= h && h < 240) {
      r = 0;
      g = x;
      b = c;
    } else if (240 <= h && h < 300) {
      r = x;
      g = 0;
      b = c;
    } else if (300 <= h && h < 360) {
      r = c;
      g = 0;
      b = x;
    }

    r = Math.round((r + m) * 255);
    g = Math.round((g + m) * 255);
    b = Math.round((b + m) * 255);

    return `#${r.toString(16).padStart(2, "0")}${g
      .toString(16)
      .padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
  };
  const filteredStudentsIncidents = useMemo(() => {
    if (!search.trim()) {
      return students;
    }

    const searchLower = search.trim().toLowerCase();

    return students.filter((student) => {
      const incidentName = student.incident_name
        ? student.incident_name.toLowerCase()
        : "";
      const studentCount = student.student_count
        ? String(student.student_count)
        : "";

      return (
        incidentName.includes(searchLower) || studentCount.includes(searchLower)
      );
    });
  }, [search, students]);
  // Create color mapping based on unique incident IDs
  const incidentColorMap = useMemo(() => {
    const uniqueIncidents = Array.from(
      new Set(
        filteredStudentsIncidents.map((incident) => incident.incident_type_id)
      )
    ).sort((a, b) => a - b); // Sort for consistent color assignment

    const colorMap = new Map<number, string>();

    // Use base colors first, then generate additional colors if needed
    const totalColors = uniqueIncidents.length;
    const colors =
      totalColors <= BASE_COLORS.length
        ? BASE_COLORS.slice(0, totalColors)
        : [
            ...BASE_COLORS,
            ...generateDynamicColors(totalColors - BASE_COLORS.length),
          ];

    uniqueIncidents.forEach((incidentId, index) => {
      colorMap.set(incidentId, colors[index]);
    });

    return colorMap;
  }, [filteredStudentsIncidents]);

  useEffect(() => {
    async function fetchData() {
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
    }
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedClass) {
      const selected = classes.find((c) => c.id === selectedClass);
      const sectionIds = selected?.sections || [];
      const filtered = allSections.filter((s) => sectionIds.includes(s.id));
      setSections(filtered);
      setSelectedSection(filtered.length > 0 ? filtered[0].id : null);
    } else {
      setSections([]);
      setSelectedSection(null);
    }
  }, [selectedClass, classes, allSections]);

  const handleSearch = async (page = 1, size = 10) => {
    setLoading(true);

    try {
      const res = await fetchIncidentsReports({
        session_type: sessionType || undefined,
      });

      let records = [];
      let total = 0;

      if (Array.isArray(res)) {
        records = res;
        total = res.length;
      } else if (res && res.result && Array.isArray(res.result)) {
        records = res.result;
        total = res.result.length;
      } else if (res && res.result && res.result.records) {
        records = res.result.records;
        total = res.result.total || res.result.records.length;
      } else {
        records = [];
        total = 0;
      }

      setStudents(
        records.sort(
          (a: StudentIncidents, b: StudentIncidents) =>
            b.incident_type_id - a.incident_type_id
        )
      );
      setTotalItems(total || 0);
      setShowTable(true);
      setCurrentPage(page);
      setPageSize(size);

      // Reset hidden legends when new data is loaded
      setHiddenLegends(new Set());
    } catch (e) {
      setStudents([]);
      setShowTable(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  useEffect(() => {
    handleSearch(currentPage, pageSize);
  }, []);

  // Handle search functionality
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  // Filter sections based on search term

  // Calculate paginated data
  const paginatedIncidents = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filteredStudentsIncidents.slice(startIndex, endIndex);
  }, [filteredStudentsIncidents, currentPage, pageSize]);

  const handleShowCancel = () => {
    setShowModalOpen(false);
    setStudentToShow(null);
  };

  // ALL INCIDENTS DATA - for legends (includes ALL incidents) with dynamic colors
  const allIncidentsData = useMemo(() => {
    return filteredStudentsIncidents.map((incident) => ({
      id: incident.incident_type_id,
      name: incident.incident_name,
      value: incident.student_count,
      color: incidentColorMap.get(incident.incident_type_id) || "#gray-500", // Get color from map
      hasStudents: incident.student_count > 0,
    }));
  }, [filteredStudentsIncidents, incidentColorMap]);

  // PIE CHART DATA - only incidents with students > 0 AND not hidden
  const pieChartData = useMemo(() => {
    return allIncidentsData.filter(
      (incident) =>
        incident.hasStudents && // Only incidents with students
        !hiddenLegends.has(incident.id) // And not hidden
    );
  }, [allIncidentsData, hiddenLegends]);

  // Handle legend click - allow clicking on ALL incidents but only affect pie chart for incidents with students
  const handleLegendClick = (incidentId: number) => {
    setHiddenLegends((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(incidentId)) {
        newSet.delete(incidentId);
      } else {
        newSet.add(incidentId);
      }
      return newSet;
    });
  };

  // Custom Legend Component - shows ALL incidents with same styling, all clickable
  const CustomLegend = ({ payload }: any) => {
    if (!allIncidentsData || allIncidentsData.length === 0) {
      return (
        <div className="flex justify-center mt-4">
          <p className="text-gray-500 text-sm">No legend data available</p>
        </div>
      );
    }

    return (
      <div className="flex flex-wrap gap-2 justify-center mt-4">
        {allIncidentsData.map((incident, index) => {
          const isHidden = hiddenLegends.has(incident.id);

          return (
            <div
              key={`legend-${incident.id}-${index}`}
              className="flex items-center gap-2 cursor-pointer hover:bg-gray-100 px-2 py-1 rounded transition-colors"
              onClick={() => handleLegendClick(incident.id)}
              title="Click to toggle visibility"
            >
              <div
                className="w-3 h-3 rounded"
                style={{
                  backgroundColor: isHidden ? "#ccc" : incident.color,
                }}
              />
              <span
                className={`text-sm ${
                  isHidden ? "text-gray-400 line-through" : "text-gray-700"
                }`}
                style={{
                  textDecoration: isHidden ? "line-through" : "none",
                }}
              >
                {incident.name} ({incident.value})
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  const renderPieChart = () => {
    if (!showTable) {
      return (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium mb-4 text-center">
            Incident Performance
          </h3>
          <div className="flex items-center justify-center h-96">
            <p className="text-gray-500">Click Search to load data</p>
          </div>
        </div>
      );
    }

    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-medium mb-4 text-center">
          Incident Performance
        </h3>
        {pieChartData.length === 0 ? (
          <div className="flex items-center justify-center h-96">
            <p className="text-gray-500">
              {allIncidentsData.length === 0
                ? "No incidents found"
                : "No incidents with students to display in chart"}
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={400}>
            <PieChart>
              <Pie
                data={pieChartData}
                cx="50%"
                cy="50%"
                outerRadius={120}
                fill="#8884d8"
                dataKey="value"
                labelLine={false}
              >
                {pieChartData.map((entry, index) => (
                  <Cell key={`cell-${entry.id}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value, name) => [`${value} students`, name]}
              />
            </PieChart>
          </ResponsiveContainer>
        )}
        <CustomLegend payload={allIncidentsData} />
      </div>
    );
  };

  const handleShow = async (student: any) => {
    setStudentToShow(student.incident_type_id);
    setShowModalOpen(true);
  };

  const handleShowSaved = () => {
    handleSearch();
    setShowModalOpen(false);
  };

  const columns: Column<StudentIncidents>[] = [
    {
      header: "Incident",
      accessor: "incident_name",
      cell: (value: unknown) => (
        <span className="w-full block font-medium">{String(value)}</span>
      ),
    },
    {
      header: "Students",
      accessor: "student_count",
      cell: (value: unknown, row: StudentIncidents) => (
        <button
          type="button"
          title="View Incidents"
          className="text-[#4E99AD] hover:text-[#4E99AD] cursor-pointer font-medium"
          onClick={() => handleShow(row)}
          disabled={loading}
        >
          {String(value)}
        </button>
      ),
    },
  ];

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <div className="flex items-center p-4">
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              Select Criteria
            </h2>
          </div>
        </div>
        <form className="max-w-screen-2xl w-full p-4 flex flex-col gap-2 items-center">
          <Flex gap={4} className="w-full items-end">
            <FormField label="Session Type" required className="flex-1">
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                value={sessionType}
                onChange={(e) => setSessionType(e.target.value)}
              >
                <option value="current">Current Session Points</option>
                <option value="all">All Session Points</option>
              </select>
            </FormField>
          </Flex>
          <Flex gap={4} className="w-full justify-end">
            <Button
              type="button"
              text="Search"
              onClick={() => handleSearch(1, pageSize)}
              label="Save"
            />
          </Flex>
        </form>
      </section>
      <div className="flex gap-6">
        {showTable && (
          <div className="w-1/2">
            <div className="max-h-177 overflow-y-auto overflow-x-auto scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-200">
              <CommonTable
                data={filteredStudentsIncidents}
                title="Student Incident List"
                loading={loading}
                columns={columns}
                isPieChartComponent={true}
              />
            </div>
          </div>
        )}
        <div className="w-1/2">{renderPieChart()}</div>
      </div>
      <Modal
        isOpen={showModalOpen}
        onClose={handleShowCancel}
        title="View Assigned Incidents"
        size="xl"
      >
        <ViewIncidentWiseReports
          studentId={studentToShow}
          onSave={handleShowSaved}
        />
      </Modal>
    </Stack>
  );
}
