"use client";

import React, { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/Input";
import { MdCardMembership, MdDownload, MdEmail } from "react-icons/md";
import Button from "@/components/ui/Button";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import CommonTable from "@/components/ui/CommonTable";
import toast from "react-hot-toast";
import { getCurrentTenantId, trytonApiCall } from "@/lib/utils";
import {
    fetchClasses,
    fetchSectionsByClass
} from "@/lib/api/examination/exam-results";
import { fetchStudentForCertificates, fetchStudentForCertificatesCount, generateCertificatesForStudents, fetchStudentCertificatesTemplatesForGeneration } from "@/lib/api/certificate/student-certificate";
import Toast from "@/components/ui/Toast";
import ExportMenu from "@/components/ui/ExportMenu";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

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
    const [sections, setSections] = useState<any[]>([]);
    const [certificateTemplates, setCertificateTemplates] = useState<any[]>([]);
    const [sectionLoading, setSectionLoading] = useState(false);
    const [initialLoading, setInitialLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalItems, setTotalItems] = useState(0);
    const pageSize = 20;
    const [selectedStudents, setSelectedStudents] = useState<Set<number>>(new Set());
    const tableRef = useRef<HTMLDivElement>(null);
    const actions = getModuleActions("Certificate", "Generate Certificate");


    const handleGenerateCertificate = async () => {
        if (selectedStudents.size === 0) {
            toast.custom((toastId) => (
                <Toast
                    type="error"
                    message={t("certificate.generateStudentCertificate.toast.noStudentsSelected")}
                    subText={t("certificate.generateStudentCertificate.toast.noStudentsSelectedSub")}
                    onClose={() => toast.dismiss(toastId.id)}
                />
            ));
            return;
        }

        if (!certificateTemplate) {
            toast.custom((toastId) => (
                <Toast
                    type="error"
                    message={t("certificate.generateStudentCertificate.toast.noTemplateSelected")}
                    subText={t("certificate.generateStudentCertificate.toast.noTemplateSelectedSub")}
                    onClose={() => toast.dismiss(toastId.id)}
                />
            ));
            return;
        }

        setLoading(true);
        try {
            const studentIds = Array.from(selectedStudents);
            const response = await generateCertificatesForStudents({
                student_ids: studentIds,
                template_id: Number(certificateTemplate),
            });
            if (response?.success === true) {
                toast.custom((toastId) => (
                    <Toast
                        type="success"
                        message={t("certificate.generateStudentCertificate.toast.generateSuccess")}
                        subText={t("certificate.generateStudentCertificate.toast.generateSuccessSub")}
                        onClose={() => toast.dismiss(toastId.id)}
                    />
                ));
            } else {
                toast.custom((toastId) => (
                    <Toast
                        type="error"
                        message={t("certificate.generateStudentCertificate.toast.generateFailed")}
                        onClose={() => toast.dismiss(toastId.id)}
                    />
                ));
            }
            setSelectedStudents(new Set());
        } catch (error: any) {
            toast.custom((toastId) => (
                <Toast
                    type="error"
                    message={t("certificate.generateStudentCertificate.toast.generateError")}
                    subText={error.message || t("certificate.generateStudentCertificate.toast.generateErrorSub")}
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

                const classesResponse = await fetchClasses();
                if (Array.isArray(classesResponse) && classesResponse.length > 0) {
                    setClasses(classesResponse);
                } else {
                    setClasses([{ id: "", name: t("certificate.generateStudentCertificate.messages.noClassCardFound") }]);
                    setClassName("");
                }

                const templateResponse = await fetchStudentCertificatesTemplatesForGeneration();
                if (Array.isArray(templateResponse) && templateResponse.length > 0) {
                    setCertificateTemplates(templateResponse);
                } else {
                    setCertificateTemplates([{ id: "", name: t("certificate.generateStudentCertificate.messages.noTemplateFound") }]);
                    setCertificateTemplate("");
                }
            } catch (e) {
                setClasses([{ id: "", name: t("certificate.generateStudentCertificate.messages.noClassFound") }]);
                setCertificateTemplates([{ id: "", name: t("certificate.generateStudentCertificate.messages.noTemplateFound") }]);
            } finally {
                setInitialLoading(false);
            }
        };
        loadInitialData();
    }, []);

    useEffect(() => {
        if (className) {
            const loadSections = async () => {
                setSectionLoading(true);
                try {
                    const uniqueSections = await fetchSectionsByClass(Number(className));
                    setSections(uniqueSections.length > 0 ? uniqueSections : [{ id: "", name: t("certificate.generateStudentCertificate.messages.noSectionsFound") }]);
                } catch {
                    setSections([{ id: "", name: t("certificate.generateStudentCertificate.messages.noSectionsFound") }]);
                } finally {
                    setSectionLoading(false);
                }
            };
            loadSections();
        } else {
            setSections([]);
            setSection("");
        }
    }, [className]);


    const buildExportFilters = (): any[] => {
        const filters: any[] = [];
        const tenantId = getCurrentTenantId() ?? null;
        if (tenantId) {
          filters.push(["tenant", "=", Number(tenantId)]);
        }
        if(className) {
            filters.push(["class_", "=", Number(className)]);
            filters.push(["section", "=", Number(section)]);
            filters.push(["status", "=", "active"]);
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
                : [["class_sections.class_", "=", Number(className)], ["class_sections.section", "=", Number(section)], ["status", "=", "active"]];

            const [dataRes, countRes] = await Promise.all([
                fetchStudentForCertificates(offset, pageSize, filters),
                fetchStudentForCertificatesCount(filters),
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
                admissionNo: s.admission_no ?? "",
                studentName: s.first_name ?? "",
                fatherName: s["parents."]?.[0]?.father_name ?? "",
                rollNo: s.roll_number ?? "",
                dateofBirth: s.date_of_birth
                    ? `${s.date_of_birth.day}-${s.date_of_birth.month}-${s.date_of_birth.year}`
                    : "",
                gender: s.gender ?? "",
                category: s["category."]?.name ?? "",
                mobileNo: s.mobile_number ?? "",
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
        if (!(className && section && certificateTemplate)) return;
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
        { header: t("certificate.generateStudentCertificate.table.admissionNo"), accessor: "admissionNo", className: "text-xs text-gray-700 min-w-[120px]" },
        { header: t("certificate.generateStudentCertificate.table.studentName"), accessor: "studentName", className: "text-xs font-medium text-gray-800 min-w-[180px]" },
        { header: t("certificate.generateStudentCertificate.table.fatherName"), accessor: "fatherName", className: "text-xs text-gray-700" },
        { header: t("certificate.generateStudentCertificate.table.dateOfBirth"), accessor: "dateofBirth", className: "text-xs text-gray-700" },
        { header: t("certificate.generateStudentCertificate.table.gender"), accessor: "gender", className: "text-xs text-gray-700" },
        { header: t("certificate.generateStudentCertificate.table.category"), accessor: "category", className: "text-xs text-gray-700" },
        { header: t("certificate.generateStudentCertificate.table.mobileNo"), accessor: "mobileNo", className: "text-xs text-gray-700" },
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
                                {t("certificate.generateStudentCertificate.title")}
                            </h2>
                            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                                {t("certificate.generateStudentCertificate.subtitle")}
                            </div>
                        </div>
                    </div>
                    <div className="w-full md:w-auto max-w-lg">
                        <Flex gap={4} className="items-end">
                            {actions?.includes("ADD") && (
                                <Button
                                onClick={handleGenerateCertificate}
                                disabled={selectedStudents.size === 0}
                                className="bg-[#4E99AD] hover:bg-[#4E99AD] text-white px-6 py-2 rounded flex items-center gap-2"
                            >
                                {t("certificate.generateStudentCertificate.buttons.generate")}
                            </Button>
                            )}
                            <div className="flex justify-end -ml-2">
                                <ExportMenu
                                    model="school.student"
                                    userId={Number(localStorage.getItem('userId')) || 1}
                                    fields={[
                                        "first_name",
                                        "admission_no",
                                        "roll_number",
                                        "category.name",
                                        "date_of_birth",
                                        "gender",
                                        "parents.father_name",
                                        "mobile_number"
                                    ]}
                                    filters={buildExportFilters()}
                                    disabled={
                                        loading ||
                                        sectionLoading ||
                                        initialLoading ||
                                        !className ||
                                        !section ||
                                        !certificateTemplate
                                    }
                                    fileName="generate_student_certificate"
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
                                    <label className="block font-medium mb-1">{t("certificate.generateStudentCertificate.form.class")}<span className="text-red-600">{t("certificate.generateStudentCertificate.form.classRequired")}</span></label>
                                    <select
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none"
                                        value={className}
                                        onChange={(e) => setClassName(e.target.value)}
                                        disabled={initialLoading || classes.length === 0}
                                    >
                                        <option value="">{t("certificate.generateStudentCertificate.form.selectClass")}</option>
                                        {classes.map((cls) => (
                                            <option key={cls.id} value={cls.id}>
                                                {cls.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="flex-1 min-w-[220px]">
                                    <label className="block font-medium mb-1">{t("certificate.generateStudentCertificate.form.section")}<span className="text-red-600">{t("certificate.generateStudentCertificate.form.sectionRequired")}</span></label>
                                    <select
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none"
                                        value={section}
                                        onChange={(e) => setSection(e.target.value)}
                                        disabled={sectionLoading || !className || sections.length === 0}
                                    >
                                        <option value="">{t("certificate.generateStudentCertificate.form.selectSection")}</option>
                                        {sections.map((sec) => (
                                            <option key={sec.id} value={sec.id}>
                                                {sec.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="flex-1 min-w-[220px]">
                                    <label className="block font-medium mb-1">{t("certificate.generateStudentCertificate.form.certificate")}<span className="text-red-600">{t("certificate.generateStudentCertificate.form.certificateRequired")}</span></label>
                                    <select
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none"
                                        value={certificateTemplate}
                                        onChange={(e) => setCertificateTemplate(e.target.value)}
                                        disabled={initialLoading || certificateTemplates.length === 0}
                                    >
                                        <option value="">{t("certificate.generateStudentCertificate.form.selectCertificateTemplate")}</option>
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
                                        sectionLoading ||
                                        initialLoading ||
                                        !className ||
                                        !section ||
                                        !certificateTemplate
                                    }
                                >
                                    {loading ? t("certificate.generateStudentCertificate.buttons.searching") : t("certificate.generateStudentCertificate.buttons.search")}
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