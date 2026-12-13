"use client";

import React, { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/Input";
import { MdCardMembership, MdDownload, MdEmail } from "react-icons/md";
import Button from "@/components/ui/Button";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import CommonTable from "@/components/ui/CommonTable";
import toast from "react-hot-toast";
import { trytonApiCall } from "@/lib/utils";
import { fetchRoles } from "@/lib/api/examination/exam-results";
import { fetchStaffForIdCards, fetchStaffForIdCardsCount, fetchStaffIDCardTemplatesForGenerations, generateIdCardsForStaff } from "@/lib/api/certificate/staff-Id-card";
import Toast from "@/components/ui/Toast";
import ExportMenu from "@/components/ui/ExportMenu";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";
import { useTranslation } from "react-i18next";

const GenerateStudentCertificate = () => {
    const { t } = useTranslation();
    const [className, setClassName] = useState<string>("");
    const [section, setSection] = useState<string>("");
    const [certificateTemplate, setCertificateTemplate] = useState<string>("");
    const [results, setResults] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState("");
    const [searching, setSearching] = useState(false);
    const [classes, setClasses] = useState<any[]>([]);
    const [certificateTemplates, setCertificateTemplates] = useState<any[]>([]);
    const [sectionLoading, setSectionLoading] = useState(false);
    const [initialLoading, setInitialLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalItems, setTotalItems] = useState(0);
    const pageSize = 20;
    const [selectedStudents, setSelectedStudents] = useState<Set<number>>(new Set());
    const tableRef = useRef<HTMLDivElement>(null);
    const actions = getModuleActions("Certificate", "Generate Staff ID Card")

    const handleGenerateIdCards = async () => {
        if (selectedStudents.size === 0) {
            toast.custom((toastId) => (
                <Toast
                    type="error"
                    message={t("certificate.generateStaffIdCard.toast.noStaffSelected")}
                    subText={t("certificate.generateStaffIdCard.toast.noStaffSelectedSub")}
                    onClose={() => toast.dismiss(toastId.id)}
                />
            ));
            return;
        }

        if (!certificateTemplate) {
            toast.custom((toastId) => (
                <Toast
                    type="error"
                    message={t("certificate.generateStaffIdCard.toast.noTemplateSelected")}
                    subText={t("certificate.generateStaffIdCard.toast.noTemplateSelectedSub")}
                    onClose={() => toast.dismiss(toastId.id)}
                />
            ));
            return;
        }

        setLoading(true);
        try {
            const staffIds = Array.from(selectedStudents);
            const response = await generateIdCardsForStaff({
                staff_ids: staffIds,
                template_id: Number(certificateTemplate),
            });
            if (response?.success === true) {
                toast.custom((toastId) => (
                    <Toast
                        type="success"
                        message={t("certificate.generateStaffIdCard.toast.generateSuccess")}
                        subText={t("certificate.generateStaffIdCard.toast.generateSuccessSub")}
                        onClose={() => toast.dismiss(toastId.id)}
                    />
                ));
            } else {
                toast.custom((toastId) => (
                    <Toast
                        type="error"
                        message={t("certificate.generateStaffIdCard.toast.generateFailed")}
                        onClose={() => toast.dismiss(toastId.id)}
                    />
                ));
            }
            setSelectedStudents(new Set());
        } catch (error: any) {
            toast.custom((toastId) => (
                <Toast
                    type="error"
                    message={t("certificate.generateStaffIdCard.toast.generateError")}
                    subText={error.message || t("certificate.generateStaffIdCard.toast.generateErrorSub")}
                    onClose={() => toast.dismiss(toastId.id)}
                />
            ));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const loadInitialData = async () => {
            setInitialLoading(true);
            try {

                const classesResponse = await fetchRoles();
                if (Array.isArray(classesResponse) && classesResponse.length > 0) {
                    const filteredRoles = classesResponse.filter(
                        (role) => role.name !== "Parent" && role.name !== "Student" && role.name !== "Super Admin"
                    );
                    setClasses(filteredRoles);
                } else {
                    setClasses([{ id: "", name: t("certificate.generateStaffIdCard.messages.noRoleFound") }]);
                    setClassName("");
                }

                const templateResponse = await fetchStaffIDCardTemplatesForGenerations();
                if (Array.isArray(templateResponse) && templateResponse.length > 0) {
                    setCertificateTemplates(templateResponse);
                } else {
                    setCertificateTemplates([{ id: "", name: t("certificate.generateStaffIdCard.messages.noIdCardFound") }]);
                    setCertificateTemplate("");
                }
            } catch (e) {
                setClasses([{ id: "", name: t("certificate.generateStaffIdCard.messages.noRoleFound") }]);
            } finally {
                setInitialLoading(false);
            }
        };
        loadInitialData();
    }, []);

    const buildExportFilters = (): any[] => {
        const filters: any[] = [];
        const tenantId = getCurrentTenantId() ?? null;
        if (tenantId) {
            filters.push(["tenant", "=", Number(tenantId)]);
        }
        if (className) {
            filters.push(["role", "=", Number(className)])
        }
        return filters;
    };

    const handleSearch = async (page = 1, searchTerm?: string) => {
        if (!certificateTemplate) return;
        setLoading(true);
        try {
            const offset = (page - 1) * pageSize;

            const filters = search
                ? [
                    [
                        "OR",
                        ["name", "ilike", `%${search}%`],
                        ["background_filename", "ilike", `%${search}%`],
                    ],
                ]
                : [["role", "=", Number(className)]];

            const [dataRes, countRes] = await Promise.all([
                fetchStaffForIdCards(offset, pageSize, filters),
                fetchStaffForIdCardsCount(filters),
            ]);

            let records: any[] = [];
            let count = 0;

            if (Array.isArray(dataRes)) {
                records = dataRes;
            } else if (dataRes?.result && Array.isArray(dataRes.result)) {
                records = dataRes.result;
            }

            const mappedRecords = records.map((s: any) => ({
                studentId: s.id,
                staffId: s.staff_id ?? "",
                staffName: s.first_name ?? "",
                designation: s["designation."]?.name ?? "",
                department: s["department."]?.name ?? "",
                fatherName: s.father_name ?? "",
                motherName: s.mother_name ?? "",
                dateofBirth: s.date_of_birth
                    ? `${s.date_of_birth.day}-${s.date_of_birth.month}-${s.date_of_birth.year}`
                    : "",
                dateJoining: s.date_of_joining
                    ? `${s.date_of_joining.day}-${s.date_of_joining.month}-${s.date_of_joining.year}`
                    : "",
                phone: s.phone ?? "",
            }));

            if (typeof countRes === "number") {
                count = countRes;
            } else if (countRes?.result) {
                count = countRes.result;
            }

            setResults(mappedRecords);
            setTotalItems(count);
            setCurrentPage(page);
        } catch (e) {
            console.error("Error fetching results:", e);
            setResults([]);
        } finally {
            setLoading(false);
        }
    };

    const handleSearchInput = async (value: string) => {
        setSearch(value);
        if (!(className && certificateTemplate)) return;
        setSearching(true);
        try {
            await handleSearch(1, value);
        } finally {
            setSearching(false);
        }
    };

    const columns: any[] = [
        {
            header: (
                <input
                    type="checkbox"
                    className="w-4 h-4 accent-[#4E99AD] cursor-pointer"
                    onChange={(e) => {
                        if (e.target.checked) {
                            const allStudentIds = results.map((r: any) => r.studentId);
                            setSelectedStudents(new Set(allStudentIds));
                        } else {
                            setSelectedStudents(new Set());
                        }
                    }}
                    checked={selectedStudents.size === results.length && results.length > 0}
                />
            ),
            accessor: "checkbox",
            className: "text-xs text-gray-700 min-w-[10px]",
            cell: (value: any, row: any) => (
                <input
                    type="checkbox"
                    className="w-4 h-4 accent-[#4E99AD] cursor-pointer"
                    checked={selectedStudents.has(row.studentId)}
                    onChange={(e) => {
                        setSelectedStudents((prevSelected) => {
                            const newSelected = new Set(prevSelected);
                            if (e.target.checked) {
                                newSelected.add(row.studentId);
                            } else {
                                newSelected.delete(row.studentId);
                            }
                            return newSelected;
                        });
                    }}
                />
            ),
        },
        { header: t("certificate.generateStaffIdCard.table.staffId"), accessor: "staffId", className: "text-xs text-gray-700 min-w-[120px]" },
        { header: t("certificate.generateStaffIdCard.table.staffName"), accessor: "staffName", className: "text-xs font-medium text-gray-800 min-w-[180px]" },
        { header: t("certificate.generateStaffIdCard.table.designation"), accessor: "designation", className: "text-xs text-gray-700" },
        { header: t("certificate.generateStaffIdCard.table.department"), accessor: "department", className: "text-xs text-gray-700" },
        { header: t("certificate.generateStaffIdCard.table.fatherName"), accessor: "fatherName", className: "text-xs text-gray-700" },
        { header: t("certificate.generateStaffIdCard.table.motherName"), accessor: "motherName", className: "text-xs text-gray-700" },
        { header: t("certificate.generateStaffIdCard.table.dateOfJoining"), accessor: "dateJoining", className: "text-xs text-gray-700" },
        { header: t("certificate.generateStaffIdCard.table.phone"), accessor: "phone", className: "text-xs text-gray-700" },
        { header: t("certificate.generateStaffIdCard.table.dateOfBirth"), accessor: "dateofBirth", className: "text-xs text-gray-700" }
    ];

    return (
        <Stack gap={6}>
            <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
                <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
                    <div className="flex items-start flex-shrink-0">
                        <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
                            <MdCardMembership size={28} />
                        </div>
                        <div>
                            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                                {t("certificate.generateStaffIdCard.title")}
                            </h2>
                            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                                {t("certificate.generateStaffIdCard.subtitle")}
                            </div>
                        </div>
                    </div>
                    <div className="w-full md:w-auto max-w-lg">
                        <Flex gap={4} className="items-end">
                            {actions?.includes("ADD") && (
                                <Button
                                    onClick={handleGenerateIdCards}
                                    disabled={selectedStudents.size === 0}
                                    className="bg-[#4E99AD] hover:bg-[#4E99AD] text-white px-6 py-2 rounded flex items-center gap-2"
                                >
                                    {t("certificate.generateStaffIdCard.buttons.generate")}
                                </Button>
                            )}
                            <div className="flex justify-end -ml-2">
                                <ExportMenu
                                    model="school.staff"
                                    userId={Number(localStorage.getItem('userId')) || 1}
                                    fields={[
                                        "first_name",
                                        "staff_id",
                                        "designation.name",
                                        "department.name",
                                        "father_name",
                                        "mother_name",
                                        "date_of_birth",
                                        "date_of_joining",
                                        "phone"
                                    ]}
                                    filters={buildExportFilters()}
                                    disabled={
                                        loading ||
                                        initialLoading ||
                                        !className ||
                                        !certificateTemplate
                                    }
                                    fileName="staff"
                                    options={['csv', 'excel', 'pdf', 'print']}
                                    tableRef={tableRef}
                                />
                            </div>
                        </Flex>
                    </div>
                </Flex>
                <div className="p-4">
                    <div className="bg-white rounded-lg shadow-none p-0 mb-6 w-full">
                        <form onSubmit={(e) => e.preventDefault()}>
                            <div className="flex flex-wrap gap-6 items-end">
                                <div className="flex-1 min-w-[220px]">
                                    <label className="block font-medium mb-1">{t("certificate.generateStaffIdCard.form.role")}<span className="text-red-600">{t("certificate.generateStaffIdCard.form.roleRequired")}</span></label>
                                    <select
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none"
                                        value={className}
                                        onChange={(e) => setClassName(e.target.value)}
                                        disabled={initialLoading || classes.length === 0}
                                    >
                                        <option value="">{t("certificate.generateStaffIdCard.form.selectRole")}</option>
                                        {classes.map((cls) => (
                                            <option key={cls.id} value={cls.id}>
                                                {cls.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="flex-1 min-w-[220px]">
                                    <label className="block font-medium mb-1">{t("certificate.generateStaffIdCard.form.idCardTemplate")}<span className="text-red-600">{t("certificate.generateStaffIdCard.form.idCardTemplateRequired")}</span></label>
                                    <select
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none"
                                        value={certificateTemplate}
                                        onChange={(e) => setCertificateTemplate(e.target.value)}
                                        disabled={initialLoading || certificateTemplates.length === 0}
                                    >
                                        <option value="">{t("certificate.generateStaffIdCard.form.selectIdCardTemplate")}</option>
                                        {certificateTemplates.map((template) => (
                                            <option key={template.id} value={template.id}>
                                                {template.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <button
                                    className="bg-[#4E99AD] text-white px-6 py-2 rounded"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        handleSearch(1);
                                    }}
                                    disabled={
                                        loading ||
                                        initialLoading ||
                                        !className ||
                                        !certificateTemplate
                                    }
                                >
                                    {loading ? t("certificate.generateStaffIdCard.buttons.searching") : t("certificate.generateStaffIdCard.buttons.search")}
                                </button>
                            </div>
                        </form>
                    </div>
                    <div className="w-full overflow-x-auto">
                        <div ref={tableRef} className="table-print-container">
                            <CommonTable
                                columns={columns}
                                data={results}
                                loading={loading || searching}
                                pageSize={pageSize}
                                totalItems={totalItems}
                                currentPage={currentPage}
                                onPageChange={(p) => handleSearch(p)}
                                className="min-w-[900px] divide-y divide-gray-200 text-xs sm:text-sm"
                            />
                        </div>
                    </div>
                </div>
            </section>
        </Stack>
    );
};

export default GenerateStudentCertificate;