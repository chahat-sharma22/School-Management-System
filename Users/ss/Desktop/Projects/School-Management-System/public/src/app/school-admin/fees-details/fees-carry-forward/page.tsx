"use client";

import React, { useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { fetchClasses } from '@/lib/api/academics/classes';
import { fetchSections } from '@/lib/api/academics/sections';
import { searchStudentFees } from '@/lib/api/student-info/student-details';
import { saveCarryForwardBalances, updateStudentFees } from '@/lib/api/student-info/student-details';
import toast from 'react-hot-toast';
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { useCurrencyStore } from "@/lib/store/currencyStore";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import ExportMenu from "@/components/ui/ExportMenu";
import { getCurrentTenantId } from "@/lib/utils";

const FeesCarryForwardPage = () => {
  const { t, i18n } = useTranslation();
  const [criteria, setCriteria] = useState({ class: "", section: "" });
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [classOptions, setClassOptions] = useState<any[]>([]);
  const [sectionOptions, setSectionOptions] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const actions = getModuleActions("Fees Collection", "Fees Carry Forward")
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  const tableRef = useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    fetchClasses().then((res) => setClassOptions(Array.isArray(res) ? res : res?.result || []));
    fetchSections().then((res) => {
      let sectionsData: any[] = [];
      if (res && typeof res === "object" && "sections" in res) {
        sectionsData = (res as { sections: any[] }).sections || [];
      } else if (res && typeof res === "object" && "result" in res) {
        const result = (res as { result: unknown }).result;
        sectionsData = Array.isArray(result) ? result : [];
      } else if (Array.isArray(res)) {
        sectionsData = res as any[];
      }

      // setSectionOptions(sectionsData);
      // Sort alphabetically by section name
      const sortedSections = sectionsData
        .slice() // avoid mutating original array
        .sort((a, b) => a.name.localeCompare(b.name));

      setSectionOptions(sortedSections);
    });
  }, []);

  const handleCriteriaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setCriteria({ ...criteria, [e.target.name]: e.target.value });
  };

  const handleSearch = async () => {
    setLoading(true);
    setError(null);
    setData([]);
    try {
      const classId = Number(criteria.class);
      const sectionId = Number(criteria.section);
      if (!classId || !sectionId) throw new Error(t('feesCarryForward.criteria.errors.needClassSection'));
      const result = await searchStudentFees({ class_: classId, section: sectionId });
      setData(Array.isArray(result) ? result : result?.result || []);
    } catch (err: any) {
      setError(err.message || t('feesCarryForward.criteria.errors.loadFailed'));
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  const buildExportFilters = (): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;

    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)]);
    }
  if (criteria.class) filters.push(["student.class_", "=", Number(criteria.class)]);
  if (criteria.section) filters.push(["student.section", "=", Number(criteria.section)]);

    return filters;
  };
  
  const handleBalanceChange = (idx: number, value: string) => {
    setData(data.map((row, i) => i === idx ? { ...row, balance: value } : row));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const nonZeroBalances = data.filter((row) => {
        const balanceValue = Number(row.balance?.decimal || row.balance || 0);
        return balanceValue !== 0.00;
      });

      if (nonZeroBalances.length === 0) {
        toast.success(t('feesCarryForward.toast.nothingToSave'));
        return;
      }

      const toCreate: Array<{ student_id: number; balance: number }> = [];
      const toUpdate: Array<{ fee_id: number; balance: number }> = [];

      for (const row of nonZeroBalances) {
        const studentId = row.id || row.student_id || row.admission_no;
        const newBalance = Number(row.balance?.decimal || row.balance || 0);
        const existingBalance = Number(row.existing_balance?.decimal || row.existing_balance || 0);
        console.log("existing_balance---->", existingBalance);


        if (existingBalance === 0) {
          toCreate.push({ student_id: studentId, balance: newBalance });
        } else {
          toUpdate.push({ fee_id: row.fee_id, balance: newBalance });
        }
      }

      if (toCreate.length > 0) {
        await saveCarryForwardBalances(toCreate.map(item => ({ student: item.student_id, balance: item.balance })));
      }

      if (toUpdate.length > 0) {
        for (const update of toUpdate) {
          await updateStudentFees(update.fee_id, { balance: update.balance });
        }
      }

      toast.success(t('feesCarryForward.toast.saved'));
    } catch (err: any) {
      toast.error(err.message || t('feesCarryForward.toast.saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  function formatDate(dateObj: any) {
    if (!dateObj || typeof dateObj !== 'object') return '';
    const { year, month, day } = dateObj;
    try {
      const locale = i18n?.language || (typeof navigator !== 'undefined' ? navigator.language : 'en-US');
      const d = new Date(Number(year), Number(month) - 1, Number(day));
      return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(d);
    } catch {
      const mm = String(month).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      return `${dd}/${mm}/${year}`;
    }
  }

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        {/* Header */}
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="12" fill="#2563eb" fillOpacity="0.15" />
                <path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" fill="#4E99AD" />
              </svg>
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t('feesCarryForward.title')}</h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t('feesCarryForward.subtitle')}
              </div>
            </div>
          </div>
        </Flex>
        {/* Criteria card */}
        <div className="p-4">
          <div className="bg-white rounded-lg shadow-none p-0 mb-6 w-full">
            <div className="text-lg font-semibold mb-2">{t('feesCarryForward.criteria.title')}</div>
            <div className="flex flex-wrap gap-6 items-end">
              <div className="flex-1 min-w-[220px]">
                <label className="block font-medium mb-1">{t('feesCarryForward.criteria.class')} <span className="text-red-600">*</span></label>
                <select
                  name="class"
                  value={criteria.class}
                  onChange={handleCriteriaChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                >
                  <option value="">{t('feesCarryForward.criteria.select')}</option>
                  {classOptions.map((cls) => (
                    <option key={cls.id} value={cls.id}>{cls.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex-1 min-w-[220px]">
                <label className="block font-medium mb-1">{t('feesCarryForward.criteria.section')} <span className="text-red-600">*</span></label>
                <select
                  name="section"
                  value={criteria.section}
                  onChange={handleCriteriaChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                >
                  <option value="">{t('feesCarryForward.criteria.select')}</option>
                  {sectionOptions.map((sec) => (
                    <option key={sec.id} value={sec.id}>{sec.name}</option>
                  ))}
                </select>
              </div>
              <button
                className="bg-[#4E99AD] hover:bg-[#4E99AD] text-white px-6 py-2 rounded flex items-center gap-2"
                onClick={handleSearch}
                disabled={!criteria.class || !criteria.section || loading}
              >
                {loading ? t('feesCarryForward.criteria.searching') : t('feesCarryForward.criteria.search')}
              </button>
              <ExportMenu
                  model="school.student.fees"
                  userId={Number(localStorage.getItem("userId")) || 1}
                  fields={[
                    "student.first_name",
                    "student.admission_no",
                    "student.admission_date",
                    "student.roll_number",
                    "student.father_name",
                    "balance"
                  ]}
                  fileName="fees_carryforward"
                  options={["csv", "excel", "pdf", "print"]}
                  tableRef={tableRef}
                  filters={buildExportFilters()}
                  disabled={loading || data.length === 0}
                />
            </div>
          </div>
          {/* Results table */}
          <div className="w-full overflow-x-auto">
          <div ref={tableRef} className="table-print-container">
            <table className="min-w-[900px] divide-y divide-gray-200 text-xs sm:text-sm">
              <thead>
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('feesCarryForward.table.studentName')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('feesCarryForward.table.admissionNo')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('feesCarryForward.table.admissionDate')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('feesCarryForward.table.rollNumber')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('feesCarryForward.table.fatherName')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('feesCarryForward.table.balance')} ({currencySymbol})</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-gray-400">{t('feesCarryForward.states.loading')}</td>
                  </tr>
                ) : data.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-gray-400">
                      {t('feesCarryForward.states.empty')}
                    </td>
                  </tr>
                ) : (
                  data.map((row, idx) => (
                    <tr key={idx}>
                      <td className="px-6 py-4 whitespace-nowrap">{row["student."]?.first_name || ''}</td>
                      <td className="px-6 py-4 whitespace-nowrap">{row["student."]?.admission_no || ''}</td>
                      <td className="px-6 py-4 whitespace-nowrap">{
                        row["student."]?.admission_date
                          ? `${String(row["student."]?.admission_date.day).padStart(2, '0')}/${String(row["student."]?.admission_date.month).padStart(2, '0')}/${row["student."]?.admission_date.year}`
                          : ''
                      }</td>
                      <td className="px-6 py-4 whitespace-nowrap">{row["student."]?.roll_number || ''}</td>
                      <td className="px-6 py-4 whitespace-nowrap">{row["student."]["parents."]?.father_name || 'N/A'}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <input
                          type="number"
                          value={row.balance?.decimal || row.balance || ''}
                          onChange={(e) => handleBalanceChange(idx, e.target.value)}
                          className="w-full px-2 py-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                          step="0.01"
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            </div>
          </div>
          {/* Save button */}
          {data.length > 0 && (
            <div className="mt-6 flex justify-end">
              <button
                className="bg-[#4E99AD] hover:bg-[#4E99AD] text-white px-6 py-2 rounded flex items-center gap-2"
                onClick={handleSave}
                disabled={saving}
              >
                {actions?.includes("EDIT") && (saving ? t('feesCarryForward.actions.saving') : t('feesCarryForward.actions.saveBalances'))}
              </button>
            </div>
          )}
        </div>
      </section>
    </Stack>
  );
};

export default FeesCarryForwardPage;