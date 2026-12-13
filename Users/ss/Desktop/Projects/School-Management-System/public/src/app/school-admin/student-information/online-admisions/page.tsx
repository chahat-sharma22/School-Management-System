"use client";

import React from "react";
import Stack from "@/components/ui/Stack";
import Card from "@/components/ui/Card";
import CommonTable from "@/components/ui/CommonTable";
import Button from "@/components/ui/Button";

const mockAdmissions = [
  {
    referenceNo: "REF001",
    studentName: "John Doe",
    classSection: "Class 2 - A",
    parentsName: "Jane Doe / Michael Doe",
    dob: "2010-05-12",
    gender: "Male",
    category: "General",
    phone: "9876543210",
    formStatus: "Submitted",
    paymentStatus: "Paid",
    enrolled: "Yes",
    createdAt: "2024-06-01",
  },
  {
    referenceNo: "REF002",
    studentName: "Emily Smith",
    classSection: "Class 2 - B",
    parentsName: "Anna Smith / Robert Smith",
    dob: "2011-08-23",
    gender: "Female",
    category: "OBC",
    phone: "9123456780",
    formStatus: "Pending",
    paymentStatus: "Unpaid",
    enrolled: "No",
    createdAt: "2024-06-02",
  },
];

export default function OnlineAdmissionsPage() {
  const columns = [
    { header: "Ref No.", accessor: "referenceNo" },
    { header: "Student", accessor: "studentName" },
    { header: "Class", accessor: "classSection" },
    { header: "Parents", accessor: "parentsName" },
    { header: "DOB", accessor: "dob" },
    { header: "Gender", accessor: "gender" },
    { header: "Category", accessor: "category" },
    { header: "Contact", accessor: "phone" },
    { header: "Form ", accessor: "formStatus" },
    { header: "Payment ", accessor: "paymentStatus" },
    { header: "Enrolled", accessor: "enrolled" },
    { header: "Created At", accessor: "createdAt" },
    {
      header: "Action",
      accessor: "action",
      cell: () => (
        <div className="flex gap-2">
          <Button size="small" text="Edit" />
          <Button size="small" variant="outlined" text="Delete" />
        </div>
      ),
    },
  ];

  return (
    <Stack gap={6}>
      <Card title="Online Admission List" className="w-full">
        <CommonTable
          columns={columns}
          data={mockAdmissions}
          title={undefined}
        />
      </Card>
    </Stack>
  );
} 