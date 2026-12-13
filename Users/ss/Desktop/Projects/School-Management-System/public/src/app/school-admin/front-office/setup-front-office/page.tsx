"use client";

import React, { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { 
  ClipboardList, 
  FileText, 
  Users, 
  MessageSquare,
} from "lucide-react";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import { 
  Purpose, 
  ComplaintType, 
  Source, 
  Reference,
  listPurposes,
  createPurpose,
  updatePurpose,
  deletePurpose,
  listComplaintTypes,
  createComplaintType,
  updateComplaintType,
  deleteComplaintType,
  listSources,
  createSource,
  updateSource,
  deleteSource,
  listReferences,
  createReference,
  updateReference,
  deleteReference
} from "@/lib/api/front-office/setup-front-office";
import { showErrorToast } from "@/lib/utils";
import toast from "react-hot-toast";
import { MdOutlineBusiness } from "react-icons/md";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import Spinner from "@/components/ui/Spinner";
import Confirmation from "@/components/ui/ConfirmModal";
import Toast from "@/components/ui/Toast";
import ExportMenu from "@/components/ui/ExportMenu";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

type TabType = "purpose" | "complaint-type" | "source" | "reference";

interface TabConfig {
  key: TabType;
  label: string;
  icon: React.ReactNode;
  api: {
    list: any;
    create: any;
    update: any;
    delete: any;
  };
}

const tabConfigs: TabConfig[] = [
  {
    key: "purpose",
    label: "Purpose",
    icon: <ClipboardList size={20} />,
    api: {
      list: listPurposes,
      create: createPurpose,
      update: updatePurpose,
      delete: deletePurpose,
    },
  },
  {
    key: "complaint-type",
    label: "Complaint Type",
    icon: <MessageSquare size={20} />,
    api: {
      list: listComplaintTypes,
      create: createComplaintType,
      update: updateComplaintType,
      delete: deleteComplaintType,
    },
  },
  {
    key: "source",
    label: "Source",
    icon: <FileText size={20} />,
    api: {
      list: listSources,
      create: createSource,
      update: updateSource,
      delete: deleteSource,
    },
  },
  {
    key: "reference",
    label: "Reference",
    icon: <Users size={20} />,
    api: {
      list: listReferences,
      create: createReference,
      update: updateReference,
      delete: deleteReference,
    },
  },
];

const STORAGE_KEY_TAB = "frontOfficeActiveTab";
const STORAGE_KEY_PAGE = "frontOfficeCurrentPage";

export default function SetupFrontOfficePage() {
  const { t: t$ } = useTranslation();
  // Initialize activeTab from localStorage if available
  const [activeTab, setActiveTab] = useState<TabType>(() => {
    if (typeof window !== "undefined") {
      const savedTab = localStorage.getItem(STORAGE_KEY_TAB) as TabType | null;
      if (savedTab && tabConfigs.some(c => c.key === savedTab)) {
        return savedTab;
      }
    }
    return "purpose";
  });
  // Initialize currentPage from localStorage if available
  const [currentPage, setCurrentPage] = useState(() => {
    if (typeof window !== "undefined") {
      const savedPage = localStorage.getItem(STORAGE_KEY_PAGE);
      if (savedPage) {
        const pageNum = parseInt(savedPage, 10);
        if (!isNaN(pageNum) && pageNum > 0) {
          return pageNum;
        }
      }
    }
    return 1;
  });
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalItems, setTotalItems] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [editingItem, setEditingItem] = useState<any>(null);
  const [formData, setFormData] = useState({ name: "", description: "" });
  const [formLoading, setFormLoading] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<number | null>(null);

  const activeConfig = tabConfigs.find(config => config.key === activeTab);
  const tableRef = useRef<HTMLDivElement>(null);
  const isInitialMount = useRef(true);
  const actions = getModuleActions("Front Office", "Setup Front Office");

  const labelFor = (key: TabType): string => {
    switch (key) {
      case "purpose":
        return t$("frontOffice.setup.tabs.purpose");
      case "complaint-type":
        return t$("frontOffice.setup.tabs.complaintType");
      case "source":
        return t$("frontOffice.setup.tabs.source");
      case "reference":
        return t$("frontOffice.setup.tabs.reference");
      default:
        return "";
    }
  };

  const loadData = async (page: number = 1) => {
    if (!activeConfig) return;
    
    setLoading(true);
    try {
      const offset = (page - 1) * 10;
      const response = await activeConfig.api.list({
        offset,
        limit: 10,
      });
      
      setData(response.result || []);
      setTotalItems(response.count || 0);
      setCurrentPage(page);
    } catch (error: any) {
      console.error("Failed to load data:", error);
      showErrorToast(t$("frontOffice.setup.errors.loadFailed"), error.message);
    } finally {
      setLoading(false);
    }
  };

  // Load data on mount with the restored tab and page
  useEffect(() => {
    loadData(currentPage);
    isInitialMount.current = false;
  }, []);

  // Save active tab and page whenever they change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_TAB, activeTab);
  }, [activeTab]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PAGE, currentPage.toString());
  }, [currentPage]);

  // Reload data when tab changes (but not on initial mount)
  useEffect(() => {
    // Skip if this is the initial mount
    if (isInitialMount.current) return;
    
    // Reset to page 1 when tab changes
    setCurrentPage(1);
    localStorage.setItem(STORAGE_KEY_PAGE, "1");
    loadData(1);
  }, [activeTab]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    loadData(page);
  };

  const handleSave = async () => {
    if (!activeConfig) return;
    
    if (!formData.name.trim()) {
      showErrorToast(t$("common.validationError"), t$("frontOffice.setup.validation.nameRequired"));
      return;
    }
    
    setFormLoading(true);
    try {
      if (editingItem) {
        await activeConfig.api.update(editingItem.id, formData);
        toast.custom((t: any) => (
          <Toast 
            type="success"
            message={t$("frontOffice.setup.messages.updated", { label: labelFor(activeTab) })}
            onClose={() => toast.dismiss(t.id)}
          />
        ));
      } else {
        await activeConfig.api.create(formData);
        toast.custom((t: any) => (
          <Toast 
            type="success"
            message={t$("frontOffice.setup.messages.created", { label: labelFor(activeTab) })}
            onClose={() => toast.dismiss(t.id)}
          />
        ));
      }
      
      setFormData({ name: "", description: "" });
      setEditingItem(null);
      await loadData(currentPage);
    } catch (error: any) {
      console.error("Failed to save item:", error);
      showErrorToast(t$("frontOffice.setup.errors.saveFailed"), error.message);
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = (id: number) => {
    setItemToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!activeConfig || itemToDelete === null) return;
    
    try {
      await activeConfig.api.delete(itemToDelete);
      toast.custom((t: any) => (
        <Toast 
          type="success"
          message={t$("frontOffice.setup.messages.deleted", { label: labelFor(activeTab) })}
          onClose={() => toast.dismiss(t.id)}
        />
      ));

      // Refresh current page
      await loadData(currentPage);
      window.location.reload();

      // If current page is now empty and not page 1 → go to previous page
      if (data.length === 1 && currentPage > 1) {
        const newPage = currentPage - 1;
        setCurrentPage(newPage);
        localStorage.setItem(STORAGE_KEY_PAGE, newPage.toString());
        await loadData(newPage);
        window.location.reload();
      }
    } catch (error: any) {
      console.error("Failed to delete item:", error);
      showErrorToast(t$("frontOffice.setup.errors.deleteFailed"), error.message);
    } finally {
      setIsDeleteModalOpen(false);
      setItemToDelete(null);
    }
  };

  const handleEdit = (item: any) => {
    setEditingItem(item);
    setFormData({
      name: item.name || "",
      description: item.description || "",
    });
    tableRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleCancel = () => {
    setEditingItem(null);
    setFormData({ name: "", description: "" });
  };

  const getColumns = (): Column[] => [
    {
      header: (
        <div className="flex items-center gap-1">
          {labelFor(activeTab)}
        </div>
      ),
      accessor: "name",
    },
    {
      header: (
        <div className="flex items-center gap-1">
          {t$("frontOffice.setup.columns.description")}
        </div>
      ),
      accessor: "description",
    },
    {
      header: t$("frontOffice.setup.columns.action"),
      accessor: "action",
      cell: (_, row: any) => (
        <div className="flex items-center gap-2">
          {actions?.includes("EDIT") && (
            <button
              onClick={() => handleEdit(row)}
              className="p-1 text-gray-600 hover:text-[#4E99AD] transition-colors"
            >
              <RiEdit2Fill size={20} className="text-gray-400 hover:text-lime-600 cursor-pointer" />
            </button>
          )}
          {actions?.includes("DELETE") && (
            <button
              onClick={() => handleDelete(row.id as number)}
              className="p-1 text-gray-600 hover:text-red-600 transition-colors"
            >
              <RiDeleteBin5Fill size={20} className="text-gray-400 hover:text-red-700 cursor-pointer" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const filteredData = React.useMemo(() => {
    const term = searchTerm.toLowerCase();
    if (!term) return data;
    return data.filter((item) =>
      (item.name?.toLowerCase().includes(term)) ||
      (item.description?.toLowerCase().includes(term))
    );
  }, [data, searchTerm]);

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Delete Confirmation Modal */}
      <Confirmation
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t$("frontOffice.setup.confirm.deleteTitle", { label: labelFor(activeTab) })}
        message={t$("frontOffice.setup.confirm.deleteMessage", { label: labelFor(activeTab).toLowerCase() })}
        confirmLabel={t$("common.confirmDelete")}
        cancelLabel={t$("common.cancel")}
        type="delete"
      />
      
      {/* Top Section - Navigation Tabs */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
        <div className="flex items-center p-4">
          <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
            <MdOutlineBusiness size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {t$("frontOffice.setup.title")}
            </h1>
            <div className="text-[12.5px] font-heading font-normal tracking-wide text-gray-400 mt-1">
              {t$("frontOffice.setup.subtitle")}
            </div>
          </div>
        </div>
      
        <div className="flex space-x-1">
          {tabConfigs.map((config) => (
            <button
              key={config.key}
              onClick={() => {
                setActiveTab(config.key);
                setFormData({ name: "", description: "" });
                setEditingItem(null);
                setSearchTerm("");
                setCurrentPage(1);
                localStorage.setItem(STORAGE_KEY_PAGE, "1");
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === config.key
                  ? "bg-[#4E99AD]/10 text-[#4E99AD] border border-[#4E99AD]/20"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              {config.icon}
              <span>{labelFor(config.key)}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Middle Section - Add Form */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">
          {editingItem 
            ? t$("frontOffice.setup.form.editTitle", { label: labelFor(activeTab) }) 
            : t$("frontOffice.setup.form.addTitle", { label: labelFor(activeTab) })
          }
        </h2>
        <div className="flex items-end gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {labelFor(activeTab)} <span className="text-red-600">*</span>
            </label>
            <Input
              placeholder={t$("frontOffice.setup.form.namePlaceholder", { label: labelFor(activeTab).toLowerCase() })}
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full"
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t$("frontOffice.setup.form.description")}
            </label>
            <Input
              placeholder={t$("frontOffice.setup.form.descriptionPlaceholder")}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full"
            />
          </div>
          <div className="flex gap-3">
            {actions?.includes("ADD") && (
              <Button
                text={editingItem ? t$("frontOffice.setup.buttons.update") : t$("frontOffice.setup.buttons.save")}
                onClick={handleSave}
                loading={formLoading}
                className="px-6 cursor-pointer !bg-[#4E99AD] text-white"
              />
            )}
            {editingItem && (
              <Button
                text={t$("common.cancel")}
                variant="outlined"
                onClick={handleCancel}
                disabled={formLoading}
                className="px-6 cursor-pointer bg-gray-300 text-gray-700"
              />
            )}
          </div>
        </div>
      </div>

      {/* Bottom Section - List */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-800">
            {t$("frontOffice.setup.list.title", { label: labelFor(activeTab) })}
          </h3>
        </div>

        <div className="flex items-center justify-between mb-4 ml-4">
          <div className="w-full md:w-80">
            <Input
              placeholder={t$("common.search") + "..."}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-10"
            />
          </div>
          <ExportMenu
            model={`school.front_office.${activeConfig?.key.replace("-", "_")}`}
            userId={Number(localStorage.getItem("userId")) || 1}
            fields={["name", "description"]}
            options={["csv", "excel", "pdf", "print"]}
            tableRef={tableRef}
            disabled={loading || filteredData.length === 0}
          />
        </div>

        <div className="p-4 overflow-x-auto">
          {loading ? (
            <div className="flex justify-center items-center min-h-[200px]">
              <Spinner size={40} color="#4E99AD" />
            </div>
          ) : filteredData.length > 0 ? (
            <div ref={tableRef} className="table-print-container">
              <CommonTable
                columns={getColumns()}
                data={filteredData}
                loading={loading}
                currentPage={currentPage}
                totalItems={totalItems}
                onPageChange={handlePageChange}
                className="w-full"
              />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center min-h-[200px] text-gray-400 text-lg font-medium">
              {t$("frontOffice.setup.list.empty", { label: labelFor(activeTab).toLowerCase() })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}