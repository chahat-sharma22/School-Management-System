"use client";

import React, { useState, useEffect, useRef } from "react";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import {
  listStudentHouses,
  createStudentHouse,
  updateStudentHouse,
  deleteStudentHouse,
} from "@/lib/api/student-info/student-house";
import { FaHouseFlag } from "react-icons/fa6";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";

export default function StudentHousePage() {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [houses, setHouses] = useState<any[]>([]);
  const [filteredHouses, setFilteredHouses] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Student Information", "Student House")

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);


  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;
    if (tenantId) filters.push(["tenant", "=", Number(tenantId)]);
    if (search) {
      filters.push([
        "AND",
        [
          ["tenant", "=", Number(tenantId)],
          [
            "OR",
            ["name", "ilike", `%${search}%`],
            ["description", "ilike", `%${search}%`],
          ],
        ],
      ]);
    }
    return filters;
  };

  const fetchHouses = async (page = currentPage, size = pageSize, term = search) => {
    setLoading(true);
    try {
      const offset = (page - 1) * size;
      const domain: any[] = [];
      if (term.trim()) {
        domain.push(
          "OR",
          ["name", "ilike", `%${term}%`],
          ["description", "ilike", `%${term}%`]
        );
      }
      const res = await listStudentHouses(domain, offset, size);
      const fetched = Array.isArray(res?.result) ? res.result : [];
      setHouses(fetched);
      setFilteredHouses(fetched);
      setTotalItems(res.count || 0);
    } catch (e: any) {
      setError(e.message || t("studentInformation.studentHouse.Failed to fetch houses"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHouses();
  }, [currentPage, pageSize, search]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setCurrentPage(1);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (isEditMode && editingId) {
      setUpdateModalOpen(true);
    } else {
      await performCreate();
    }
  };

  const performCreate = async () => {
    setLoading(true);
    try {
      await createStudentHouse(name, description);
      toast.custom((tItem) => (
        <Toast
          type="info"
          message={t("studentInformation.studentHouse.Student house added!")}
          subText={name}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      setName("");
      setDescription("");
      fetchHouses();
    } catch (e: any) {
      setError(e.message || "Failed to create house");
    } finally {
      setLoading(false);
    }
  };

  const confirmUpdate = async () => {
    if (!editingId) return;
    setLoading(true);
    try {
      await updateStudentHouse(editingId, { name, description });
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("studentInformation.studentHouse.Student house updated!")}
          subText={name}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      setIsEditMode(false);
      setEditingId(null);
      setName("");
      setDescription("");
      fetchHouses();
    } catch (e: any) {
      setError(e.message || "Failed to update house");
    } finally {
      setLoading(false);
      setUpdateModalOpen(false);
    }
  };

  const handleEdit = (idx: number) => {
    const item = filteredHouses[idx];
    setName(item.name);
    setDescription(item.description);
    setIsEditMode(true);
    setEditingId(item.id);
  };

  const handleCancelEdit = () => {
    setIsEditMode(false);
    setEditingId(null);
    setName("");
    setDescription("");
  };

  const handleDelete = (idx: number) => {
    setDeleteIndex(idx);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (deleteIndex === null) return;
    const id = filteredHouses[deleteIndex].id;
    setLoading(true);
    try {
      await deleteStudentHouse(id);
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.studentHouse.Student house deleted!")}
          subText={filteredHouses[deleteIndex].name}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      fetchHouses();
    } catch (e: any) {
      setError(e.message || "Failed to delete house");
    } finally {
      setLoading(false);
      setDeleteModalOpen(false);
      setDeleteIndex(null);
    }
  };

  const columns = [
    { header: t("studentInformation.studentHouse.Name"), accessor: "name" },
    { header: t("studentInformation.studentHouse.Description"), accessor: "description" },
    {
      header: t("studentInformation.studentHouse.Action"),
      accessor: "action",
      cell: (_: any, row: any) => {
        const idx = filteredHouses.findIndex((h) => h.id === row.id);
        return (
          <div className="flex items-center gap-3">
            {actions?.includes("EDIT") && (
              <button onClick={() => handleEdit(idx)} title={t("studentInformation.studentHouse.Edit")}>
                <RiEdit2Fill size={20} className="text-gray-400 hover:text-lime-600" />
              </button>
            )}
            {actions?.includes("DELETE") && (
              <button onClick={() => handleDelete(idx)} title={t("studentInformation.studentHouse.Delete")}>
                <RiDeleteBin5Fill size={20} className="text-gray-400 hover:text-red-600" />
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <Stack gap={6}>
      {/* Add/Edit Form */}
      {(actions?.includes("EDIT") || actions?.includes("ADD")) && (
        <section className="bg-white p-6 rounded-lg shadow-md w-full max-w-screen-2xl">
        <div className="flex items-center mb-4">
          <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-3">
            <FaHouseFlag size={24} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {isEditMode
                ? t("studentInformation.studentHouse.Edit School House")
                : t("studentInformation.studentHouse.Add School House")}
            </h2>
            <p className="text-sm text-gray-400">
              {t("studentInformation.studentHouse.Create school house for students")}
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="flex gap-4 items-end">
          <FormField label={t("studentInformation.studentHouse.Name")} className="flex-1">
            <Input
              placeholder={t("studentInformation.studentHouse.Enter house name")}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </FormField>

          <FormField label={t("studentInformation.studentHouse.Description")} className="flex-1">
            <Input
              placeholder={t("studentInformation.studentHouse.Enter description")}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </FormField>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={loading}
              className="bg-[#4E99AD] text-white px-4 py-2 rounded-md"
            >
              {isEditMode
                ? actions?.includes("EDIT") && (t("studentInformation.studentHouse.Update"))
                : actions?.includes("ADD") && (t("studentInformation.studentHouse.Save"))}
            </button>
            {isEditMode && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="bg-gray-500 text-white px-4 py-2 rounded-md"
              >
                {t("studentInformation.studentHouse.Cancel")}
              </button>
            )}
          </div>
        </form>
      </section>
    )}

      {/* Houses Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3">
              <FaHouseFlag size={24} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                {t("studentInformation.studentHouse.House List")}
              </h2>
              <p className="text-[12.5px] text-gray-400">
                {t("studentInformation.studentHouse.View the House List")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 mt-3 md:mt-0">
            <Input
              placeholder={t("studentInformation.studentHouse.Search by house name or description")}
              value={search}
              onChange={handleSearchChange}
              className="w-64 h-10 placeholder:text-gray-400/60"
            />
            <ExportMenu
              model="school.house"
              userId={Number(localStorage.getItem("userId")) || 1}
              fields={["name", "description"]}
              options={["csv", "excel", "pdf", "print"]}
              tableRef={tableRef}
              filters={buildExportFilters(search)}
              disabled={loading || totalItems === 0}
            />
          </div>
        </div>

        <div ref={tableRef}>
          {actions?.includes("VIEW") && (
            <CommonTable
              columns={columns}
              data={filteredHouses}
              currentPage={currentPage}
              pageSize={pageSize}
              totalItems={totalItems}
              onPageChange={(p) => setCurrentPage(p)}
              onPageSizeChange={(s) => {
                setPageSize(s);
                setCurrentPage(1);
              }}
              loading={loading}
            />
          )}
        </div>
      </div>

      {error && <div className="text-center text-red-500 mt-4">{error}</div>}

      {/* Confirm Modals */}
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("studentInformation.studentHouse.Are you sure?")}
        message={t(
          "studentInformation.studentHouse.This action will delete the student house. You won't be able to revert this!"
        )}
        confirmLabel={t("studentInformation.studentHouse.Yes, delete it")}
        cancelLabel={t("studentInformation.studentHouse.Cancel")}
        type="delete"
      />

      <ConfirmModal
        isOpen={updateModalOpen}
        onClose={() => setUpdateModalOpen(false)}
        onConfirm={confirmUpdate}
        title={t("studentInformation.studentHouse.Are you sure?")}
        message={t(
          "studentInformation.studentHouse.This action will update the student house. Do you want to proceed?"
        )}
        confirmLabel={t("studentInformation.studentHouse.Yes, update it")}
        cancelLabel={t("studentInformation.studentHouse.Cancel")}
        type="save"
      />
    </Stack>
  );
}
