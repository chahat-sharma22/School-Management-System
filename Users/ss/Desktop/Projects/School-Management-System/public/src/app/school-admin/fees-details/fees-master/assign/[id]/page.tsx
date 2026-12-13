"use client";

import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useParams, useRouter } from "next/navigation";
import { fetchClasses } from '@/lib/api/academics/classes';
import { fetchSections } from '@/lib/api/academics/sections';
import { 
  getFeesMasterById, 
  createStudentFeeMasterAssignment, 
  deleteStudentFeeMasterAssignment, 
  getStudentFeeMasterAssignments,
  batchStudentFeeMasterAssignment,
  batchRemoveStudentFeeMasterAssignment,
  getStudentFeeMasterAssociationIds
} from '@/lib/api/fees-master';
import { trytonApiCall } from "@/lib/utils";
import PageHeader from '@/components/ui/PageHeader';
import Button from "@/components/ui/Button";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { useCurrencyStore } from "@/lib/store/currencyStore";
import { MdShield } from "react-icons/md";

interface Student {
  id: number;
  admission_no: string;
  first_name: string;
  last_name: string;
  class_: number;
  "class_.": {
    name: string;
  };
  section: number;
  "section.": {
    name: string;
  };
  "category.": {
    name: string;
  };
  gender: string;
  rte: boolean;
  father_name: string;
  "parents.": {
    father_name: string;
  }[];
  has_fee_master?: boolean;
}

interface FeeMasterDetails {
  id: number;
  fees_group: any;
  fees_type: any;
  amount: number;
  due_date: string;
  fine_type: string;
  fine_percentage: number;
  fine_fixed: number;
}

