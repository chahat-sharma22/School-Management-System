"use client";

import React from "react";
import { RiDeleteBin5Fill, RiEdit2Fill } from "react-icons/ri";
import { TbUserScan } from "react-icons/tb";
import { calculateDays, formatDateToDDMMYYYY } from "../utils";

export const buildStudentColumns = (
  handleEditClick: (row: any) => void,
  handleDeleteClick: (id: number) => void,
  t: (key: string) => string
) => [
  { header: t('humanResource.applyLeave.table.class'), accessor: "class_name" },
  { header: t('humanResource.applyLeave.table.section'), accessor: "section_name" },
  { header: t('humanResource.applyLeave.table.applyDate'), accessor: "apply_date", cell: (v: any) => formatDateToDDMMYYYY(v) },
  { header: t('humanResource.applyLeave.table.fromDate'), accessor: "from_date", cell: (v: any) => formatDateToDDMMYYYY(v) },
  { header: t('humanResource.applyLeave.table.toDate'), accessor: "to_date", cell: (v: any) => formatDateToDDMMYYYY(v) },
  { header: t('humanResource.applyLeave.table.reason'), accessor: "reason" },
  {
    header: t('humanResource.applyLeave.table.status'),
    accessor: "status",
    cell: (value: unknown) => {
      const status = String(value).toLowerCase();
      let bg = "";
      if (status === "pending") bg = "bg-amber-100 text-amber-600";
      else if (status === "approved") bg = "bg-lime-100 text-lime-600";
      else if (["denied", "rejected"].includes(status)) bg = "bg-red-100 text-red-600";
      else bg = "bg-gray-300 text-black";
      return <span className={`px-3 py-1 rounded-full text-xs font-semibold ${bg}`}>{String(value)}</span>;
    },
  },
  {
    header: t('humanResource.applyLeave.table.action'),
    accessor: "action",
    cell: (_: unknown, row: any) => (
      <div className="flex gap-2">
        <button type="button" title={t('humanResource.common.edit')} className="cursor-pointer" onClick={() => handleEditClick(row)}>
          <RiEdit2Fill size={22} className="text-gray-400 hover:text-[#4E99AD]" />
        </button>
        {String(row.status).toLowerCase() === "pending" && (
          <button type="button" title={t('humanResource.common.delete')} className="cursor-pointer" onClick={() => handleDeleteClick(row.id)}>
            <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
          </button>
        )}
      </div>
    ),
  },
];

export const buildStaffColumns = (
  staffList: Array<{ id: number; first_name: string; last_name: string }>,
  leaveTypes: Array<{ id: number; name: string }>,
  handleViewDetails: (row: any) => void,
  handleDeleteClick: (id: number) => void,
  t: (key: string) => string
) => [
  {
    header: t('humanResource.applyLeave.table.staff'),
    accessor: "staff_name",
    cell: (_: unknown, row: any) => {
      const staffId = row.staff_name;
      const staff = staffList.find((s) => s.id === staffId);
      const staffName = staff ? `${staff.first_name} ${staff.last_name}`.trim() : t('humanResource.applyLeave.table.notAvailable');
      return <span>{staffName}</span>;
    },
  },
  {
    header: t('humanResource.applyLeave.table.leaveType'),
    accessor: "leave_type",
    cell: (_: unknown, row: any) => {
      const leaveTypeId = row.leave_type;
      const leaveType = leaveTypes.find((lt) => lt.id === leaveTypeId);
      const leaveTypeName = leaveType ? leaveType.name : t('humanResource.applyLeave.table.notAvailable');
      return <span>{leaveTypeName}</span>;
    },
  },
  {
    header: t('humanResource.applyLeave.table.leaveDates'),
    accessor: "leaveDates",
    cell: (_: unknown, row: any) => {
      const from = row.leave_from || row.from;
      const to = row.leave_to || row.to;
      const formattedFrom = formatDateToDDMMYYYY(from);
      const formattedTo = formatDateToDDMMYYYY(to);
      const notAvailable = t('humanResource.applyLeave.table.notAvailable');
      return formattedFrom !== "N/A" && formattedTo !== "N/A" ? (
        <span className="whitespace-nowrap">{formattedFrom} ~ {formattedTo}</span>
      ) : (
        notAvailable
      );
    },
  },
  {
    header: t('humanResource.applyLeave.table.days'),
    accessor: "days",
    className: "flex justify-center w-full",
    cell: (_: unknown, row: any) => {
      const from = row.leave_from || row.from;
      const to = row.leave_to || row.to;
      const days = calculateDays(from, to);
      const notAvailable = t('humanResource.applyLeave.table.notAvailable');
      return days > 0 ? <span className="flex justify-center">{days}</span> : <span className="">{notAvailable}</span>;
    },
  },
  {
    header: t('humanResource.applyLeave.table.applyDate'),
    accessor: "apply_date",
    cell: (_: unknown, row: any) => {
      const applyDate = row.apply_date || row.applyDate || row.created_date || row.date || null;
      const formattedDate = formatDateToDDMMYYYY(applyDate);
      const notAvailable = t('humanResource.applyLeave.table.notAvailable');
      return <span>{formattedDate === "N/A" ? notAvailable : formattedDate}</span>;
    },
  },
  {
    header: t('humanResource.applyLeave.table.status'),
    accessor: "status",
    cell: (value: unknown) => {
      const status = String(value);
      let bg = "";
      if (status === "Pending") bg = "bg-amber-100 text-amber-600";
      else if (status === "approved" || status === "Approved") bg = "bg-lime-100 text-lime-600";
      else if (status === "denied" || status === "rejected" || status === "Denied" || status === "Rejected") bg = "bg-red-100 text-red-600";
      else bg = "bg-gray-300 text-black";
      return <span className={`px-3 py-1 rounded-full text-xs font-semibold ${bg}`}>{status}</span>;
    },
  },
  {
    header: t('humanResource.applyLeave.table.action'),
    accessor: "action",
    cell: (_: unknown, row: any) => (
      <div className="flex gap-2">
        <button type="button" title={t('humanResource.common.view')} className="cursor-pointer" onClick={() => handleViewDetails(row)}>
          <TbUserScan size={22} className="text-gray-400 hover:text-[#4E99AD]" />
        </button>
        {row.status === "Pending" && (
          <button type="button" title={t('humanResource.common.delete')} className="cursor-pointer" onClick={() => handleDeleteClick(row.id)}>
            <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
          </button>
        )}
      </div>
    ),
  },
];


