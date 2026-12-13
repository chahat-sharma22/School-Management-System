"use client";

import React, { useState, useEffect, useMemo } from "react";
import Card from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/forms/FormField";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import Button from "@/components/ui/Button";
import Stack from "@/components/ui/Stack";
import { LiaBookSolid } from "react-icons/lia";
import Flex from "@/components/ui/Flex";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import toast from 'react-hot-toast';
import Toast from '@/components/ui/Toast';
import RadioButton from '@/components/ui/RadioButton';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { PiExam, PiExamFill  } from "react-icons/pi";
import { useTranslation } from "react-i18next";

interface MarksDivisionRow {
  [key: string]: unknown;
  id: number;
  name: string;
  percentageFrom: string;
  percentageTo: string;
}

export default function MarksDivisionsPage() {
  const { t } = useTranslation();
  const [divisionName, setDivisionName] = useState("");
  const [percentageFrom, setPercentageFrom] = useState("");
  const [percentageTo, setPercentageTo] = useState("");
  const [allMarksDivisions, setAllMarksDivisions] = useState<MarksDivisionRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  
  // Edit mode state
  const [isEditing, setIsEditing] = useState(false);
  const [editingDivision, setEditingDivision] = useState<MarksDivisionRow | null>(null);
  const [originalDivisionName, setOriginalDivisionName] = useState("");
  const [originalPercentageFrom, setOriginalPercentageFrom] = useState("");
  const [originalPercentageTo, setOriginalPercentageTo] = useState("");
  
  // Delete modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [divisionToDelete, setDivisionToDelete] = useState<MarksDivisionRow | null>(null);
  
  // Save confirmation modal state
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [pendingDivisionData, setPendingDivisionData] = useState<{
    name: string;
    percentageFrom: string;
    percentageTo: string;
  } | null>(null);

  // Mock data for demonstration
  const mockMarksDivisions: MarksDivisionRow[] = [
    { id: 1, name: "First Division", percentageFrom: "90", percentageTo: "100" },
    { id: 2, name: "Second Division", percentageFrom: "75", percentageTo: "89" },
    { id: 3, name: "Third Division", percentageFrom: "60", percentageTo: "74" },
    { id: 4, name: "Pass Division", percentageFrom: "40", percentageTo: "59" },
  ];

  const fetchMarksDivisionsData = async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
      setAllMarksDivisions(mockMarksDivisions.sort((a: MarksDivisionRow, b: MarksDivisionRow) => b.id - a.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : t("examination.marksDivisions.toast.fetchFailed"));
    } finally {
      setLoading(false);
    }
  };

  // Fetch marks divisions on mount
  useEffect(() => {
    fetchMarksDivisionsData();
  }, []);

  // Filtered marks divisions for search
  const filteredMarksDivisions = useMemo(() => {
    if (!search.trim()) return allMarksDivisions;
    return allMarksDivisions.filter((s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.percentageFrom.toLowerCase().includes(search.toLowerCase()) ||
      s.percentageTo.toLowerCase().includes(search.toLowerCase())
    );
  }, [search, allMarksDivisions]);

  // Handle search functionality
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  // Handle form submission for both add and edit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedDivisionName = divisionName.trim();
    const trimmedPercentageFrom = percentageFrom.trim();
    const trimmedPercentageTo = percentageTo.trim();
    
    if (!trimmedDivisionName || !trimmedPercentageFrom || !trimmedPercentageTo) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.marksDivisions.form.errors.allFieldsRequired")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      return;
    }

    // Validate percentage ranges
    const fromNum = parseFloat(trimmedPercentageFrom);
    const toNum = parseFloat(trimmedPercentageTo);
    
    if (isNaN(fromNum) || isNaN(toNum)) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.marksDivisions.form.errors.invalidPercentage")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      return;
    }

    if (fromNum < 0 || fromNum > 100 || toNum < 0 || toNum > 100) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.marksDivisions.form.errors.percentageRange")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      return;
    }

    if (fromNum >= toNum) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.marksDivisions.form.errors.percentageFromLessThanTo")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      return;
    }
    
    if (isEditing) {
      // Show save confirmation modal for editing
      setPendingDivisionData({
        name: trimmedDivisionName,
        percentageFrom: trimmedPercentageFrom,
        percentageTo: trimmedPercentageTo,
      });
      setSaveModalOpen(true);
    } else {
      // Direct submission for adding new division
      await performSave(trimmedDivisionName, trimmedPercentageFrom, trimmedPercentageTo);
    }
  };

  const performSave = async (name: string, percentageFrom: string, percentageTo: string) => {
    setSubmitting(true);
    try {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      if (isEditing && editingDivision) {
        // Update existing division in mock data
        const updatedDivisions = allMarksDivisions.map(division => 
          division.id === editingDivision.id 
            ? { ...division, name, percentageFrom, percentageTo }
            : division
        );
        setAllMarksDivisions(updatedDivisions);
        
        toast.custom((toastId) => (
          <Toast
            type="success"
            message={t("examination.marksDivisions.toast.updateSuccess")}
            subText={name}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
      } else {
        // Add new division to mock data
        const newDivision: MarksDivisionRow = {
          id: Math.max(...allMarksDivisions.map(s => s.id), 0) + 1,
          name,
          percentageFrom,
          percentageTo,
        };
        setAllMarksDivisions([newDivision, ...allMarksDivisions]);
        
        toast.custom((toastId) => (
          <Toast
            type="info"
            message={t("examination.marksDivisions.toast.createSuccess")}
            subText={name}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
      }
      
      handleCancelEdit();
    } catch (err: unknown) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={isEditing ? t("examination.marksDivisions.toast.updateFailed") : t("examination.marksDivisions.toast.createFailed")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setSubmitting(false);
    }
  };

  const confirmSave = async () => {
    if (pendingDivisionData) {
      await performSave(pendingDivisionData.name, pendingDivisionData.percentageFrom, pendingDivisionData.percentageTo);
    }
    setSaveModalOpen(false);
    setPendingDivisionData(null);
  };

  const handleEdit = (division: MarksDivisionRow) => {
    setIsEditing(true);
    setEditingDivision(division);
    setDivisionName(division.name);
    setPercentageFrom(division.percentageFrom);
    setPercentageTo(division.percentageTo);
    setOriginalDivisionName(division.name);
    setOriginalPercentageFrom(division.percentageFrom);
    setOriginalPercentageTo(division.percentageTo);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingDivision(null);
    setDivisionName("");
    setPercentageFrom("");
    setPercentageTo("");
    setOriginalDivisionName("");
    setOriginalPercentageFrom("");
    setOriginalPercentageTo("");
  };

  const openDeleteModal = (division: MarksDivisionRow) => {
    setDivisionToDelete(division);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!divisionToDelete) return;
    setLoading(true);
    try {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Remove division from mock data
      const updatedDivisions = allMarksDivisions.filter(division => division.id !== divisionToDelete.id);
      setAllMarksDivisions(updatedDivisions);
      
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.marksDivisions.toast.deleteSuccess")}
          subText={divisionToDelete.name}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } catch {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.marksDivisions.toast.deleteFailed")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
      setDeleteModalOpen(false);
      setDivisionToDelete(null);
    }
  };

  // Check if there are changes in the form
  const hasChanges = 
    divisionName.trim() !== originalDivisionName ||
    percentageFrom.trim() !== originalPercentageFrom ||
    percentageTo.trim() !== originalPercentageTo;

  const columns: Column<MarksDivisionRow>[] = [
    {
      header: t("examination.marksDivisions.table.divisionName"),
      accessor: "name",
      cell: (_: unknown, row: MarksDivisionRow) => (
        <div className="text-gray-600">{row.name || t("examination.marksDivisions.table.na")}</div>
      ),
    },
    {
      header: t("examination.marksDivisions.table.percentageFrom"),
      accessor: "percentageFrom",
      cell: (_: unknown, row: MarksDivisionRow) => row.percentageFrom || t("examination.marksDivisions.table.na"),
    },
    {
      header: t("examination.marksDivisions.table.percentageUpto"),
      accessor: "percentageTo",
      cell: (_: unknown, row: MarksDivisionRow) => row.percentageTo || t("examination.marksDivisions.table.na"),
    },
    {
      header: t("examination.marksDivisions.table.actions"),
      accessor: "actions",
      cell: (_: unknown, row: MarksDivisionRow) => {
        return (
          <div className="flex items-center gap-4">
            <button
              type="button"
              title={t("examination.marksDivisions.table.edit")}
              className="cursor-pointer"
              onClick={() => handleEdit(row)}
              disabled={loading}
            >
              <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
            </button>
            <button
              type="button"
              title={t("examination.marksDivisions.table.delete")}
              className="cursor-pointer"
              onClick={() => openDeleteModal(row)}
              disabled={loading}
            >
              <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <div className="flex items-center p-4">
          <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
            <PiExam size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {isEditing ? t("examination.marksDivisions.form.editTitle") : t("examination.marksDivisions.form.addTitle")}
            </h2>
            <div className="text-[12.5px]  font-heading font-normal tracking-wide text-gray-400 mt-1">
              {isEditing 
                ? t("examination.marksDivisions.form.editingSubtitle", { name: divisionName || editingDivision?.name || "" })
                : t("examination.marksDivisions.form.addSubtitle")
              }
            </div>
          </div>
        </div>
        <form
          onSubmit={handleSubmit}
          className="max-w-screen-2xl w-full p-4 flex flex-col gap-4 justify-evenly items-center"
        >
          <Flex gap={4} className="w-full items-end">
            <FormField
              label={t("examination.marksDivisions.form.divisionName")}
              required
              className="flex-1"
            >
              <Input
                placeholder={t("examination.marksDivisions.form.divisionNamePlaceholder")}
                value={divisionName}
                onChange={(e) => setDivisionName(e.target.value)}
                className="flex-1"
              />
            </FormField>
            <FormField
              label={t("examination.marksDivisions.form.percentFrom")}
              required
              className="flex-1"
            >
              <Input
                type="number"
                min="0"
                max="100"
                step="0.01"
                placeholder={t("examination.marksDivisions.form.percentFromPlaceholder")}
                value={percentageFrom}
                onChange={(e) => setPercentageFrom(e.target.value)}
              />
            </FormField>
            <FormField
              label={t("examination.marksDivisions.form.percentUpto")}
              required
              className="flex-1"
            >
              <Input
                type="number"
                min="0"
                max="100"
                step="0.01"
                placeholder={t("examination.marksDivisions.form.percentUptoPlaceholder")}
                value={percentageTo}
                onChange={(e) => setPercentageTo(e.target.value)}
              />
            </FormField>
            <div className="pt-6 flex gap-2">
              {isEditing ? (
                <>
                  <button
                    type="submit"
                    disabled={!hasChanges || submitting}
                    className={`px-6 py-1.5 rounded ${
                      hasChanges && !submitting
                        ? "bg-[#4E99AD] text-white hover:bg-[#4E99AD]/80"
                        : "bg-gray-300 text-gray-500 cursor-not-allowed"
                    }`}
                  >
                    {submitting ? t("examination.marksDivisions.form.buttons.saving") : t("examination.marksDivisions.form.buttons.save")}
                </button>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    disabled={submitting}
                    className="px-6 py-1.5 rounded border border-gray-300 text-gray-700 hover:bg-gray-50"
                  >
                    {t("examination.marksDivisions.form.buttons.cancel")}
                  </button>
                </>
              ) : (
                <button
                  type="submit"
                  className="bg-[#4E99AD] text-white px-6 py-1.5 rounded"
                  disabled={submitting}
                >
                  {submitting ? t("examination.marksDivisions.form.buttons.adding") : t("examination.marksDivisions.form.buttons.add")}
                </button>
              )}
            </div>
          </Flex>
        </form>
      </section>
      
      <CommonTable<MarksDivisionRow>
        columns={columns}
        data={filteredMarksDivisions}
        loading={loading}
        title={t("examination.marksDivisions.list.title")}
        subTitle={t("examination.marksDivisions.list.subtitle")}
        icon={<PiExamFill size={22}/>}
        titleRight={(
          <FormField className="w-64">
            <Input
              placeholder={t("examination.marksDivisions.searchPlaceholder")}
              value={search}
              onChange={handleSearchChange}
              className="w-full h-10   placeholder:text-gray-400/60 placeholder:font-normal"
            />
          </FormField>
        )}
      />
      
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("examination.marksDivisions.confirm.deleteTitle")}
        message={t("examination.marksDivisions.confirm.deleteMessage", { name: divisionToDelete?.name || "" })}
        confirmLabel={t("examination.marksDivisions.confirm.deleteLabel")}
        cancelLabel={t("examination.marksDivisions.confirm.cancelLabel")}
      />
      
      <ConfirmModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        onConfirm={confirmSave}
        type="save"
        title={t("examination.marksDivisions.confirm.saveTitle")}
        message={t("examination.marksDivisions.confirm.saveMessage", { name: pendingDivisionData?.name || "" })}
        confirmLabel={t("examination.marksDivisions.confirm.saveLabel")}
        cancelLabel={t("examination.marksDivisions.confirm.cancelLabel")}
      />
    </Stack>
  );
}