const FeeMasterAssignmentPage = () => {
  const params = useParams();
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const feeMasterId = params?.id ? Number(params.id) : null;
  const currencyCode = useCurrencyStore((s) => s.currencyCode) || "USD";
  // State for fee master details
  const [feeMaster, setFeeMaster] = useState<FeeMasterDetails | null>(null);
  const [domain, setDomain] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // State for filtering criteria
  const [criteria, setCriteria] = useState({
    class: '',
    section: '',
    category: '',
    gender: '',
    rte: ''
  });

  // State for dropdowns
  const [classOptions, setClassOptions] = useState<any[]>([]);
  const [sectionOptions, setSectionOptions] = useState<any[]>([]);
  const [classMap, setClassMap] = useState<Record<number, string>>({});
  const [sectionMap, setSectionMap] = useState<Record<number, string>>({});

  // State for students
  const [students, setStudents] = useState<Student[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<Student[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [selectedStudents, setSelectedStudents] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);
  
  // Confirmation dialog state
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [confirmData, setConfirmData] = useState<{
    toAdd: number[];
    toRemove: number[];
    toAddCount: number;
    toRemoveCount: number;
  } | null>(null);

  // Category options
  const categoryOptions = [
    { value: '', label: t('feesMaster.assign.criteria.selectOption') },
    { value: 'General', label: 'General' },
    { value: 'OBC', label: 'OBC' },
    { value: 'Special', label: 'Special' },
    { value: 'Physically Challenged', label: 'Physically Challenged' }
  ];

  // Gender options
  const genderOptions = [
    { value: '', label: t('feesMaster.assign.criteria.selectOption') },
    { value: 'male', label: t('feesMaster.assign.students.columns.gender', { defaultValue: 'Gender' }) === 'Sexe' ? 'male' : 'male' },
    { value: 'female', label: t('feesMaster.assign.students.columns.gender', { defaultValue: 'Gender' }) === 'Sexe' ? 'female' : 'female' }
  ];

  // RTE options
  const rteOptions = [
    { value: '', label: t('feesMaster.assign.criteria.selectOption') },
    { value: 'Yes', label: 'Yes' },
    { value: 'No', label: 'No' }
  ];

  // Load fee master details
  useEffect(() => {
    if (!feeMasterId) return;
    
    const loadFeeMaster = async () => {
      try {
        const feeMasterData = await getFeesMasterById(feeMasterId);
        if (feeMasterData) {
          setFeeMaster({
            id: feeMasterData.id,
            fees_group: feeMasterData["fees_group."] || '',
            fees_type: feeMasterData["fees_type."] || '',
            amount: feeMasterData.amount?.decimal ? Number(feeMasterData.amount.decimal) : feeMasterData.amount || 0,
            due_date: feeMasterData.due_date || '',
            fine_type: feeMasterData.fine_type || 'none',
            fine_percentage: feeMasterData.fine_percentage?.decimal ? Number(feeMasterData.fine_percentage.decimal) : feeMasterData.fine_percentage || 0,
            fine_fixed: feeMasterData.fine_fixed?.decimal ? Number(feeMasterData.fine_fixed.decimal) : feeMasterData.fine_fixed || 0
          });
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load fee master details');
        
      } finally {
        setLoading(false);
      }
    };

    loadFeeMaster();
  }, [feeMasterId]);

  // Load classes and sections
  useEffect(() => {
    const loadDropdowns = async () => {
      try {
        // Fetch classes
        const classesRes = await fetchClasses();
        const classes = Array.isArray(classesRes) ? classesRes : classesRes?.result || [];
        setClassOptions(classes);
        const classMap: Record<number, string> = {};
        classes.forEach((c: any) => { classMap[c.id] = c.name; });
        setClassMap(classMap);

        // Fetch sections
        const sectionsRes = await fetchSections();
        let sectionsData: any[] = [];
        if (sectionsRes && typeof sectionsRes === "object" && "sections" in sectionsRes) {
          sectionsData = (sectionsRes as { sections: any[] }).sections || [];
        } else if (sectionsRes && typeof sectionsRes === "object" && "result" in sectionsRes) {
          const result = (sectionsRes as { result: unknown }).result;
          sectionsData = Array.isArray(result) ? result : [];
        } else if (Array.isArray(sectionsRes)) {
          sectionsData = sectionsRes as any[];
        }
            const sortedSections = sectionsData
      .slice() 
      .sort((a, b) => a.name.localeCompare(b.name));

      setSectionOptions(sortedSections);
        const sectionMap: Record<number, string> = {};
        sectionsData.forEach((s: any) => { sectionMap[s.id] = s.name; });
        setSectionMap(sectionMap);
      } catch (err) {
        console.error('Failed to load dropdowns:', err);
      }
    };

    loadDropdowns();
  }, []);

  // Handle criteria changes
  const handleCriteriaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'class') {
      setCriteria(prev => ({ ...prev, class: value, section: '' }));
    } else {
      setCriteria(prev => ({ ...prev, [name]: value }));
    }
  };

  // Search students based on criteria
  const handleSearch = async () => {
    if (!criteria.class || !criteria.section) {
      toast.custom((tTo) => (
        <Toast
          type="warning"
          message={t('feesMaster.assign.criteria.warnings.needClassSection')}
          subText={t('feesMaster.assign.criteria.warnings.needClassSectionSub')}
          onClose={() => toast.dismiss(tTo.id)}
        />
      ));
      return;
    }

    setStudentsLoading(true);
    try {
      const domain: any[] = [
        ['class_sections.class_', '=', Number(criteria.class)],
        ['class_sections.section', '=', Number(criteria.section)]
      ];

      if (criteria.category) {
        domain.push(['category', '=', criteria.category]);
      }
      if (criteria.gender) {
        domain.push(['gender', '=', criteria.gender]);
      }
      if (criteria.rte) {
        domain.push(['rte', '=', criteria.rte === 'Yes']);
      }
      setDomain(domain);
      // domain.push(["fee_master", "=", feeMasterId]);

      const body = {
        jsonrpc: "2.0",
        method: "model.school.student.search_read",
        id: 1,
        params: [
          domain,
          0,
          null,
          null,
          [
            "id",
            "admission_no",
            "first_name",
            "last_name",
            "class_",
            "section.name",
            "category.name",
            "gender",
            "rte",
            "parents.father_name"
          ],
          {}
        ]
      };

      const response = await trytonApiCall(body);
      const studentsData = Array.isArray(response) ? response : response?.result || [];
      
      // Check which students already have this fee master applied
      const studentsWithFeeMasterStatus = await Promise.all(
        studentsData.map(async (student: any) => {
          try {
            if (feeMasterId === null) {
              throw new Error("Invalid feeMasterId");
            }
            const feeMasterResponse = await getStudentFeeMasterAssignments(Number(feeMasterId), domain as any[]);
            const assignments = Array.isArray(feeMasterResponse) ? feeMasterResponse : 
                               feeMasterResponse?.result || [];
            const hasFeeMaster = assignments.some((assignment: any) => assignment.id === student.id);
            
            return {
              ...student,
              has_fee_master: hasFeeMaster
            };
          } catch (err) {
            return {
              ...student,
              has_fee_master: false
            };
          }
        })
      );

      setStudents(studentsWithFeeMasterStatus);
      const unassignedStudents = studentsWithFeeMasterStatus.filter(s => !s.has_fee_master);
      setFilteredStudents(unassignedStudents);
      
      // Pre-select students who already have the fee master
      const preSelected = studentsWithFeeMasterStatus
        .filter(s => s.has_fee_master)
        .map(s => s.id);
      setSelectedStudents(preSelected);

    } catch (err: any) {
      setError(err.message || 'Failed to fetch students');
      
    } finally {
      setStudentsLoading(false);
    }
  };

  // Handle student selection
  const handleStudentSelect = (studentId: number, checked: boolean) => {
    if (checked) {
      setSelectedStudents(prev => [...prev, studentId]);
    } else {
      setSelectedStudents(prev => prev.filter(id => id !== studentId));
    }
  };

  // Handle select all
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedStudents(filteredStudents.map(s => s.id));
    } else {
      setSelectedStudents([]);
    }
  };

  // Save fee master assignments
  const handleSave = async () => {
    // if (selectedStudents.length === 0) {
    //   toast.custom((t) => (
    //     <Toast
    //       type="warning"
    //       message="No students selected"
    //       subText="Please select at least one student to apply the fee master"
    //       onClose={() => toast.dismiss(t.id)}
    //     />
    //   ));
    //   return;
    // }

    try {
      if (feeMasterId === null) {
        throw new Error("Invalid feeMasterId");
      }

      // Get currently assigned students
      const currentAssignments = await getStudentFeeMasterAssignments(Number(feeMasterId), domain as any[]);
      const assignments = Array.isArray(currentAssignments) ? currentAssignments : 
                         currentAssignments?.result || [];
      const currentStudentIds = assignments.map((a: any) => a.id);

      // Determine which students to add and remove
      const toAdd = selectedStudents.filter(id => !currentStudentIds.includes(id));
      const toRemove = currentStudentIds.filter((id: number) => !selectedStudents.includes(id));

      const totalChanges = toAdd.length + toRemove.length;
      if (totalChanges === 0) {
        toast.custom((t) => (
          <Toast
            type="info"
            message="No changes to save"
            subText="All selected students already have the correct fee master assignment"
            onClose={() => toast.dismiss(t.id)}
          />
        ));
        return;
      }

      // Show confirmation dialog
      setConfirmData({
        toAdd,
        toRemove,
        toAddCount: toAdd.length,
        toRemoveCount: toRemove.length
      });
      setShowConfirmDialog(true);

    } catch (err: any) {
      console.error("error in handleSave", err);
      
    }
  };

  // Confirm and execute the save operation
  const confirmSave = async () => {
    if (!confirmData || feeMasterId === null) return;
    
    setSaving(true);
    try {
      // Get currently assigned students for association IDs
      const currentAssignments = await getStudentFeeMasterAssignments(Number(feeMasterId), domain as any[]);
      const assignments = Array.isArray(currentAssignments) ? currentAssignments : 
                         currentAssignments?.result || [];

      // Remove fee masters for students no longer selected using batch "remove" operation
      if (confirmData.toRemove.length > 0) {
        // Process each student individually to remove their fee master associations
        for (const studentId of confirmData.toRemove) {
          const studentAssignment = assignments.find((assignment: any) => assignment.id === studentId);
          if (studentAssignment && studentAssignment["fees_detail."]) {
            const associationIdsToRemove = studentAssignment["fees_detail."].map((d: any) => d.id);
            if (associationIdsToRemove.length > 0) {
              await batchRemoveStudentFeeMasterAssignment({
                studentsId: confirmData.toRemove,
                associationIds: associationIdsToRemove
              });
            }
          }
        }
      }

      // Add fee masters for newly selected students using batch "add" operation
      if (confirmData.toAdd.length > 0) {
        await batchStudentFeeMasterAssignment({
          students: confirmData.toAdd,
          fee_master: feeMasterId,
          operation: 'create'
        });
      }

      toast.custom((t) => (
        <Toast
          type="success"
          message="Fee master assignments saved successfully"
          onClose={() => toast.dismiss(t.id)}
        />
      ));

      // Refresh the student list
      handleSearch();

    } catch (err: any) {
      console.error("error in confirmSave", err);
      
    } finally {
      setSaving(false);
      setShowConfirmDialog(false);
      setConfirmData(null);
    }
  };

  // Cancel the confirmation dialog
  const cancelSave = () => {
    setShowConfirmDialog(false);
    setConfirmData(null);
  };

  const formatAmount = (amount: number) => {
    const locale = i18n?.language || (typeof navigator !== 'undefined' ? navigator.language : 'en-US');
    try {
      return new Intl.NumberFormat(locale, { style: 'currency', currency: currencyCode, minimumFractionDigits: 2 }).format(amount);
    } catch {
      return amount.toFixed(2);
    }
  };

  const formatDate = (dateStr: any) => {
    if (!dateStr) return 'Not set';
    try {
      // const date = new Date(dateStr);
      // return date.toLocaleDateString();
      if (typeof dateStr === 'object' && dateStr !== null && 'year' in dateStr && 'month' in dateStr && 'day' in dateStr) {
        const locale = i18n?.language || (typeof navigator !== 'undefined' ? navigator.language : 'en-US');
        const date = new Date(Number(dateStr.year), Number(dateStr.month) - 1, Number(dateStr.day));
        return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(date);
      }
      return dateStr || '';
    } catch {
      return dateStr;
    }
  };

  const getFineTypeText = (fineType: string, finePercentage: number, fineFixed: number) => {
    switch (fineType) {
      case 'percentage':
        return `Percentage (${finePercentage}%)`;
      case 'fixed':
        return `Fixed (${formatAmount(fineFixed)})`;
      case 'cumulative':
        return 'Cumulative';
      default:
        return 'None';
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex justify-center items-center min-h-[400px]">
          <div className="text-gray-400 text-lg">{t('feesDetails.common.loading')}</div>
        </div>
      </div>
    );
  }

  if (error || !feeMaster) {
    return (
      <div className="p-6">
        <div className="flex justify-center items-center min-h-[400px]">
          <div className="text-red-500 text-lg">{error || t('common.notFound', { defaultValue: 'Not found' })}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-1">
<div className="flex justify-between items-center gap-3 mb-6 bg-white p-4 rounded-lg shadow">
  <div className="flex items-center">
    <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
      <MdShield size={28} />
    </div>
    <div>
      <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
        {t('quickFees.title')}
      </h2>
      <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
        {t('feesDetails.type.subtitle')}
      </div>
    </div>
  </div>

  <button
    className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded flex items-center"
    onClick={() => router.back()}
  >
    <span className="mr-2">&larr;</span> {t('feesMaster.assign.back')}
  </button>
</div>


      <Stack gap={6}>
        {/* Select Criteria Section */}
        <section className="bg-white rounded-lg shadow p-4">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">{t('feesMaster.assign.criteria.select')}</h3>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
            <FormField>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('feesMaster.assign.criteria.class')}</label>
              <select
                name="class"
                value={criteria.class}
                onChange={handleCriteriaChange}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
              >
                <option value="">{t('feesMaster.assign.criteria.selectClass')}</option>
                {classOptions.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('feesMaster.assign.criteria.section')}</label>
              <select
                name="section"
                value={criteria.section}
                onChange={handleCriteriaChange}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                disabled={!criteria.class}
              >
                <option value="">{t('feesMaster.assign.criteria.selectSection')}</option>
                {sectionOptions.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('feesMaster.assign.criteria.category')}</label>
              <select
                name="category"
                value={criteria.category}
                onChange={handleCriteriaChange}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
              >
                {categoryOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('feesMaster.assign.criteria.gender')}</label>
              <select
                name="gender"
                value={criteria.gender}
                onChange={handleCriteriaChange}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
              >
                {genderOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('feesMaster.assign.criteria.rte')}</label>
              <select
                name="rte"
                value={criteria.rte}
                onChange={handleCriteriaChange}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
              >
                {rteOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          
          <div className="mt-4">
            <Button
              onClick={handleSearch}
              className="bg-[#4E99AD] hover:bg-[#4E99AD] text-white px-6 py-2 rounded-md flex items-center"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              {t('feesMaster.assign.criteria.search')}
            </Button>
          </div>
        </section>

        {/* Assign Fee Master Section */}
        {criteria.class && criteria.section && (
          <section className="bg-white rounded-lg shadow p-4">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">{t('feesMaster.assign.title')}</h3>
            
            {/* Fee Master Details */}
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <h4 className="font-medium text-gray-800 mb-2">{t('feesMaster.assign.details.title')}</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <span className="text-sm text-gray-600">{t('feesMaster.assign.details.group')}</span>
                  <div className="font-medium">{feeMaster.fees_group?.name || 'N/A'}</div>
                </div>
                <div>
                  <span className="text-sm text-gray-600">{t('feesMaster.assign.details.type')}</span>
                  <div className="font-medium">{feeMaster.fees_type?.name || 'N/A'}</div>
                </div>
                <div>
                  <span className="text-sm text-gray-600">{t('feesMaster.assign.details.amount')}</span>
                  <div className="font-medium">{formatAmount(feeMaster.amount)}</div>
                </div>
                <div>
                  <span className="text-sm text-gray-600">{t('feesMaster.assign.details.dueDate')}</span>
                  <div className="font-medium">{formatDate(feeMaster.due_date)}</div>
                </div>
                <div>
                  <span className="text-sm text-gray-600">{t('feesMaster.assign.details.fineType')}</span>
                  <div className="font-medium">{getFineTypeText(feeMaster.fine_type, feeMaster.fine_percentage, feeMaster.fine_fixed)}</div>
                </div>
              </div>
            </div>

            {/* Students Table */}
            {studentsLoading ? (
              <div className="flex justify-center items-center py-8">
                <div className="text-gray-400">{t('feesMaster.assign.students.loading')}</div>
              </div>
            ) : filteredStudents.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <input
                          type="checkbox"
                          checked={selectedStudents.length === filteredStudents.length && filteredStudents.length > 0}
                          onChange={(e) => handleSelectAll(e.target.checked)}
                          className="rounded border-gray-300 text-[#4E99AD] focus:ring-[#4E99AD]"
                        />
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Admission No
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Student Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Class
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Father Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Category
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Gender
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredStudents.map((student) => (
                      <tr key={student.id} >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={selectedStudents.includes(student.id)}
                            onChange={(e) => handleStudentSelect(student.id, e.target.checked)}
                            className="rounded border-gray-300 text-[#4E99AD] focus:ring-[#4E99AD]"
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {student.admission_no}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {student.first_name} {student.last_name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {classMap[student.class_] || student["class_."]?.name} ({sectionMap[student.section] || student["section."].name})
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {student["parents."][0].father_name || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {student["category."].name || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {student.gender === 'male' ? 'Male' : 'Female'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-400">{students.length === 0 ? t('feesMaster.assign.students.none') : t('feesMaster.assign.students.noMatch')}</div>
            )}

            {/* Save Button */}
            {filteredStudents.length > 0 && (
              <div className="mt-6 flex justify-end">
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-[#4E99AD] hover:bg-[#4E99AD] text-white px-6 py-2 rounded-md disabled:opacity-50"
                >
                  {saving ? t('feesMaster.assign.save.saving') : t('feesMaster.assign.save.button')}
                </Button>
              </div>
            )}
          </section>
        )}
      </Stack>

      {/* Confirmation Dialog */}
      <ConfirmModal
        isOpen={showConfirmDialog}
        onClose={cancelSave}
        onConfirm={confirmSave}
        title={t('feesMaster.assign.save.confirmTitle')}
        message={
          confirmData 
            ? `${t('feesDetails.common.areYouSure')}`
            : ""
        }
        confirmLabel={t('feesMaster.assign.save.confirmYes')}
        cancelLabel={t('feesMaster.assign.save.confirmCancel')}
        type="save"
      />
    </div>
  );
};

export default FeeMasterAssignmentPage;


