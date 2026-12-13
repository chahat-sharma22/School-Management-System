"use client";

import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import PageHeader from '@/components/ui/PageHeader';
import { listFeesGroups } from '@/lib/api/fees-group';
import { fetchClasses } from '@/lib/api/academics/classes';
import { fetchSections } from '@/lib/api/academics/sections';
import { searchDueFees } from '@/lib/api/search-fees-payment';
import { FaSearch } from 'react-icons/fa';
import { useRouter } from "next/navigation";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { useCurrencyStore } from "@/lib/store/currencyStore";
import ExportMenu from "@/components/ui/ExportMenu";
import { getCurrentTenantId } from "@/lib/utils";

// Utility to extract decimal value from Tryton decimal object
function getDecimal(val: any) {
  if (val && typeof val === 'object' && val.__class__ === 'Decimal') return val.decimal;
  return val ?? '';
}
// Utility to format Tryton date object
function formatTrytonDate(val: any) {
  if (val && typeof val === 'object' && val.__class__ === 'date') {
    const y = val.year, m = String(val.month).padStart(2, '0'), d = String(val.day).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return val ?? '';
}

// Interface for criteria state
interface Criteria {
  fees_group: number[];
  class: string;
  section: string;
}

const SearchDueFeesPage = () => {
  const { t, i18n } = useTranslation();
  const [criteria, setCriteria] = useState<Criteria>({ fees_group: [], class: '', section: '' });
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feesGroupOptions, setFeesGroupOptions] = useState<any[]>([]);
  const [classOptions, setClassOptions] = useState<any[]>([]);
  const [sectionOptions, setSectionOptions] = useState<any[]>([]);
  const [searchAttempted, setSearchAttempted] = useState(false);
  const [formError, setFormError] = useState('');
  const [isFeesGroupOpen, setIsFeesGroupOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const tableRef = useRef<HTMLDivElement>(null);
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  useEffect(() => {
    listFeesGroups().then((res) => setFeesGroupOptions(Array.isArray(res) ? res : res?.result || []));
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
      // Sorting alphabetically by section name
      const sortedSections = sectionsData
        .slice() 
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

      //  Store sorted result
      setSectionOptions(sortedSections);
    });

    // Close dropdown when clicking outside
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsFeesGroupOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const buildExportFilters = (): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;

    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)]);
    }
    if (criteria.fees_group) filters.push(["fees_groups", "in", criteria.fees_group.map(Number)]);
  if (criteria.class) filters.push(["student.class_", "=", Number(criteria.class)]);
  if (criteria.section) filters.push(["student.section", "=", Number(criteria.section)]);

    return filters;
  };

  const handleFeesGroupChange = (id: number) => {
    setCriteria((prev) => {
      const newFeesGroup = prev.fees_group.includes(id)
        ? prev.fees_group.filter((fg) => fg !== id)
        : [...prev.fees_group, id];
      return { ...prev, fees_group: newFeesGroup };
    });
    setFormError('');
  };

  const handleCriteriaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'class') {
      setCriteria((prev) => ({ ...prev, class: value, section: '' }));
      if (value) {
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
        const sortedSections = sectionsData
        .slice() 
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

      // ✅ Store sorted result
      setSectionOptions(sortedSections);
      // setSectionOptions(sectionsData);
        });
      } else {
        setSectionOptions([]);
      }
    } else {
      setCriteria((prev) => ({ ...prev, [name]: value }));
    }
    setFormError('');
  };

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSearchAttempted(true);
    setFormError('');
    if (criteria.fees_group.length === 0) {
      setFormError(t('searchDueFees.criteria.requiredFeesGroup'));
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const fees_group = criteria.fees_group.map(Number);
      const classId = criteria.class ? Number(criteria.class) : undefined;
      const sectionId = criteria.section ? Number(criteria.section) : undefined;
      const result = await searchDueFees({ fees_group: fees_group[0], classId, sectionId });
      const arr = Array.isArray(result) ? result : result?.result || [];
      setData(arr.map((row: any) => ({
        studentName: row["student."]?.first_name || '',
        admissionNo: row["student."]?.admission_no || '',
        dueDate: formatTrytonDate(row.due_date),
        status: row.status,
        amount: getDecimal(row.amount),
        paid: getDecimal(row.paid),
        discount: getDecimal(row.discount),
        fine: getDecimal(row.fine),
        balance: getDecimal(row.balance),
        payment: row.payment,
        paymentMode: row.payment_mode,
        paymentDate: formatTrytonDate(row.payment_date),
        feesType: row.fees_type,
        feesGroups: row.fees_groups,
        className: row["student."]?.class_ || '',
        sectionName: row["student."]?.section || '',
      })));
    } catch (err: any) {
      setError(err.message || 'Failed to fetch due fees');
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="12" fill="#2563eb" fillOpacity="0.15"/>
                <path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" fill="#4E99AD"/>
              </svg>
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t('searchDueFees.title')}</h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t('searchDueFees.subtitle')}
              </div>
            </div>
          </div>
        </Flex>
        <div className="p-4">
          <div className="bg-white rounded-lg shadow-none p-0 mb-6 w-full">
            <div className="text-lg font-semibold mb-2">{t('searchDueFees.criteria.title')}</div>
            <form onSubmit={handleSearch}>
              <div className="flex flex-wrap gap-6 items-end">
                <div className="flex-1 min-w-[220px]" ref={dropdownRef}>
                  <label className="block font-medium mb-1">{t('searchDueFees.criteria.feesGroup')} <span className="text-red-600">*</span></label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setIsFeesGroupOpen(!isFeesGroupOpen)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white flex justify-between items-center"
                    >
                      {criteria.fees_group.length > 0
                        ? `${criteria.fees_group.length} selected`
                        : t('searchDueFees.criteria.feesGroupSelect')}
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </button>
                    {isFeesGroupOpen && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                        {feesGroupOptions.map((fg: any) => (
                          <div
                            key={fg.id}
                            className="flex items-center px-4 py-2 hover:bg-gray-100 cursor-pointer"
                            onClick={() => handleFeesGroupChange(fg.id)}
                          >
                            <input
                              type="checkbox"
                              checked={criteria.fees_group.includes(fg.id)}
                              onChange={() => handleFeesGroupChange(fg.id)}
                              className="mr-2"
                            />
                            {fg.name}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  {formError && <div className="text-red-600 text-sm mt-1">{formError}</div>}
                </div>
                <div className="flex-1 min-w-[180px]">
                  <label className="block font-medium mb-1">{t('searchDueFees.criteria.class')}</label>
                  <select
                    name="class"
                    value={criteria.class}
                    onChange={handleCriteriaChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                  >
                    <option value="">{t('searchDueFees.criteria.select')}</option>
                    {classOptions.map((cls: any) => (
                      <option key={cls.id} value={cls.id}>{cls.name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex-1 min-w-[180px]">
                  <label className="block font-medium mb-1">{t('searchDueFees.criteria.section')}</label>
                  <select
                    name="section"
                    value={criteria.section}
                    onChange={handleCriteriaChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                  >
                    <option value="">{t('searchDueFees.criteria.select')}</option>
                    {sectionOptions.map((sec: any) => (
                      <option key={sec.id} value={sec.id}>{sec.name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="bg-[#4E99AD] hover:bg-[#4E99AD] text-white px-6 py-2 rounded flex items-center gap-2"
                    disabled={loading}
                  >
                    <FaSearch /> {t('searchDueFees.criteria.search')}
                  </button>
                  <ExportMenu
                  model="school.student.fees"
                  userId={Number(localStorage.getItem("userId")) || 1}
                  fields={[
                    "payment_id",
                    "payment_date",
                    "student.admission_no",
                    "student.first_name",
                    "paid_amount",
                    "status",
                    "mode",
                    "class_.name"
                  ]}
                  fileName="student_fees"
                  options={["csv", "excel", "pdf", "print"]}
                  tableRef={tableRef}
                  filters={buildExportFilters()}
                  disabled={loading || data.length === 0}
                />
                </div>
              </div>
            </form>
          </div>
          {searchAttempted && !loading && data.length > 0 && (
            <div className="w-full overflow-x-auto">
              <div ref={tableRef} className="table-print-container">
              <table className="min-w-[900px] divide-y divide-gray-200 text-xs sm:text-sm">
                <thead>
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('searchDueFees.columns.admissionNo')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('searchDueFees.columns.studentName')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('searchDueFees.columns.dueDate')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('searchDueFees.columns.status')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('searchDueFees.columns.amount')} ({currencySymbol})</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('searchDueFees.columns.paid')} ({currencySymbol})</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('searchDueFees.columns.discount')} ({currencySymbol})</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('searchDueFees.columns.fine')} ({currencySymbol})</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('searchDueFees.columns.balance')} ({currencySymbol})</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {data.map((row: any, idx: number) => (
                    <tr key={idx}>
                      <td className="px-6 py-2 whitespace-normal break-words">{row.admissionNo}</td>
                      <td className="px-6 py-2 whitespace-normal break-words">{row.studentName}</td>
                      <td className="px-6 py-2 whitespace-normal break-words">{row.dueDate}</td>
                      <td className="px-6 py-2 whitespace-normal break-words">{row.status}</td>
                      <td className="px-6 py-2 whitespace-normal break-words">{row.amount}</td>
                      <td className="px-6 py-2 whitespace-normal break-words">{row.paid}</td>
                      <td className="px-6 py-2 whitespace-normal break-words">{row.discount}</td>
                      <td className="px-6 py-2 whitespace-normal break-words">{row.fine}</td>
                      <td className="px-6 py-2 whitespace-normal break-words">{row.balance}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          )}
          {searchAttempted && !loading && data.length === 0 && (
            <div className="text-center text-gray-500 py-8">{t('searchDueFees.states.empty')}</div>
          )}
          {loading && (
            <div className="text-center text-gray-500 py-8">{t('searchDueFees.states.loading')}</div>
          )}
          {error && (
            <div className="text-center text-red-500 py-8">{error}</div>
          )}
        </div>
      </section>
    </Stack>
  );
};

export default SearchDueFeesPage;