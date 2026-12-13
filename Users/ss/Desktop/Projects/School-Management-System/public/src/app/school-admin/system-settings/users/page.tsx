"use client";

import React, { useEffect, useState, useRef } from "react";
import { MdPeople } from "react-icons/md";
import { Input } from "@/components/ui/Input";
import CommonTable from "@/components/ui/CommonTable";
import toast from "react-hot-toast";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { FormField } from "@/components/forms/FormField";
import ExportMenu from "@/components/ui/ExportMenu";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import Toast from "@/components/ui/Toast";
import {
  fetchStudents,
  fetchStudentsCount,
  fetchParents,
  fetchParentsCount,
  fetchStaffs,
  fetchStaffsCount,
  updateActiveStatus
} from "@/lib/api/system-settings/user";
import { useTranslation } from "react-i18next";

export default function UsersListPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedType, setSelectedType] = useState<"student" | "parent" | "staff">("student");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalItems, setTotalItems] = useState(0);
  const [currentTab, setCurrentTab] = useState(0);
  const tableRef = useRef<HTMLDivElement>(null);

  const typeMap: ("student" | "parent" | "staff")[] = ["student", "parent", "staff"];

  useEffect(() => {
    loadData();
  }, [selectedType, currentPage, pageSize, search, t]);

  const handleTabChange = (_: any, newValue: number) => {
    setCurrentTab(newValue);
    setSelectedType(typeMap[newValue]);
    setCurrentPage(1);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const offset = (currentPage - 1) * pageSize;

      let dataRes, countRes;

      if (selectedType === "student") {
        const filters: any[] = search
          ? [
              [
                "OR",
                ["first_name", "ilike", `%${search}%`],
                ["admission_no", "ilike", `%${search}%`],
                ["mobile_number", "ilike", `%${search}%`],
                ["class_.name", "ilike", `%${search}%`],
                ["section.name", "ilike", `%${search}%`],
                ["parents.father_name", "ilike", `%${search}%`]
              ]
            ]
          : [];
        [dataRes, countRes] = await Promise.all([
          fetchStudents(offset, pageSize, filters),
          fetchStudentsCount(filters)
        ]);
      } else if (selectedType === "parent") {
        const filters: any[] = search
          ? [["OR", ["guardian_name", "ilike", `%${search}%`], ["guardian_phone", "ilike", `%${search}%`]]]
          : [];
        [dataRes, countRes] = await Promise.all([fetchParents(offset, pageSize, filters), fetchParentsCount(filters)]);
      } else {
        const filters: any[] = search
          ? [
              [
                "OR",
                ["staff_id", "ilike", `%${search}%`],
                ["first_name", "ilike", `%${search}%`],
                ["phone", "ilike", `%${search}%`],
                ["email", "ilike", `%${search}%`],
                ["department.name", "ilike", `%${search}%`],
                ["designation.name", "ilike", `%${search}%`],
                ["role.name", "ilike", `%${search}%`]
              ]
            ]
          : [];
        [dataRes, countRes] = await Promise.all([fetchStaffs(offset, pageSize, filters), fetchStaffsCount(filters)]);
      }

      let list = Array.isArray(dataRes?.result) ? dataRes.result : dataRes || [];

      list = list.map((item: any) => {
        if (selectedType === "student") {
          return {
            id: item.id,
            admission_no: item.admission_no,
            first_name: item.first_name,
            mobile_number: item.mobile_number || "",
            father_name: item["parents."]?.[0]?.father_name || "",
            class_section: `${item["class_."]?.name || ""} (${item["section."]?.name || ""})`,
            is_active: item.is_active
          };
        } else if (selectedType === "parent") {
          return {
            id: item.id,
            guardian_name: item.guardian_name,
            guardian_phone: item.guardian_phone,
            is_active: item.is_active
          };
        } else {
          return {
            id: item.id,
            staff_id: item.staff_id,
            first_name: item.first_name || "",
            email: item.email,
            role: item["role."]?.name || "",
            designation: item["designation."]?.name || "",
            department: item["department."]?.name || "",
            phone: item.phone || "",
            is_active: item.is_active
          };
        }
      });

      const total = typeof countRes?.result === "number" ? countRes.result : countRes || 0;

      setRecords(list);
      setTotalItems(total);
    } catch (err: any) {
      console.error(err);
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("usersList.toast.fetchError")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setCurrentPage(1);
  };

  const handleToggle = async (id: number, currentStatus: boolean, first_name: string) => {
    try {
      await updateActiveStatus(selectedType, id, !currentStatus);
      const statusKey = !currentStatus ? "activated" : "deactivated";
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("usersList.toast.updateSuccess")}
          subText={t("usersList.toast.updateSuccessSub", {
            name: first_name,
            status: t(`usersList.status.${statusKey}`)
          })}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      loadData();
    } catch (err: any) {
      console.error(err);
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("usersList.toast.updateError")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const renderToggle = (isActive: boolean, row: any) => (
    <div
      onClick={() => handleToggle(row.id, isActive, row.first_name)}
      className={`w-12 h-6 flex items-center rounded-full p-1 cursor-pointer transition-all duration-300 ${
        isActive ? "bg-green-500 justify-end" : "bg-gray-400 justify-start"
      }`}
    >
      <div className="w-4 h-4 bg-white rounded-full shadow-md" />
    </div>
  );

  const renderColumns = () => {
    if (selectedType === "student") {
      return [
        { header: t("usersList.columns.student.admissionNo"), accessor: "admission_no", className: "w-1/6 text-xs" },
        { header: t("usersList.columns.student.name"), accessor: "first_name", className: "w-1/5 text-xs" },
        { header: t("usersList.columns.student.class"), accessor: "class_section", className: "w-1/6 text-xs" },
        { header: t("usersList.columns.student.fatherName"), accessor: "father_name", className: "w-1/6 text-xs" },
        { header: t("usersList.columns.student.mobile"), accessor: "mobile_number", className: "w-1/6 text-xs" },
        {
          header: t("usersList.columns.student.active"),
          accessor: "is_active",
          className: "w-1/6 text-xs text-center",
          cell: (_: any, row: any) => renderToggle(row.is_active, row)
        }
      ];
    }

    if (selectedType === "parent") {
      return [
        { header: t("usersList.columns.parent.guardianName"), accessor: "guardian_name", className: "w-1/3 text-xs" },
        { header: t("usersList.columns.parent.phone"), accessor: "guardian_phone", className: "w-1/3 text-xs" },
        {
          header: t("usersList.columns.parent.active"),
          accessor: "is_active",
          className: "w-1/3 text-xs text-center",
          cell: (_: any, row: any) => renderToggle(row.is_active, row)
        }
      ];
    }

    return [
      { header: t("usersList.columns.staff.staffId"), accessor: "staff_id", className: "w-1/4 text-xs" },
      { header: t("usersList.columns.staff.staffName"), accessor: "first_name", className: "w-1/4 text-xs" },
      { header: t("usersList.columns.staff.email"), accessor: "email", className: "w-1/4 text-xs" },
      { header: t("usersList.columns.staff.role"), accessor: "role", className: "w-1/4 text-xs" },
      { header: t("usersList.columns.staff.designation"), accessor: "designation", className: "w-1/4 text-xs" },
      { header: t("usersList.columns.staff.department"), accessor: "department", className: "w-1/4 text-xs" },
      { header: t("usersList.columns.staff.phone"), accessor: "phone", className: "w-1/4 text-xs" },
      {
        header: t("usersList.columns.staff.active"),
        accessor: "is_active",
        className: "w-1/6 text-xs text-center",
        cell: (_: any, row: any) => renderToggle(row.is_active, row)
      }
    ];
  };

  return (
    <Stack gap={4}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        {/* HEADER */}
        <Flex className="flex-col md:flex-row md:items-center md:justify-between p-4 gap-4">
          <div className="flex items-center gap-4">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3">
              <MdPeople size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("usersList.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("usersList.subTitle")}
              </div>
            </div>
          </div>

          {/* Tabs + Search/Export */}
          <Flex className="items-center gap-4 flex-wrap w-full md:w-auto">
            <Tabs value={currentTab} onChange={handleTabChange} aria-label="Users Tabs" sx={{ minHeight: 0 }}>
              <Tab label={t("usersList.tabs.student")} />
              <Tab label={t("usersList.tabs.parent")} />
              <Tab label={t("usersList.tabs.staff")} />
            </Tabs>

            <Flex className="ml-auto gap-2">
              <FormField>
                <Input
                  placeholder={t("usersList.searchPlaceholder", { type: t(`usersList.tabs.${selectedType}`) })}
                  value={search}
                  onChange={handleSearch}
                  className="h-10"
                />
              </FormField>
              <ExportMenu
                model={`school.${selectedType}`}
                userId={Number(localStorage.getItem("userId") ?? "1")}
                fields={["first_name"]}
                fileName={`${selectedType}_list`}
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
                disabled={loading || records.length === 0}
              />
            </Flex>
          </Flex>
        </Flex>

        {/* TABLE */}
        <div className="p-4">
          {loading ? (
            <div className="flex justify-center items-center min-h-[200px] text-gray-400 text-lg font-medium">
              {t("usersList.loading")}
            </div>
          ) : records.length > 0 ? (
            <div ref={tableRef} className="table-print-container">
              <CommonTable
                columns={renderColumns()}
                data={records}
                loading={loading}
                currentPage={currentPage}
                pageSize={pageSize}
                totalItems={totalItems}
                onPageChange={(page) => setCurrentPage(page)}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setCurrentPage(1);
                }}
              />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center min-h-[200px] text-gray-400 text-lg font-medium">
              {t("usersList.noRecords")}
            </div>
          )}
        </div>
      </section>
    </Stack>
  );
}
