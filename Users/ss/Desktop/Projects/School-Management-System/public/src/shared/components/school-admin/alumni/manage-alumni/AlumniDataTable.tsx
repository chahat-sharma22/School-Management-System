"use client";

import React, { useRef } from "react";
import { Stack, Typography, TextField } from "@mui/material";
import CustomTable from "@/shared/core/CustomTable";
import FormInput from "@/shared/core/FormInput";
import Flex from "@/components/ui/Flex";
import ExportMenu from "@/components/ui/ExportMenu";
import type { Column } from "@/shared/core/CustomTable";
import type { AlumniStudent } from "@/shared/services/alumni";
import { RiGraduationCapFill, RiDeleteBin5Fill, RiAddFill, RiEdit2Fill } from "react-icons/ri";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";

interface AlumniTableRow {
  student_id: number;
  admissionNo: string;
  studentName: string;
  gender: string;
  currentEmail: string;
  currentPhone: string;
  classInfo: string;
  is_alumni: boolean;
  alumni_id?: number;
}

interface AlumniDataTableProps {
  data: AlumniStudent[];
  totalCount: number;
  loading: boolean;
  pagination: {
    page: number;
    limit: number;
  };
  tableSearchQuery: string;
  onTableSearchChange: (query: string) => void;
  onPaginationChange: (pagination: { page: number; limit: number }) => void;
  onEditAlumni: (alumni: AlumniStudent) => void;
  onDeleteAlumni: (alumniId: number) => void;
  onAddAlumni: (alumni: AlumniStudent) => void;
  // Export filters
  currentCriteria?: {
    pass_out_session_id?: number;
    class_id?: number;
    section_id?: number;
    admission_no?: string;
  };
  currentAdmissionNumber?: string;
  searchType?: 'criteria' | 'admission';
}

