"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { MdSettings, MdAdd } from "react-icons/md";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import CustomTable from "@/shared/core/CustomTable";
import { debounce } from 'lodash';
import toast from 'react-hot-toast';
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { FormField } from "@/components/forms/FormField";
import Toast from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import ExportMenu from "@/components/ui/ExportMenu";
import { RiEdit2Fill, RiDeleteBin5Fill, RiReservedFill } from "react-icons/ri";
import { CircularProgress } from "@mui/material";
import Tooltip from "@mui/material/Tooltip";
import Switch from "@mui/material/Switch";
import SettingForm from "./SettingForm";
import { fetchTenants, deleteTenant, createTenant, updateTenant} from "@/shared/services/multi-branch/setting";
import { useTenantStore } from "@/lib/store/tenantStore";
import { getCurrentTenantId } from "@/lib/utils";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";


export default function SettingPage(): JSX.Element {
  const { t } = useTranslation();
  // Initialize state variables for table functionality
  const [searchQuery, setSearchQuery] = useState("");
  const [dataList, setDataList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<any | null>(null);
  const [confirmState, setConfirmState] = useState<{ 
    open: boolean; 
    type: "delete" | "toggle"; 
    row?: any; 
    nextActive?: boolean 
  }>({ open: false, type: "delete" });
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const [total, setTotal] = useState(0);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" } | null>(null);
  const searchQueryRef = useRef("");
  const tableRef = useRef<HTMLDivElement>(null);
  // Add form modal state
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [formMode, setFormMode] = useState<"add" | "edit">("add");
  const [editingItem, setEditingItem] = useState<any>(null);
  const actions = getModuleActions("Multi Branch", "Setting");

  // === setAllTenants function to refresh tenants after create/update
  const {setAllTenants} = useTenantStore();

  // Get current tenant ID from utils (supports both Zustand store and localStorage)
  const currentTenantId = getCurrentTenantId();

  // Sync searchQueryRef with searchQuery state
  useEffect(() => {
    searchQueryRef.current = searchQuery;
  }, [searchQuery]);

  //  Implement debounced search functionality
  useEffect(() => {
    const handleSearchChange = debounce(() => {
      setPagination((prev) => JSON.parse(JSON.stringify({ ...prev, page: 1 })));
    }, 500);
    handleSearchChange();
    return (): void => {
      handleSearchChange.cancel();
    };
  }, [searchQuery]);

  // Create function to fetch data using real API
  const fetchData = useCallback((filter: any, offset: number, limit: number) => {
    setLoading(true);
    
    // Build search domain for API - use tenant. prefix for fields
    let searchDomain: any[] = [];
    if (filter && filter.length > 0 && searchQueryRef.current) {
      const searchTerm = searchQueryRef.current;
      searchDomain = [
        "OR",
        ["tenant.name", "ilike", `%${searchTerm}%`],
        ["tenant.institution_code", "ilike", `%${searchTerm}%`],
        ["tenant.city", "ilike", `%${searchTerm}%`],
        ["tenant.registration_number", "ilike", `%${searchTerm}%`],
      ];
    }

    fetchTenants(
      [
        "id",
        "tenant.name",
        "tenant.institution_type",
        "tenant.institution_code",
        "tenant.registration_number",
        "tenant.email",
        "tenant.phone",
        "tenant.alternate_phone",
        "tenant.website",
        "tenant.address",
        "tenant.city",
        "tenant.province",
        "tenant.postal_code",
        "tenant.municipality",
        "tenant.currency",
        "tenant.currency_symbol",
        "tenant.timezone",
        "tenant.is_active",
        "tenant.academic_year.session",
        "tenant.academic_year.start_date",
        "tenant.academic_year.end_date",
        "tenant.is_base_branch" 
      ],
      offset, 
      limit,
      searchDomain
    )
      .then((res) => {
        setTotal(res.count || 0);
        const list = Array.isArray(res.result) ? res.result : [];

        const dataWithoutHomeBranch = list.filter(tenant => tenant.is_base_branch !== true);
        setDataList(dataWithoutHomeBranch);

        // ==== Setting all branches in the Zustand store including home branch
        setAllTenants(list.map(tenant => ({
          id: tenant.id,
          name: tenant.name,
          email: tenant.email,
          current_session_id: tenant.current_session_id || tenant.academic_year?.id,
          currency: tenant.currency,
          currency_symbol: tenant.currency_symbol,
          is_base_branch: tenant.is_base_branch,
          institution_code: tenant.institution_code,
          is_active: tenant.is_active,
        })));

      })
      .catch((err: any) => {
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("multiBranchSetting.toast.loadFailed")}
            subText={err?.message || ""}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  // Load data when component mounts or pagination/search changes
  useEffect(() => {
    fetchData(
      searchQueryRef.current ? ["search"] : [],
      (pagination.page - 1) * pagination.limit,
      pagination.limit
    );
  }, [fetchData, pagination]);

  // Define table columns with Name, Code, City, Registration Number, and Actions
  const columns = [
    {
      header: t("multiBranchSetting.table.name"),
      accessor: "name",
      width: "200px",
      minWidth: "180px",
      // sortable: true,
      cell: (_: any, row: any) => <div className="text-sm font-medium">{row.name}</div>,
    },
    {
      header: t("multiBranchSetting.table.code"),
      accessor: "institution_code",
      width: "120px",
      minWidth: "100px",
      // sortable: true,
      align: "center" as const,
      cell: (_: any, row: any) => <div className="text-sm">{row.institution_code}</div>,
    },
    {
      header: t("multiBranchSetting.table.city"),
      accessor: "city",
      width: "150px",
      minWidth: "120px",
      // sortable: true,
      cell: (_: any, row: any) => <div className="text-sm">{row.city}</div>,
    },
    {
      header: t("multiBranchSetting.table.registrationNumber"),
      accessor: "registration_number",
      width: "180px",
      minWidth: "160px",
      // sortable: true,
      cell: (_: any, row: any) => <div className="text-sm">{row.registration_number}</div>,
    },
    {
      header: t("multiBranchSetting.table.actions"),
      accessor: "actions",
      width: "180px",
      minWidth: "160px",
      align: "left" as const,
      cell: (_: any, row: any) => (
        <div className="flex items-center gap-4">
          {actions?.includes("EDIT") && <button
            title="Edit"
            onClick={() => handleEditClick(row)}
            className="cursor-pointer"
            disabled={loading}
          >
            <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
          </button>}
          {/* Only show delete button if it's not the current tenant */}
          {/* {getZustandTenantId() && row.id !== getZustandTenantId() && (
            <button 
              title={t("common.delete")} 
              onClick={() => handleDeleteClick(row)} 
              className="cursor-pointer"
            >
              <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
            </button>
          )} */}
          {/* Only show toggle switch if it's not the current tenant */}
          {currentTenantId && row.id !== currentTenantId && (
            <Tooltip title={row.is_active ? "Deactivate tenant" : "Activate tenant"}>
              <Switch
                checked={!!row.is_active}
                onChange={() => setConfirmState({ 
                  open: true, 
                  type: "toggle", 
                  row, 
                  nextActive: !row.is_active 
                })}
                disabled={loading}
              />
            </Tooltip>
          )}
        </div>
      )
    }
  ];

  //  Implement search handler
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  // Implement sort handler
  const handleSort = (sortConfig: { key: string; direction: "asc" | "desc" }) => {
    setSortConfig(sortConfig);
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  // Implement action handlers with form modal
  const handleEditClick = (item: any) => {
    setEditingItem(item);
    setFormMode("edit");
    setFormModalOpen(true);
  };

  const handleDeleteClick = (item: any) => {
    setItemToDelete(item);
    setDeleteConfirmOpen(true);
  };

  //  Implement delete confirmation
  const confirmDelete = async () => {
    if (!itemToDelete) return;
    setLoading(true);
    
    try {
      await deleteTenant(itemToDelete.id);
      
      toast.custom((tItem) => (
        <Toast
          type="info"
          message={t("multiBranchSetting.toast.deleted")}
          subText={itemToDelete.name}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      
      // Refresh data
      fetchData(
        searchQueryRef.current ? ["search"] : [],
        (pagination.page - 1) * pagination.limit,
        pagination.limit
      );
      
      setItemToDelete(null);
      setDeleteConfirmOpen(false);
    } catch (err: any) {
      console.error("Delete error:", err);
      toast.custom((t) => (
        <Toast
          type="error"
          message="Failed to delete tenant"
          subText={err?.message || ""}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } finally {
      setConfirmState({ open: false, type: "delete" });
      setLoading(false);
    }
  };

  // Handle toggle and delete confirmations
  const handleConfirm = async () => {
    const { type, row, nextActive } = confirmState;
    if (!row) return setConfirmState({ open: false, type: "delete" });
    
    setLoading(true);
    try {
      if (type === "delete") {
        await deleteTenant(row.id);
        toast.custom((t) => (
          <Toast
            type="info"
            message="Tenant deleted!"
            subText={row.name}
            onClose={() => toast.dismiss(t.id)}
          />
        ));
      } else if (type === "toggle") {
        await updateTenant(row.id, { is_active: nextActive });
        toast.custom((t) => (
          <Toast
            type="success"
            message={nextActive ? "Tenant activated successfully" : "Tenant deactivated successfully"}
            subText={row.name}
            onClose={() => toast.dismiss(t.id)}
          />
        ));
      }
      
      // Refresh data after successful action
      fetchData(
        searchQueryRef.current ? ["search"] : [],
        (pagination.page - 1) * pagination.limit,
        pagination.limit
      );
    } catch (err: any) {
      console.error(`${type} error:`, err);
      toast.custom((t) => (
        <Toast
          type="error"
          message={`Failed to ${type === "delete" ? "delete" : nextActive ? "activate" : "deactivate"} tenant`}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } finally {
      setConfirmState({ open: false, type: "delete" });
      setLoading(false);
    }
  };

  // Implement add new button handler
  const handleAddNew = () => {
    setEditingItem(null);
    setFormMode("add");
    setFormModalOpen(true);
  };

  //  Handle form submission
  const handleFormSubmit = async (formData: any) => {
    setLoading(true);
    
    try {
      let result;
      
      if (formMode === "add") {
        // Create new tenant
        result = await createTenant(formData);
        
        // Handle create API response
        if (result && result.code === 201) {
          // success 
        } else {
          // Handle different error codes
          const errorMessage = result?.data?.details|| t("multiBranchSetting.toast.createFailed");
          console.error("Create API error:", result);
          throw new Error(errorMessage);
        }

      } else {
        // Update existing tenant - only send changed fields
        const changedFields = getChangedFields(editingItem, formData);
        
        if (Object.keys(changedFields).length === 0) {
          toast.custom((tItem) => (
            <Toast
              type="info"
              message={t("multiBranchSetting.toast.noChanges")}
              subText={t("multiBranchSetting.toast.noFieldsModified")}
              onClose={() => toast.dismiss(tItem.id)}
            />
          ));
          setLoading(false);
          return;
        }
        
        result = await updateTenant(editingItem.id, changedFields);
      }

      // Show success toast with appropriate message
      const successMessage = formMode === "add" 
        ? (result?.message || t("multiBranchSetting.toast.created"))
        : t("multiBranchSetting.toast.updated");
        
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={successMessage}
          subText={formData.name}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      
      // Refresh data after successful submission
      fetchData(
        searchQueryRef.current ? ["search"] : [],
        (pagination.page - 1) * pagination.limit,
        pagination.limit
      );
    } catch (err: any) {
      console.error("Form submission error:", err);
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={
            formMode === "add"
              ? t("multiBranchSetting.toast.createFailed")
              : t("multiBranchSetting.toast.updateFailed")
          }
          subText={err?.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  // Helper function to get only changed fields
  const getChangedFields = (originalData: any, newData: any) => {
    const changedFields: any = {};
    
    // Compare each field and only include changed ones
    Object.keys(newData).forEach(key => {
      if (originalData && originalData[key] !== newData[key]) {
        changedFields[key] = newData[key];
      }
    });
    
    return changedFields;
  };

  // Handle form modal close
  const handleFormClose = () => {
    setFormModalOpen(false);
    setEditingItem(null);
  };

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        {/*  Add header with icon, title, search bar, add button, and export menu */}
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
              <MdSettings size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("multiBranchSetting.header.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("multiBranchSetting.header.subtitle")}
              </div>
            </div>
          </div>
          
          <div className="flex flex-1 justify-end items-end gap-4">
            <div className="w-full md:w-auto max-w-lg">
              <FormField>
                <Input
                  placeholder={t("multiBranchSetting.searchPlaceholder")}
                  value={searchQuery}
                  onChange={handleSearch}
                  className="w-full h-10"
                />
              </FormField>
            </div>
            {actions?.includes("ADD") && <Button
              text={t("common.add")}
              onClick={handleAddNew}
              className="mb-2 h-10 px-6 !bg-[#4E99AD] text-white"
            />}
          </div>

          <div className="flex justify-end -ml-2">
            <ExportMenu
              model="school.tenant"
              userId={Number(localStorage.getItem('userId')) || 1}
              filters={["users", "=", Number(localStorage.getItem('userId'))]}
              fields={[
                "name",
                "institution_code", 
                "city",
                "registration_number"
              ]}
              options={['csv', 'excel', 'pdf', 'print']}
              tableRef={tableRef}
            />
          </div>
        </Flex>

        {/*  Add table with CustomTable component */}
        <div className="p-4 overflow-x-auto">
          <div ref={tableRef} className="table-print-container">
            <CustomTable
              columns={columns}
              data={dataList}
              loading={loading}
              pagination={pagination}
              totalItems={total}
              onPaginationChange={setPagination}
              // onSort={handleSort}
              defaultSort={sortConfig || undefined}
              className="min-w-[800px] w-full"
              maxHeight="600px"
            />
          </div>
        </div>
      </section>

      {/*  Add confirmation modal for delete and toggle */}
      <ConfirmModal
        isOpen={confirmState.open}
        onClose={() => setConfirmState({ open: false, type: "delete" })}
        onConfirm={handleConfirm}
        title={confirmState.type === "delete" 
          ? "Delete Item" 
          : confirmState.nextActive 
          ? "Activate Tenant" 
          : "Deactivate Tenant"}
        message={confirmState.type === "delete" 
          ? "Are you sure you want to delete this item?" 
          : `Are you sure you want to ${confirmState.nextActive ? "activate" : "deactivate"} this tenant?`}
        confirmLabel={confirmState.type === "delete" 
          ? "Yes, delete it" 
          : confirmState.nextActive 
          ? "Yes, activate" 
          : "Yes, deactivate"}
        cancelLabel="Cancel"
        type={confirmState.type === "delete" ? "delete" : "save"}
      />

      {/*  Add form modal */}
      <SettingForm
        isOpen={formModalOpen}
        onClose={handleFormClose}
        onSubmit={handleFormSubmit}
        mode={formMode}
        initialData={editingItem}
      />
    </Stack>
  );
}