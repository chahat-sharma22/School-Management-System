"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { User } from "lucide-react";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import CommonTable from "@/components/ui/CommonTable";
import { listAdmissionEnquiries, deleteAdmissionEnquiry } from "@/lib/api/front-office/admission-enquiry";
import { fetchClasses } from "@/lib/api/academics/classes";
import { listSources } from "@/lib/api/front-office/setup-front-office";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { useRouter } from "next/navigation";
import { RiEdit2Fill, RiDeleteBin5Fill, RiChat3Fill } from "react-icons/ri";
import Spinner from "@/components/ui/Spinner";
import Confirmation from "@/components/ui/ConfirmModal";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

// Type definitions
interface ClassOption {
  id: number;
  name: string;
  code: string;
  description: string;
  sections: number[];
}

interface SourceOption {
  id: number;
  name: string;
  description?: string;
  active?: boolean;
}

export default function AdmissionEnquiryListPage() {
  const { t: t$ } = useTranslation();
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [filteredEnquiries, setFilteredEnquiries] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedEnquiry, setSelectedEnquiry] = useState<any>(null);
  const [classFilter, setClassFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [classOptions, setClassOptions] = useState<ClassOption[]>([]);
  const [sourceOptions, setSourceOptions] = useState<SourceOption[]>([]);
  const [fromDateError, setFromDateError] = useState("");
  const [toDateError, setToDateError] = useState("");
  const router = useRouter();
  const actions = getModuleActions("Front Office", "Admission Enquiry");

  useEffect(() => {
    loadEnquiries();
    loadClassOptions();
    loadSourceOptions();
  }, []);

  const loadEnquiries = async () => {
    setLoading(true);
    try {
      const response = await listAdmissionEnquiries({ offset: 0, limit: 1000 });
      const list = Array.isArray(response) ? response : [];
      setEnquiries(list);
      setFilteredEnquiries(list); 
    } catch (err: any) {
      console.error("Load Error:", err);
      toast.custom((t) => (
        <Toast
          type="error"
          message={t$("frontOffice.admissionEnquiry.list.errors.loadEnquiries")}
          subText={err?.message || t$("common.unexpectedError")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const loadClassOptions = async () => {
    try {
      const response = await fetchClasses();
      const data = Array.isArray(response) ? response : response?.result || [];
      if (data.length > 0) {
        setClassOptions(data.map((item: ClassOption) => ({
          id: item.id,
          name: item.name,
          code: item.code,
          description: item.description,
          sections: item.sections,
        })));
      }
    } catch (err: any) {
      console.error("Load Class Options Error:", err);
      toast.custom((t) => (
        <Toast
          type="error"
          message={t$("frontOffice.admissionEnquiry.list.errors.loadClassOptions")}
          subText={err?.message || t$("common.unexpectedError")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    }
  };

  const loadSourceOptions = async () => {
    try {
      const response = await listSources({ offset: 0, limit: 1000 });
      if (response && Array.isArray(response.result)) {
        setSourceOptions(response.result.map((item: SourceOption) => ({
          id: item.id,
          name: item.name,
          description: item.description,
          active: item.active,
        })));
      }
    } catch (err: any) {
      console.error("Load Source Options Error:", err);
      toast.custom((t) => (
        <Toast
          type="error"
          message={t$("frontOffice.admissionEnquiry.list.errors.loadSourceOptions")}
          subText={err?.message || t$("common.unexpectedError")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    }
  };

  const formatDate = (value: any) => {
    if (!value) return "";
    if (typeof value === "object" && value.__class__ === "date" && value.year && value.month && value.day) {
      return `${String(value.month).padStart(2, "0")}/${String(value.day).padStart(2, "0")}/${value.year}`;
    }
    try {
      const d = new Date(value);
      return isNaN(d.getTime()) ? "" : `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}/${d.getFullYear()}`;
    } catch {
      return "";
    }
  };

  const handleSearch = () => {
    // Clear previous errors
    setFromDateError("");
    setToDateError("");
  
    let hasError = false;
    if (!fromDate) {
      setFromDateError(t$("frontOffice.admissionEnquiry.list.filters.fromDateRequired"));
      hasError = true;
    }
    if (!toDate) {
      setToDateError(t$("frontOffice.admissionEnquiry.list.filters.toDateRequired"));
      hasError = true;
    }
    if (hasError) return;

    const filters: any[] = [["active", "=", true]]; 
    if (classFilter) filters.push(["class_enquiry", "=", Number(classFilter)]);
    if (sourceFilter) filters.push(["source", "=", Number(sourceFilter)]);
    if (statusFilter) filters.push(["status", "=", statusFilter]);
    if (fromDate) filters.push(["date", ">=", fromDate]);
    if (toDate) filters.push(["next_follow_up_date", "<=", toDate]);
  
    const loadEnquiries = async () => {
      setLoading(true);
      try {
        const list = await listAdmissionEnquiries({ offset: 0, limit: 1000, filter: filters });
        setEnquiries(list);
        setFilteredEnquiries(list);
      } catch (err: any) {
        console.error("Load Error:", err);
        toast.custom((t) => (
          <Toast
            type="error"
            message={t$("frontOffice.admissionEnquiry.list.errors.loadEnquiries")}
            subText={err?.message || t$("common.unexpectedError")}
            onClose={() => toast.dismiss(t.id)}
          />
        ));
      } finally {
        setLoading(false);
      }
    };
  
    loadEnquiries();
  };
  
  
  

  const columns = [
    {
      header: <div className="whitespace-normal break-words text-sm">{t$("frontOffice.admissionEnquiry.list.columns.name")}</div>,
      accessor: "name",
      cell: (value: any) => <div className="text-sm font-medium">{value}</div>,
    },
    {
      header: <div className="whitespace-normal break-words text-sm">{t$("frontOffice.admissionEnquiry.fields.phone")}</div>,
      accessor: "phone",
    },
    {
      header: <div className="whitespace-normal break-words text-sm">{t$("frontOffice.admissionEnquiry.fields.source")}</div>,
      accessor: "source.",
      cell: (value: any) => <div className="text-sm">{value?.name || (typeof value === "number" ? String(value) : "")}</div>,
    },
    {
      header: <div className="whitespace-normal break-words text-sm">{t$("frontOffice.admissionEnquiry.fields.enquiryDate")}</div>,
      accessor: "date",
      cell: (value: any) => <div className="text-sm whitespace-normal break-words">{formatDate(value)}</div>,
    },
    {
      header: <div className="whitespace-normal break-words text-sm">{t$("frontOffice.admissionEnquiry.fields.lastFollowUpDate")}</div>,
      accessor: "last_follow_up_date",
      cell: (value: any) => <div className="text-sm whitespace-normal break-words">{formatDate(value)}</div>,
    },
    {
      header: <div className="whitespace-normal break-words text-sm">{t$("frontOffice.admissionEnquiry.fields.nextFollowUpDate")}</div>,
      accessor: "next_follow_up_date",
      cell: (value: any) => <div className="text-sm whitespace-normal break-words">{formatDate(value)}</div>,
    },
    {
      header: (
        <div className="whitespace-normal break-words text-sm">
          {t$("frontOffice.admissionEnquiry.fields.status")}
        </div>
      ),
      accessor: "status",
      cell: (value: any, _row: any) => (
        <div className="text-sm">
          {value
            ? value.charAt(0).toUpperCase() + value.slice(1).toLowerCase()
            : ""}
        </div>
      ),
    },    
    ...(actions?.includes("EDIT") || actions?.includes("DELETE") || actions?.includes(" Follow Up Admission Enquiry") ?
    [{
      header: <div className="whitespace-normal break-words text-sm">Action</div>,
      accessor: "action",
      cell: (_: any, row: any) => (
        <div className="flex items-center gap-4">
          {actions?.includes(" Follow Up Admission Enquiry") && <button
            title={t$("frontOffice.admissionEnquiry.list.actions.followUp")}
            onClick={() => router.push(`/school-admin/front-office/admission-enquiry/follow-up/${row.id}`)}
            className="cursor-pointer"
          >
            <RiChat3Fill size={20} className="text-gray-400 hover:text-[#4E99AD]" />
          </button>}
          {actions?.includes("EDIT") && <button
            title={t$("common.edit")}
            onClick={() => router.push(`/school-admin/front-office/admission-enquiry/edit/${row.id}`)}
            className="cursor-pointer"
          >
            <RiEdit2Fill size={20} className="text-gray-400 hover:text-lime-600" />
          </button>}
          {actions?.includes("DELETE") && <button
            title={t$("common.delete")}
            onClick={() => {
              setSelectedEnquiry(row);
              setShowDeleteConfirm(true);
            }}
            className="cursor-pointer"
          >
            <RiDeleteBin5Fill size={20} className="text-gray-400 hover:text-red-700" />
          </button>}
        </div>
      ),
    }]
    : []),
  ];

  const handleDelete = async () => {
    if (!selectedEnquiry) return;
    setLoading(true);
    try {
      await deleteAdmissionEnquiry(selectedEnquiry.id);
      toast.custom((t) => (
        <Toast
          type="success"
          message={t$("frontOffice.admissionEnquiry.list.messages.deleted")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      await loadEnquiries();
    } catch (err: any) {
      toast.custom((t) => (
        <Toast
          type="error"
          message={t$("frontOffice.admissionEnquiry.list.messages.deleteFailed")}
          subText={err?.message || t$("common.unexpectedError")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } finally {
      setLoading(false);
      setShowDeleteConfirm(false);
      setSelectedEnquiry(null);
    }
  };

  return (
    <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full overflow-x-auto">
      {/* Search Section */}
      <div className="p-4">
        <h3 className="text-lg font-medium text-gray-800 mb-4">{t$("frontOffice.admissionEnquiry.list.searchFilters")}</h3>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="min-h-[80px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.admissionEnquiry.fields.class")}</label>
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="w-full h-10 border border-gray-300 rounded-md p-2 focus:outline-none focus:ring-1 focus:ring-[#4E99AD]"
            >
              <option value="">{t$("common.all")}</option>
              {classOptions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
          <div className="min-h-[80px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.admissionEnquiry.fields.source")}</label>
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="w-full h-10 border border-gray-300 rounded-md p-2 focus:outline-none focus:ring-1 focus:ring-[#4E99AD]"
            >
              <option value="">{t$("common.all")}</option>
              {sourceOptions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
          <div className="min-h-[100px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.admissionEnquiry.list.filters.fromDate")} <span className="text-red-500">*</span></label>
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setFromDateError("");
              }}
              className="w-full h-10"
            />
            {fromDateError && <div className="text-sm text-red-500 mt-1">{fromDateError}</div>}
          </div>
          <div className="min-h-[100px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.admissionEnquiry.list.filters.toDate")} <span className="text-red-500">*</span></label>
            <Input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setToDateError("");
              }}
              className="w-full h-10"
            />
            {toDateError && <div className="text-sm text-red-500 mt-1">{toDateError}</div>}
          </div>
          <div className="min-h-[80px] flex flex-col justify-end">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.admissionEnquiry.fields.status")}</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full h-10 border border-gray-300 rounded-md p-2 focus:outline-none focus:ring-1 focus:ring-[#4E99AD]"
              >
                <option value="">{t$("common.all")}</option>
                <option value="active">{t$("frontOffice.admissionEnquiry.status.active")}</option>
                <option value="passive">{t$("frontOffice.admissionEnquiry.status.passive")}</option>
                <option value="dead">{t$("frontOffice.admissionEnquiry.status.dead")}</option>
                <option value="won">{t$("frontOffice.admissionEnquiry.status.won")}</option>
                <option value="lost">{t$("frontOffice.admissionEnquiry.status.lost")}</option>
              </select>
            </div>
            <div className="flex justify-end mt-4">
              <button
                onClick={handleSearch}
                className="h-10 w-24 bg-[#4E99AD] hover:bg-[#4E99AD] px-4 py-2 rounded-md text-white cursor-pointer"
              >
                {t$("common.search")}
              </button>
            </div>

          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center md:justify-between p-4 gap-4">
        <div className="flex items-start flex-shrink-0">
          <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
            <User size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t$("frontOffice.admissionEnquiry.list.title")}</h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">{t$("frontOffice.admissionEnquiry.list.subtitle")}</div>
          </div>
        </div>
        {actions?.includes("ADD") && <button
          onClick={() => router.push("/school-admin/front-office/admission-enquiry/add")}
          className="h-10 px-6 bg-[#4E99AD] hover:bg-[#4E99AD] px-4 py-2 rounded-md text-white cursor-pointer"
        >
          {t$("common.add")}
        </button>}
      </div>

      <div className="p-4 overflow-x-auto">
        {loading ? (
          <div className="flex justify-center items-center min-h-[200px] text-gray-400 text-lg font-medium">
            <Spinner size={40} color="#4E99AD" />
          </div>
        ) : filteredEnquiries.length > 0 ? (
          <CommonTable
            columns={columns}
            data={filteredEnquiries.slice((currentPage - 1) * pageSize, currentPage * pageSize)}
            loading={loading}
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredEnquiries.length}
            onPageChange={(page) => setCurrentPage(page)}
            onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }}
            className="min-w-[1000px] w-full"
          />
        ) : (
          <div className="flex flex-col items-center justify-center min-h-[200px] text-gray-400 text-lg font-medium">
            {t$("frontOffice.admissionEnquiry.list.empty")}
          </div>
        )}
      </div>

      <Confirmation
        isOpen={showDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setSelectedEnquiry(null);
        }}
        onConfirm={handleDelete}
        title={t$("frontOffice.admissionEnquiry.list.deleteTitle")}
        message={t$("frontOffice.admissionEnquiry.list.deleteMessage")}
        confirmLabel={t$("common.confirmDelete")}
        cancelLabel={t$("common.cancel")}
        type="delete"
      />
    </section>
  );
}