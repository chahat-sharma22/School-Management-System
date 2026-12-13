"use client";
import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";
import AddHomeworkModal from "@/components/forms/AddHomeworkModal";
import EvaluateHomeworkModal from "@/components/forms/EvaluateHomeworkModal";
import Button from "@/components/ui/Button";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Toast from "@/components/ui/Toast";
import { FaBook } from "react-icons/fa";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import {
  updateHomework,
  deleteHomework,
  fetchClasses,
  fetchSections,
  fetchSubjectGroups,
  fetchSubjectsOriginal,
  fetchHomeworkWithFilters
} from "@/lib/api/homework";
import type { TransformedHomeworkData } from "@/lib/api/homework";
import { RiDeleteBin5Fill, RiEdit2Fill } from "react-icons/ri";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { useTranslation } from "react-i18next";

const actions = getModuleActions("Homework", "Add Homework");

// Action cell component
const ActionCell = ({ row, setEditHomework, setIsModalOpen, setEvaluateModalOpen, setSelectedHomeworkId, handleDeleteClick }: {
  row: TransformedHomeworkData;
  setEditHomework: (homework: TransformedHomeworkData | null) => void;
  setIsModalOpen: (open: boolean) => void;
  setEvaluateModalOpen: (open: boolean) => void;
  setSelectedHomeworkId: (id: number | null) => void;
  handleDeleteClick: (id: number) => void;
}) => (
  <div className="flex gap-2 items-center">
    {actions?.includes("Homework Evaluation") && <button
      className="p-1 rounded text-green-600 hover:text-green-800"
      title="Evaluate"
      type="button"
      onClick={() => {
        setSelectedHomeworkId(row.id);
        setEvaluateModalOpen(true);
      }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="h-5 w-5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <rect
          x="4"
          y="4"
          width="16"
          height="16"
          rx="2"
          stroke="currentColor"
          strokeWidth="2"
          fill="white"
        />
        <path
          d="M8 9h8M8 13h8M8 17h4"
          stroke="#43a047"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>}
    {actions?.includes("EDIT") && <button
      className="p-1 rounded"
      title="Edit"
      onClick={() => {
        setEditHomework(row);
        setIsModalOpen(true);
      }}
    >
      <RiEdit2Fill
        size={22}
        className= "text-gray-300 hover:text-lime-600"
      />
    </button>}
    {actions?.includes("DELETE") && <button
      className="p-1 rounded"
      title="Delete"
      onClick={() => handleDeleteClick(row.id)}
    >
      <RiDeleteBin5Fill
        size={22}
        className="text-gray-300 hover:text-red-700"
      />
    </button>}
  </div>
);

interface DropdownOption {
  id: number;
  name: string;
}

const AddHomework = () => {
  const { t } = useTranslation();

  const columns: Column<TransformedHomeworkData>[] = [
    {
      header: t("homework.tableHeaderClass"),
      accessor: "class",
    },
    {
      header: t("homework.tableHeaderSection"),
      accessor: "section",
    },
    {
      header: t("homework.tableHeaderSubjectGroup"),
      accessor: "subjectGroup",
    },
    {
      header: t("homework.tableHeaderSubject"),
      accessor: "subject",
    },
    {
      header: t("homework.tableHeaderHomeworkDate"),
      accessor: "homeworkDate",
    },
    {
      header: t("homework.tableHeaderSubmissionDate"),
      accessor: "submissionDate",
    },
    {
      header: t("homework.tableHeaderEvaluationDate"),
      accessor: "evaluationDate",
      cell: (value: unknown) => (value as string || "-")
    },
    {
      header: t("homework.tableHeaderCreatedBy"),
      accessor: "createdBy",
    },
    {
      header: t("homework.tableHeaderAction"),
      accessor: "id",
      cell: (value: unknown, row: TransformedHomeworkData) => null
    }
  ];
  const [data, setData] = useState<TransformedHomeworkData[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [homeworkToDelete, setHomeworkToDelete] = useState<number | null>(null);
  const [editHomework, setEditHomework] = useState<TransformedHomeworkData | null>(null);
  const [evaluateModalOpen, setEvaluateModalOpen] = useState(false);
  const [selectedHomeworkId, setSelectedHomeworkId] = useState<number | null>(null);
  const [searchCriteria, setSearchCriteria] = useState({
    class: "",
    section: "",
    subjectGroup: "",
    subject: ""
  });
  const [classOptions, setClassOptions] = useState<DropdownOption[]>([]);
  const [sectionOptions, setSectionOptions] = useState<DropdownOption[]>([]);
  const [subjectGroupOptions, setSubjectGroupOptions] = useState<DropdownOption[]>([]);
  const [subjectOptions, setSubjectOptions] = useState<DropdownOption[]>([]);
  const [allSubjects, setAllSubjects] = useState<DropdownOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"upcoming" | "closed">("upcoming");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    setLoading(true);
    try {
      const [classesData, sectionsData, subjectGroupsData, subjectsData] = await Promise.all([
        fetchClasses(),
        fetchSections(),
        fetchSubjectGroups(),
        fetchSubjectsOriginal()
      ]);

      let classesArray: any[] = [];
      if (classesData && typeof classesData === "object" && "result" in classesData) {
        classesArray = Array.isArray(classesData.result) ? classesData.result : [];
      } else if (Array.isArray(classesData)) {
        classesArray = classesData;
      }
      setClassOptions(classesArray || []);

      let sectionsArray: any[] = [];
      if (sectionsData && typeof sectionsData === "object" && "sections" in sectionsData) {
        sectionsArray = (sectionsData as { sections: any[] }).sections || [];
      } else if (sectionsData && typeof sectionsData === "object" && "result" in sectionsData) {
        const result = (sectionsData as { result: unknown }).result;
        sectionsArray = Array.isArray(result) ? result : [];
      } else if (Array.isArray(sectionsData)) {
        sectionsArray = sectionsData as any[];
      }
      
      //  Sort alphabetically by name (natural order)
      const sortedSections = sectionsArray
        .slice() // avoid mutating original array
        .sort((a:any, b:any) => a.name.localeCompare(b.name, undefined, { numeric: true }));

      //  Store sorted result
      setSectionOptions(sortedSections)

      const subjectGroupsArray = Array.isArray(subjectGroupsData?.result)
        ? subjectGroupsData.result
        : subjectGroupsData;
      setSubjectGroupOptions(subjectGroupsArray || []);

      let subjectsArray: any[] = [];
      if (subjectsData && typeof subjectsData === "object" && "result" in subjectsData) {
        subjectsArray = Array.isArray(subjectsData.result) ? subjectsData.result : [];
      } else if (Array.isArray(subjectsData)) {
        subjectsArray = subjectsData;
      }
      setAllSubjects(subjectsArray || []);
    } catch (error) {
      console.error("Failed to load initial data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (searchCriteria.subjectGroup && allSubjects.length > 0) {
      const selectedSubjectGroupObj = subjectGroupOptions.find((sg) => String(sg.id) === searchCriteria.subjectGroup);
      if (selectedSubjectGroupObj && Array.isArray((selectedSubjectGroupObj as any).subjects)) {
        const subjectOptionsForGroup = (selectedSubjectGroupObj as any).subjects
          .map((subjId: number) => {
            const subj = allSubjects?.find?.((s) => s.id === subjId);
            return subj || null;
          })
          .filter(Boolean);
        setSubjectOptions(subjectOptionsForGroup);
      } else {
        setSubjectOptions(allSubjects);
      }
    } else {
      setSubjectOptions([]);
    }
  }, [searchCriteria.subjectGroup, allSubjects, subjectGroupOptions]);

  useEffect(() => {
    if (searchCriteria.class) {
      handleSearch();
    }
  }, [activeTab, currentPage]);

  const handleCriteriaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    setSearchCriteria((prev) => ({ ...prev, [name]: value }));
    setCurrentPage(1);

    if (name === "class") {
      setSearchCriteria((prev) => ({ ...prev, section: "", subjectGroup: "", subject: "" }));
    } else if (name === "section") {
      setSearchCriteria((prev) => ({ ...prev, subjectGroup: "", subject: "" }));
    } else if (name === "subjectGroup") {
      setSearchCriteria((prev) => ({ ...prev, subject: "" }));
    }
  };

  const handleSearch = async () => {
    if (!searchCriteria.class) {
      toast.custom((to) => (
        <Toast type="warning" message={t("homework.addHomeworkToastMessage")} onClose={() => toast.dismiss(to.id)} />
      ));
      return;
    }

    setSearching(true);
    try {
      const filters: any = {
        status: activeTab
      };

      if (searchCriteria.class) filters.classId = parseInt(searchCriteria.class);
      if (searchCriteria.section) filters.sectionId = parseInt(searchCriteria.section);
      if (searchCriteria.subjectGroup) filters.subjectGroupId = parseInt(searchCriteria.subjectGroup);
      if (searchCriteria.subject) filters.subjectId = parseInt(searchCriteria.subject);

      const homeworkData = await fetchHomeworkWithFilters(filters);
      setData(homeworkData || []);
    } catch (error) {
      console.error("Failed to search homework:", error);
    } finally {
      setSearching(false);
    }
  };

  const handleHomeworkCreated = () => {
    if (searchCriteria.class) {
      handleSearch();
    }
  };

  const handleDeleteClick = (id: number) => {
    setHomeworkToDelete(id);
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!homeworkToDelete) return;
    setDeletingId(homeworkToDelete);
    try {
      await deleteHomework(homeworkToDelete);
      toast.custom((to) => (
        <Toast type="error" message={t("homework.toastSuccessMessage")} onClose={() => toast.dismiss(to.id)} />
      ));
      handleHomeworkCreated();
    } catch (error) {
      let errorMessage = t("homework.addHomeworkToastMessage");
      if (error && typeof error === "object" && "message" in error) {
        errorMessage = (error as any).message || errorMessage;
      }
      toast.custom((to) => <Toast type="error" message={errorMessage} onClose={() => toast.dismiss(to.id)} />);
    } finally {
      setDeletingId(null);
      setDeleteModalOpen(false);
      setHomeworkToDelete(null);
    }
  };

  const filters = (
    <>
      <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
        <div className="rounded-full bg-[#4E99AD]/10 text-[#4E99AD] w-14 h-14 flex items-center justify-center">
          <FaBook size={28} />
        </div>
        Select Criteria 
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6 items-end w-full">
        <div>
          <label className="block font-semibold mb-1" htmlFor="class">
            Class <span className="text-red-500">*</span>
          </label>
          <select
            className="
              w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm 
              focus:outline-none focus:ring-2 focus:ring-[#4E99AD] 
              bg-white disabled:bg-gray-100
            "
            name="class"
            id="class"
            value={searchCriteria.class}
            onChange={handleCriteriaChange}
            disabled={loading}
          >
            <option value="">Select</option>
            {classOptions.map((classItem) => (
              <option key={classItem.id} value={classItem.id}>
                {classItem.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block font-semibold mb-1" htmlFor="section">
            Section
          </label>
          <select
            className="
              w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm 
              focus:outline-none focus:ring-2 focus:ring-[#4E99AD] 
              bg-white disabled:bg-gray-100
            "
            name="section"
            id="section"
            value={searchCriteria.section}
            onChange={handleCriteriaChange}
            disabled={loading}
          >
            <option value="">Select</option>
            {(() => {
              const selectedClassObj = classOptions.find((cls) => String(cls.id) === searchCriteria.class);
              const classWithSections = selectedClassObj as any;
              const filteredSections =
                classWithSections && Array.isArray(classWithSections.sections)
                  ? sectionOptions.filter((sec) => classWithSections.sections.includes(Number(sec.id)))
                  : [];
              return filteredSections.map((section) => (
                <option key={section.id} value={section.id}>
                  {section.name}
                </option>
              ));
            })()}
          </select>
        </div>
        <div>
          <label className="block font-semibold mb-1" htmlFor="subjectGroup">
            {t("homework.tableHeaderSubjectGroup")}
          </label>
          <select
            className="
              w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm 
              focus:outline-none focus:ring-2 focus:ring-[#4E99AD] 
              bg-white disabled:bg-gray-100
            "
            name="subjectGroup" 
            id="subjectGroup"
            value={searchCriteria.subjectGroup}
            onChange={handleCriteriaChange}
            disabled={loading}
          >
            <option value="">{t("homework.select")}</option>
            {(() => {
              const selectedClassObj = classOptions.find((cls) => String(cls.id) === searchCriteria.class);
              const filteredSubjectGroups =
                selectedClassObj && searchCriteria.section
                  ? subjectGroupOptions.filter((sg) => {
                      const sgWithRelations = sg as any;
                      return (
                        sgWithRelations.class_ === selectedClassObj.id &&
                        Array.isArray(sgWithRelations.sections) &&
                        sgWithRelations.sections.includes(Number(searchCriteria.section))
                      );
                    })
                  : [];
              return filteredSubjectGroups.map((subjectGroup) => (
                <option key={subjectGroup.id} value={subjectGroup.id}>
                  {subjectGroup.name}
                </option>
              ));
            })()}
          </select>
        </div>
        <div>
          <label className="block font-semibold mb-1" htmlFor="subject">
            {t("homework.tableHeaderSubject")}
          </label>
          <select
            className="
              w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm 
              focus:outline-none focus:ring-2 focus:ring-[#4E99AD] 
              bg-white disabled:bg-gray-100
            "
            name="subject"
            id="subject"
            value={searchCriteria.subject}
            onChange={handleCriteriaChange}
            disabled={loading}
          >
            <option value="">{t("homework.select")}</option>
            {subjectOptions.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2 md:col-span-3 lg:col-span-4 flex justify-end mt-2 w-full">
          <Button
            variant="contained"
            bgColor="bg-[#4E99AD]"
            textColor="text-white"
            className="w-full sm:w-auto disabled:opacity-50"
            onClick={handleSearch}
            disabled={loading || searching}
          >
            <span className="inline-flex items-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4 mr-1"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              {searching ? "Searching..." : "Search"}
            </span>
          </Button>
        </div>
      </div>
    </>
  );

  const emptyContent = (
    <tr>
      <td colSpan={columns.length} className="py-12 text-center">
        <div className="flex flex-col items-center justify-center">
          <span className="text-red-400 mb-2">No data available in table</span>
          <svg width="100" height="100" fill="none" viewBox="0 0 24 24" className="mb-2">
            <rect x="3" y="6" width="18" height="13" rx="2" fill="#f3f4f6" />
            <rect x="7" y="10" width="10" height="1.5" rx="0.75" fill="#e5e7eb" />
            <rect x="7" y="13" width="6" height="1.5" rx="0.75" fill="#e5e7eb" />
          </svg>
          <div className="text-green-700">&larr; Add new record or search with different criteria.</div>
        </div>
      </td>
    </tr>
  );

  const paginatedData = data.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalItems = data.length;

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  // Override the Action column cell to use the ActionCell component
  const enhancedColumns = [...columns];
  enhancedColumns[enhancedColumns.length - 1].cell = (value: unknown, row: TransformedHomeworkData) => (
    <ActionCell
      row={row}
      setEditHomework={setEditHomework}
      setIsModalOpen={setIsModalOpen}
      setEvaluateModalOpen={setEvaluateModalOpen}
      setSelectedHomeworkId={setSelectedHomeworkId}
      handleDeleteClick={handleDeleteClick}
    />
  );

  return (
    <div className="max-w-screen-2xl w-full mx-auto p-2 sm:p-4 md:p-6 lg:p-8 !pt-0 gap-5 flex flex-col">
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-2 sm:p-4 md:p-6 lg:p-4 w-full">
        {filters}
      </div>
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-4 w-full">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4 gap-2 md:gap-4">
          <div className="flex items-center gap-2">
            <div className="rounded-full bg-[#4E99AD]/10 text-[#4E99AD] w-14 h-14 flex items-center justify-center">
              <FaBook size={28} />
            </div>
            <h2 className="font-bold text-xl md:text-2xl leading-none">{t("homework.homeworkList")}</h2>
          </div>
          {actions?.includes("ADD") && <Button
            variant="contained"
            bgColor="bg-[#4E99AD]"
            textColor="text-white"
            className="h-10 px-5 w-full md:w-auto"
            onClick={() => setIsModalOpen(true)}
          >
            <span className="inline-flex items-center">
              {t("homework.addHomeworkButton")}
            </span>
          </Button>}
        </div>
        <div>
          <div className="flex flex-wrap gap-4 overflow-x-auto border-b border-gray-200 mb-4">
            <button
              className={`pb-2 px-4 font-semibold whitespace-nowrap ${
                activeTab === "upcoming" ? "border-b-2 border-[#4E99AD] text-[#4E99AD]" : "text-gray-500"
              }`}
              onClick={() => {
                setActiveTab("upcoming");
                setCurrentPage(1);
              }}
            >
              {t("homework.upcomingHomeworkTab")}
            </button>
            <button
              className={`pb-2 px-4 font-semibold whitespace-nowrap ${
                activeTab === "closed" ? "border-b-2 border-[#4E99AD] text-[#4E99AD]" : "text-gray-500"
              }`}
              onClick={() => {
                setActiveTab("closed");
                setCurrentPage(1);
              }}
            >
              {t("homework.closedHomeworkTab")}
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <CommonTable<TransformedHomeworkData>
            columns={enhancedColumns}
            data={paginatedData}
            currentPage={currentPage}
            pageSize={itemsPerPage}
            totalItems={totalItems}
            onPageChange={handlePageChange}
            loading={loading || searching}
          />
        </div>
      </div>
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
        title={t("homework.deleteModalTitle")}
        message={t("homework.deleteModalMessage")}
        confirmLabel={t("homework.deleteModalConfirmLabel")}
        cancelLabel={t("homework.deleteModalCancelLabel")}
        type="delete"
      />
      {isModalOpen && <AddHomeworkModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditHomework(null);
        }}
        onHomeworkCreated={handleHomeworkCreated}
        editData={editHomework}
        onHomeworkUpdated={async (id, changedFields) => {
          await updateHomework(id, changedFields);
          setIsModalOpen(false);
          setEditHomework(null);
          handleHomeworkCreated();
        }}
      />}
      <EvaluateHomeworkModal
        isOpen={evaluateModalOpen}
        onClose={() => setEvaluateModalOpen(false)}
        homeworkId={selectedHomeworkId}
        onEvaluationSaved={handleHomeworkCreated}
      />
    </div>
  );
};

export default AddHomework;