export default function AlumniDataTable({
  data,
  totalCount,
  loading,
  pagination,
  tableSearchQuery,
  onTableSearchChange,
  onPaginationChange,
  onEditAlumni,
  onDeleteAlumni,
  onAddAlumni,
  currentCriteria,
  currentAdmissionNumber,
  searchType
}: AlumniDataTableProps) {
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Alumni", "Manage Alumni")

  // Process alumni data for table display
  const processAlumniData = (alumniData: AlumniStudent[]): AlumniTableRow[] => {
    return alumniData.map((student) => {
      // Format class info as "Class Name (Section Name)" using the new field names
      const classInfo = student.pass_out_class_name && student.pass_out_section_name
        ? `${student.pass_out_class_name} (${student.pass_out_section_name})`
        : student.class_section || student.pass_out_class_name || "—";

      return {
        student_id: student.student_id,
        admissionNo: student.admission_no || "—",
        studentName: student.student_name || "Unknown",
        gender: student.gender || "—",
        currentEmail: student.current_email || "—",
        currentPhone: student.current_phone || "—",
        classInfo,
        is_alumni: student.is_alumni,
        alumni_id: student.alumni_id
      };
    });
  };

  // Format Tryton date
  const formatTrytonDate = (date: any): string => {
    if (typeof date === "string") {
      return formatDate(date);
    }
    if (typeof date === "object" && date?.__class__ === "date" && date.year && date.month && date.day) {
      const dd = String(date.day).padStart(2, "0");
      const mm = String(date.month).padStart(2, "0");
      return `${dd}/${mm}/${date.year}`;
    }
    return "";
  };

  // Format date string
  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString("en-GB");
  };

  // Table columns definition
  const columns: Column<AlumniTableRow>[] = [
    {
      header: "Admission No.",
      accessor: "admissionNo",
      cell: (value: any) => (
        <span className="text-[13.5px] text-gray-600 font-medium">{value || "—"}</span>
      ),
      minWidth: "120px"
    },
    {
      header: "Student Name",
      accessor: "studentName",
      cell: (value: any) => (
        <span className="text-[13.5px] text-gray-600">{value || "—"}</span>
      ),
      minWidth: "180px"
    },
    {
      header: "Class",
      accessor: "classInfo",
      cell: (value: any) => (
        <span className="text-[13.5px] text-gray-600">{value || "—"}</span>
      ),
      minWidth: "120px"
    },
    {
      header: "Gender",
      accessor: "gender",
      cell: (value: any) => (
        <span className="text-[13.5px] text-gray-600">{value || "—"}</span>
      ),
      minWidth: "80px"
    },
    {
      header: "Current Email",
      accessor: "currentEmail",
      cell: (value: any) => (
        <span className="text-[13.5px] text-gray-600 break-all">{value || "—"}</span>
      ),
      minWidth: "200px"
    },
    {
      header: "Current Phone",
      accessor: "currentPhone",
      cell: (value: any) => (
        <span className="text-[13.5px] text-gray-600">{value || "—"}</span>
      ),
      minWidth: "120px"
    },
    {
      header: "Actions",
      accessor: "student_id",
      cell: (value: any, row: AlumniTableRow) => {
        const originalData = data.find(item => item.student_id === value);

        return (
          <div className="flex items-center gap-2">
            {row.is_alumni ? (
              <>
                {actions?.includes("EDIT") && (
                  <button
                    onClick={() => originalData && onEditAlumni(originalData)}
                    className="cursor-pointer"
                    title="Edit Alumni"
                  >
                    <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
                  </button>
                )}
                {actions?.includes("DELETE") && (
                  <button
                    onClick={() => row.alumni_id && onDeleteAlumni(row.alumni_id)}
                    className="cursor-pointer"
                    title="Delete Alumni"
                  >
                    <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
                  </button>
                )}
              </>
            ) : (
              <>
                {actions?.includes("ADD") && (
                  <button
                    onClick={() => originalData && onAddAlumni(originalData)}
                    className="cursor-pointer"
                    title="Add Alumni Information"
                  >
                    <RiAddFill size={22} className="text-gray-400 hover:text-lime-600" />
                  </button>
                )}
              </>
            )}
          </div>
        );
      },
      minWidth: "100px"
    }
  ];

  const processedData = processAlumniData(data);

  // Build filters array for export based on current search criteria
  const buildExportFilters = (): any[] => {
    const filters: any[] = [];

    // Add tenant filter
    const tenantId = getCurrentTenantId() ?? null;
    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)]);
    }

    // Add search criteria filters based on search type
    if (searchType === 'criteria' && currentCriteria) {
      if (currentCriteria.pass_out_session_id) {
        filters.push(["pass_out_session", "=", currentCriteria.pass_out_session_id]);
      }
      if (currentCriteria.class_id) {
        filters.push(["pass_out_class", "=", currentCriteria.class_id]);
      }
      if (currentCriteria.section_id) {
        filters.push(["pass_out_section", "=", currentCriteria.section_id]);
      }
    } else if (searchType === 'admission' && currentAdmissionNumber) {
      filters.push(["student.admission_no", "ilike", `%${currentAdmissionNumber.trim()}%`]);
    }

    // Add table search filter if present
    if (tableSearchQuery && tableSearchQuery.trim() !== "") {
      filters.push([
        "OR",
        ["admission_no", "ilike", `%${tableSearchQuery.trim()}%`],
        ["student_name", "ilike", `%${tableSearchQuery.trim()}%`],
        ["current_email", "ilike", `%${tableSearchQuery.trim()}%`],
        ["current_phone", "ilike", `%${tableSearchQuery.trim()}%`]
      ]);
    }

    return filters;
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      {/* Table Header */}
      <Flex className="flex-col md:flex-row md:items-start md:justify-between mb-4 gap-4">
        <div className="flex items-start flex-shrink-0">
          <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
            <RiGraduationCapFill size={28} />
          </div>
          <div>
            <Typography variant="h5" className="text-2xl font-medium text-gray-800">
              Alumni List
            </Typography>
            <Typography variant="body2" className="text-gray-400 mt-1">
              List of all alumni students
            </Typography>
          </div>
        </div>

        {/* Table Search and Export */}
        <div className="flex flex-1 justify-end items-end gap-3">
          <div className="w-full md:w-auto max-w-lg">
            <FormInput
              type="text"
              placeholder="Search by name, admission no., email, phone..."
              allowedSpecialChars="/-():@\_."
              value={tableSearchQuery}
              onChange={(value) => onTableSearchChange(value as string)}
              fullWidth
            />
          </div>
          <ExportMenu
            model="school.alumni"
            userId={Number(localStorage.getItem('userId')) || 1}
            fields={[
              "admission_no",
              "student_name",
              "gender",
              "current_email",
              "current_phone",
              "pass_out_class.name",
              "pass_out_section.name",
              "occupation",
              "address"
            ]}
            filters={buildExportFilters()}
            fileName="alumni_export"
            tableRef={tableRef}
            options={['csv', 'excel', 'pdf', 'print']}
            disabled={loading || data.length === 0}
          />
        </div>
      </Flex>

      {/* Custom Table */}
      <div ref={tableRef} className="overflow-x-auto">
        {actions?.includes("VIEW") && (
          <CustomTable
            columns={columns}
            data={processedData}
            loading={loading}
            pagination={pagination}
            totalItems={totalCount}
            onPaginationChange={onPaginationChange}
            className="min-w-[800px] w-full"
            maxHeight="600px"
          />
        )}
      </div>
    </div>
  );
}
