"use client";

import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { listQuickFeeMasters } from '@/lib/api/quick-fee-master';
import { fetchClasses } from '@/lib/api/academics/classes';
import { fetchSections } from '@/lib/api/academics/sections';
import { fetchStudentsByClassAndSection } from '@/lib/api/student-info/student-details';
import { createQuickFeeMaster, searchQuickFeeMasterByCriteria, deleteQuickFeeMaster } from '@/lib/api/quick-fee-master';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import Toast from "@/components/ui/Toast";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { useCurrencyStore } from "@/lib/store/currencyStore";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

const QuickFeesPage = () => {
  const { t, i18n } = useTranslation();
  const [criteria, setCriteria] = useState({ class: '', section: '', student: '' });
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [alreadyAssigned, setAlreadyAssigned] = useState(false);
  const [searchAttempted, setSearchAttempted] = useState(false);
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  const currencyCode = useCurrencyStore((s) => s.currencyCode) || "USD";
  // Dropdown state
  const [classOptions, setClassOptions] = useState<any[]>([]);
  const [sectionOptions, setSectionOptions] = useState<any[]>([]);
  const [studentOptions, setStudentOptions] = useState<any[]>([]);
  const [dropdownLoading, setDropdownLoading] = useState({ class: false, section: false, student: false });
  const actions = getModuleActions("Fees Collection", "Quick Fees")
  // Form state
  const [form, setForm] = useState({
    total_fees: '',
    first_installment: '',
    balance_fees: '',
    no_of_installment: '',
    monthly_due_day: '',
    fine_type: 'none',
    fine_type_value: '',
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fineTypes = [
    { value: '', label: 'None' },
    { value: 'fixed', label: 'Fixed' },
    { value: 'percentage', label: 'Percentage' },
  ];

  // Unassign state
  const [unassignLoading, setUnassignLoading] = useState(false);
  const [unassignError, setUnassignError] = useState<string | null>(null);

  // Add state to control showing the installment list
  const [showInstallments, setShowInstallments] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);

  // Update balance fees automatically
  React.useEffect(() => {
    const total = Number(form.total_fees) || 0;
    const first = Number(form.first_installment) || 0;
    const balance = total - first;
    setForm((prev) => ({ ...prev, balance_fees: balance >= 0 ? String(balance) : '0' }));
  }, [form.total_fees, form.first_installment]);

  // Handle View Installment button
  const handleViewInstallment = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Validate form inputs
    const totalFees = Number(form.total_fees);
    const firstInstallment = Number(form.first_installment);
    const noOfInstallments = Number(form.no_of_installment);
    const monthlyDueDay = Number(form.monthly_due_day);
    const fineTypeValue = Number(form.fine_type_value);

    if (totalFees <= 0) {
      setFormError(t('quickFees.form.errors.totalFees'));
      return;
    }
    if (firstInstallment < 0 || firstInstallment > totalFees) {
      setFormError(t('quickFees.form.errors.firstInstallment'));
      return;
    }
    if (noOfInstallments < 1) {
      setFormError(t('quickFees.form.errors.numInstallments'));
      return;
    }
    if (monthlyDueDay < 1 || monthlyDueDay > 31) {
      setFormError(t('quickFees.form.errors.monthlyDueDay'));
      return;
    }
    if ((form.fine_type === 'fixed' || form.fine_type === 'percentage') && fineTypeValue < 0) {
      setFormError(t('quickFees.form.errors.fineTypeValue'));
      return;
    }

    setData([
      {
        ...form,
        class_: criteria.class,
        section: criteria.section,
        student: criteria.student,
      },
    ]);
    setShowInstallments(true);
  };

  // Save after viewing installment
  const handleSaveInstallment = async () => {
    setSaveLoading(true);
    try {
      const payload = {
        class_: Number(criteria.class),
        section: Number(criteria.section),
        student: Number(criteria.student),
        total_fees: Number(form.total_fees),
        first_installment: Number(form.first_installment),
        balance_fees: Number(form.balance_fees),
        no_of_installment: Number(form.no_of_installment),
        monthly_due_day: Number(form.monthly_due_day),
        fine_type: form.fine_type,
        fine_type_value: Number(form.fine_type_value),
      };
      await createQuickFeeMaster(payload);
      toast.success(t('quickFees.toast.saved'));
      // Fetch updated data without refreshing the page
      await handleSearch(); // Re-run search to display new data
      setAlreadyAssigned(true); // Set to show unassign button
      setShowInstallments(false); // Hide installment preview after save
    } catch (err: any) {
      toast.error(err.message || t('quickFees.toast.saveError'));
    } finally {
      setSaveLoading(false);
    }
  };

  // Handle Save button
  const handleSave = async () => {
    const payload = {
      class_: Number(criteria.class),
      section: Number(criteria.section),
      student: Number(criteria.student),
      total_fees: Number(form.total_fees),
      first_installment: Number(form.first_installment),
      balance_fees: Number(form.balance_fees),
      no_of_installment: Number(form.no_of_installment),
      monthly_due_day: Number(form.monthly_due_day),
      fine_type: form.fine_type,
      fine_type_value: Number(form.fine_type_value),
    };
    await createQuickFeeMaster(payload);
    toast.success(t('quickFees.toast.saved'));
  };

  // Fetch classes and sections on mount
  React.useEffect(() => {
    setDropdownLoading((prev) => ({ ...prev, class: true, section: true }));
    fetchClasses()
      .then((res) => setClassOptions(Array.isArray(res) ? res : res?.result || []))
      .catch(() => setClassOptions([]))
      .finally(() => setDropdownLoading((prev) => ({ ...prev, class: false })));
    fetchSections()
      .then((res) => {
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
      // setSectionOptions(sectionsData);
      })
      .catch(() => setSectionOptions([]))
      .finally(() => setDropdownLoading((prev) => ({ ...prev, section: false })));
  }, []);

  // Fetch students when class or section changes
  React.useEffect(() => {
    if (criteria.class && criteria.section) {
      setDropdownLoading((prev) => ({ ...prev, student: true }));
      fetchStudentsByClassAndSection(Number(criteria.class), Number(criteria.section))
        .then((res) => setStudentOptions(Array.isArray(res) ? res : res?.result || []))
        .catch(() => setStudentOptions([]))
        .finally(() => setDropdownLoading((prev) => ({ ...prev, student: false })));
    } else {
      setStudentOptions([]);
    }
    setCriteria((prev) => ({ ...prev, student: '' }));
  }, [criteria.class, criteria.section]);

  const handleCriteriaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setCriteria({ ...criteria, [e.target.name]: e.target.value });
  };

  const handleSearch = async () => {
    // Check if all three selections are made
  if (!criteria.class || !criteria.section || !criteria.student) {
    toast.custom((ti) => (<Toast type="error" message={t('quickFees.toast.selectError')} onClose={()=>toast.dismiss(ti.id)}></Toast>))
    return;
  }

    setLoading(true);
    setError(null);
    setData([]);
    setSearchAttempted(true);
    try {
      const result = await searchQuickFeeMasterByCriteria(
        Number(criteria.class),
        Number(criteria.section),
        Number(criteria.student)
      );
      setData(Array.isArray(result) ? result : result?.result || []);
      setAlreadyAssigned((Array.isArray(result) && result.length > 0) || (Array.isArray(result?.result) && result.result.length > 0));
    } catch (err: any) {
      setError(err.message || 'Failed to fetch quick fees data');
      setData([]);
      setAlreadyAssigned(false);
    } finally {
      setLoading(false);
    }
  };

  const handleUnassign = async () => {
    if (!data.length) return;
    setUnassignLoading(true);
    setUnassignError(null);
    try {
      const id = data[0].id;
      await deleteQuickFeeMaster([id]);
      await handleSearch();
    } catch (err: any) {
      setUnassignError(err.message || t('quickFees.toast.unassignError'));
    } finally {
      setUnassignLoading(false);
    }
  };

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    // Clear error when user makes changes
    if (formError) {
      setFormError(null);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    setFormError(null);

    // Validate form inputs
    const totalFees = Number(form.total_fees);
    const firstInstallment = Number(form.first_installment);
    const noOfInstallments = Number(form.no_of_installment);
    const monthlyDueDay = Number(form.monthly_due_day);
    const fineTypeValue = Number(form.fine_type_value);

    if (totalFees <= 0) {
      setFormError('Total fees must be greater than zero.');
      setFormLoading(false);
      return;
    }
    if (firstInstallment < 0 || firstInstallment > totalFees) {
      setFormError('First installment must be between 0 and total fees.');
      setFormLoading(false);
      return;
    }
    if (noOfInstallments < 1) {
      setFormError('Number of installments must be at least 1.');
      setFormLoading(false);
      return;
    }
    if (monthlyDueDay < 1 || monthlyDueDay > 31) {
      setFormError('Monthly due day must be between 1 and 31.');
      setFormLoading(false);
      return;
    }
    if ((form.fine_type === 'fixed' || form.fine_type === 'percentage') && fineTypeValue < 0) {
      setFormError('Fine type value must be non-negative.');
      setFormLoading(false);
      return;
    }

    try {
      const payload = {
        class_: Number(criteria.class),
        section: Number(criteria.section),
        student: Number(criteria.student),
        total_fees: totalFees,
        first_installment: firstInstallment,
        balance_fees: totalFees - firstInstallment,
        no_of_installment: noOfInstallments,
        monthly_due_day: monthlyDueDay,
        fine_type: form.fine_type,
        fine_type_value: fineTypeValue,
      };
      await createQuickFeeMaster(payload);
      setForm({
        total_fees: '',
        first_installment: '',
        balance_fees: '',
        no_of_installment: '',
        monthly_due_day: '',
        fine_type: '',
        fine_type_value: '',
      });
      toast.success('Saved successfully!');
      await handleSearch();
    } catch (err: any) {
      setFormError(err.message || 'Failed to create quick fee record');
    } finally {
      setFormLoading(false);
    }
  };

  function getStudentDisplayById(studentId: number | string) {
    const stu = studentOptions.find((s) => String(s.id) === String(studentId));
    if (!stu) return studentId;
    return stu.admission_no ? `${stu.first_name} (${stu.admission_no})` : stu.first_name;
  }

  function generateInstallments(row: any) {
    const totalFees = Math.max(0, Number(row.total_fees) || 0); // Prevent negative total fees
    const firstInstallment = Math.max(0, Math.min(Number(row.first_installment) || 0, totalFees)); // Cap first installment at total fees
    const noOfRemainingInstallments = Math.max(1, Math.floor(Number(row.no_of_installment) || 1)); // Number of remaining installments
    const totalInstallments = 1 + noOfRemainingInstallments; // Total installments including first
    const fineAmount = Math.max(0, Number(row.fine_type_value) || 0); // Prevent negative fine
    const balanceFees = totalFees - firstInstallment; // Calculate balance
    const monthlyDueDay = Math.max(1, Math.min(31, Math.floor(Number(row.monthly_due_day) || 1))); // Ensure valid due day
    const fineType = row.fine_type || '';
    const studentDisplay = getStudentDisplayById(row.student);
    const feesGroup = `${studentDisplay}`;
    const baseDate = row.start_date ? new Date(row.start_date) : new Date('2025-10-04');

    // Calculate installment amounts
    let amounts: number[] = [firstInstallment]; // First installment
    const remainingAmount = balanceFees;
    const perInstallment = remainingAmount > 0 && noOfRemainingInstallments > 0 ? remainingAmount / noOfRemainingInstallments : 0;

    for (let i = 1; i < totalInstallments; i++) {
      // Adjust last installment to match total due to rounding
      const amount = i === totalInstallments - 1 ? remainingAmount - perInstallment * (noOfRemainingInstallments - 1) : perInstallment;
      amounts.push(Number(amount.toFixed(2)));
    }

    // Ensure total matches totalFees to avoid rounding errors
    const totalCalculated = amounts.reduce((sum, amt) => sum + amt, 0);
    if (totalCalculated !== totalFees && totalInstallments > 1) {
      amounts[totalInstallments - 1] += Number((totalFees - totalCalculated).toFixed(2));
    }

    // Generate due dates
    const dueDates: string[] = [];
    for (let i = 0; i < totalInstallments; i++) {
      const due = new Date(baseDate);
      due.setMonth(due.getMonth() + i);
      due.setDate(monthlyDueDay);
      try {
        const locale = i18n?.language || (typeof navigator !== 'undefined' ? navigator.language : 'en-US');
        dueDates.push(new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(due));
      } catch {
        dueDates.push(format(due, 'dd/MM/yyyy'));
      }
    }

    return amounts.map((amount, i) => ({
      fees_group: feesGroup,
      fees_type: `${studentDisplay} (Installment-${i + 1}`,
      fees_code: `${studentDisplay} (Installment-${i + 1}`,
      due_date: dueDates[i],
      fine_amount: fineAmount.toLocaleString(undefined, { minimumFractionDigits: 2 }),
      amount: amount.toLocaleString(undefined, { minimumFractionDigits: 2 }),
    }));
  }

 return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-xl w-full">
        {/* Header */}
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-2 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="12" fill="#4E99AD" fillOpacity="0.15"/>
                <path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" fill="#4E99AD"/>
              </svg>
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t('quickFees.title')}</h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t('quickFees.subtitle')}
              </div>
            </div>
          </div>
        </Flex>
        {/* Criteria card */}
        <div className="p-4">
          <div className="bg-white rounded-lg shadow-none p-0 mb-6 w-full">
            <div className="text-lg font-semibold mb-2">{t('quickFees.criteria.title')}</div>
            <div className="flex flex-wrap gap-4 items-end">
              <div className="flex-1 min-w-[180px]">
                <label className="block font-medium mb-1">{t('quickFees.criteria.class')} <span className="text-red-600">*</span></label>
                <select
                  name="class"
                  value={criteria.class}
                  onChange={handleCriteriaChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                >
                  <option value="">{t('quickFees.criteria.select')}</option>
                  {classOptions.map((cls) => (
                    <option key={cls.id} value={cls.id}>{cls.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex-1 min-w-[180px]">
                <label className="block font-medium mb-1">{t('quickFees.criteria.section')} <span className="text-red-600">*</span></label>
                <select
                  name="section"
                  value={criteria.section}
                  onChange={handleCriteriaChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                >
                  <option value="">{t('quickFees.criteria.select')}</option>
                  {sectionOptions.map((sec) => (
                    <option key={sec.id} value={sec.id}>{sec.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex-1 min-w-[180px]">
                <label className="block font-medium mb-1">{t('quickFees.criteria.student')} <span className="text-red-600">*</span></label>
                <select
                  name="student"
                  value={criteria.student}
                  onChange={handleCriteriaChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                  disabled={!criteria.class || !criteria.section}
                >
                  <option value="">{t('quickFees.criteria.select')}</option>
                  {studentOptions.map((stu) => (
                    <option key={stu.id} value={stu.id}>{stu.first_name}</option>
                  ))}
                </select>
              </div>
              <button
                className="bg-[#4E99AD] hover:bg-[#4E99AD] text-white px-4 py-2 rounded flex items-center gap-2"
                onClick={handleSearch}
                disabled={loading}
              >
                {loading ? t('quickFees.criteria.searching') : t('quickFees.criteria.search')}
              </button>
            </div>
          </div>
          {alreadyAssigned && (
            <div className="bg-blue-100 border border-blue-300 text-[#4E99AD] px-4 py-3 rounded mb-4">
              <b>{t('common.note', { defaultValue: 'Note:' })}</b> {t('quickFees.criteria.noteAssigned')}
            </div>
          )}
          {/* Form and Table */}
          <div className="bg-white rounded-lg shadow-none p-0 w-full">
            {error && (
              <div className="text-red-600 mb-2">{error}</div>
            )}
            {unassignError && (
              <div className="text-red-600 mb-2">{unassignError}</div>
            )}
            {/* Show entry form only when no data or not already assigned */}
            {searchAttempted && !loading && (!data.length || !alreadyAssigned) && (
              <div className="mb-6">
                <div className="text-lg font-semibold mb-2">{t('quickFees.form.enterDetails')}</div>
                <form onSubmit={handleViewInstallment} className="space-y-4">
                  <div className="flex flex-wrap gap-4">
                    <div className="flex-1 min-w-[180px]">
                      <label className="block font-medium mb-1">{t('quickFees.form.totalFees')} <span className="text-red-600">*</span></label>
                      <input
                        name="total_fees"
                        value={form.total_fees}
                        onChange={handleFormChange}
                        type="number"
                        min="0"
                        step="0.01"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                        required
                      />
                    </div>
                    <div className="flex-1 min-w-[180px]">
                      <label className="block font-medium mb-1">{t('quickFees.form.firstInstallment')}</label>
                      <input
                        name="first_installment"
                        value={form.first_installment}
                        onChange={handleFormChange}
                        type="number"
                        min="0"
                        step="0.01"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                      />
                    </div>
                    <div className="flex-1 min-w-[180px]">
                      <label className="block font-medium mb-1">{t('quickFees.form.balanceFees')} <span className="text-red-600">*</span></label>
                      <input
                        name="balance_fees"
                        value={form.balance_fees}
                        readOnly
                        type="number"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-100"
                        required
                      />
                    </div>
                    <div className="flex-1 min-w-[180px]">
                      <label className="block font-medium mb-1">{t('quickFees.form.numInstallments')} <span className="text-red-600">*</span></label>
                      <input
                        name="no_of_installment"
                        value={form.no_of_installment}
                        onChange={handleFormChange}
                        type="number"
                        min="1"
                        step="1"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                        required
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-4">
                    <div className="flex-1 min-w-[180px]">
                      <label className="block font-medium mb-1">{t('quickFees.form.monthlyDueDay')}</label>
                      <select
                        name="monthly_due_day"
                        value={form.monthly_due_day}
                        onChange={handleFormChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                      >
                        <option value="">{t('quickFees.form.none')}</option>
                        {Array.from({ length: 31 }, (_, i) => (
                          <option key={i + 1} value={i + 1}>{i + 1}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex-1 min-w-[180px]">
                      <label className="block font-medium mb-1">{t('quickFees.form.fineType')}</label>
                      <select
                        name="fine_type"
                        value={form.fine_type}
                        onChange={handleFormChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                      >
                        <option value="">{t('quickFees.form.none')}</option>
                        <option value="fixed">{t('quickFees.form.fineTypeFixed')}</option>
                        <option value="percentage">{t('quickFees.form.fineTypePercentage')}</option>
                      </select>
                    </div>
                    {form.fine_type === 'fixed' || form.fine_type === 'percentage' ? (
                      <div className="flex-1 min-w-[180px]">
                        <label className="block font-medium mb-1">{t('quickFees.form.fineTypeValue')}</label>
                        <input
                          name="fine_type_value"
                          value={form.fine_type_value}
                          onChange={handleFormChange}
                          type="number"
                          min="0"
                          step="0.01"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                        />
                      </div>
                    ) : null}
                  <div className="flex-1 min-w-[180px] flex items-end">
                    <button
                      type="submit"
                      className="bg-[#4E99AD] hover:bg-[#4E99AD] text-white px-4 py-2.5 rounded flex items-center justify-center"
                      disabled={formLoading || !!formError}
                    >
                      {formLoading ? t('quickFees.form.saving') : t('quickFees.form.viewInstallment')}
                    </button>
                  </div>

                  </div>
                  {formError && <div className="text-red-600 mt-2">{formError}</div>}
                </form>
              </div>
            )}
            {/* Results table */}
            {data && data.length > 0 && showInstallments && !alreadyAssigned && (
              <div className="w-full overflow-x-auto mt-6 border border-md border-gray-200 p-3 rounded-lg">
                <table className="w-full divide-y divide-gray-200 text-xs sm:text-sm">
                  <thead>
                    <tr>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">{t('quickFees.table.feesGroup')}</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">{t('quickFees.table.feesType')}</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">{t('quickFees.table.feesCode')}</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">{t('quickFees.table.dueDate')}</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">{t('quickFees.table.fine')} ({currencySymbol})</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">{t('quickFees.table.amount')} ({currencySymbol})</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {data.flatMap((row) => generateInstallments(row)).map((row, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2 whitespace-normal break-words">{row.fees_group}</td>
                        <td className="px-3 py-2 whitespace-normal break-words">{row.fees_type}</td>
                        <td className="px-3 py-2 whitespace-normal break-words">{row.fees_code}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{row.due_date}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{row.fine_amount}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{row.amount}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td className="px-3 py-2 font-semibold">{t('quickFees.table.total')}</td>
                      <td colSpan={4}></td>
                      <td className="px-3 py-2 font-semibold">
                        {data
                          .flatMap((row) => generateInstallments(row))
                          .reduce((sum, row) => sum + Number(row.amount.replace(/,/g, '')), 0)
                          .toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  </tfoot>
                </table>
                <div className="flex justify-end mt-4 gap-2">
                  <button
                    className="bg-[#4E99AD] hover:bg-[#4E99AD] text-white px-4 py-2 rounded font-semibold"
                    onClick={handleSaveInstallment}
                    disabled={saveLoading}
                    type="button"
                  >
                    {actions?.includes("ADD") && (saveLoading ? t('quickFees.buttons.saving') : t('quickFees.buttons.save'))}
                  </button>
                </div>
              </div>
            )}
            {data && data.length > 0 && alreadyAssigned && (
              <div className="w-full overflow-x-auto mt-6">
                <table className="w-full divide-y divide-gray-200 text-xs sm:text-sm">
                  <thead>
                    <tr>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">{t('quickFees.table.feesGroup')}</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">{t('quickFees.table.feesType')}</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">{t('quickFees.table.feesCode')}</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">{t('quickFees.table.dueDate')}</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">{t('quickFees.table.fine')} ({currencySymbol})</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">{t('quickFees.table.amount')} ({currencySymbol})</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {data.flatMap((row) => generateInstallments(row)).map((row, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2 whitespace-normal break-words">{row.fees_group}</td>
                        <td className="px-3 py-2 whitespace-normal break-words">{row.fees_type}</td>
                        <td className="px-3 py-2 whitespace-normal break-words">{row.fees_code}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{row.due_date}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{row.fine_amount}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{row.amount}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td className="px-3 py-2 font-semibold">Total</td>
                      <td colSpan={4}></td>
                      <td className="px-3 py-2 font-semibold">
                        {data
                          .flatMap((row) => generateInstallments(row))
                          .reduce((sum, row) => sum + Number(row.amount.replace(/,/g, '')), 0)
                          .toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  </tfoot>
                </table>
                <div className="flex justify-end mt-4 gap-2">
                  <button
                    className="bg-gray-400 hover:bg-gray-500 text-white px-4 py-2 rounded font-semibold"
                    onClick={handleUnassign}
                    disabled={loading || unassignLoading}
                    type="button"
                  >
                    {unassignLoading ? t('quickFees.buttons.unassigning') : t('quickFees.buttons.unassign')}
                  </button>
                </div>
              </div>
            )}
            {loading && (
              <div className="text-center py-8 text-gray-400">Loading...</div>
            )}
            {searchAttempted && !loading && data.length === 0 && (
              <div className="text-center py-8 text-gray-400">
                {/* <div>No data available in table</div>
                <div className="mt-4">
                  <span className="text-green-700">&larr; Add new record or search with different criteria.</span>
                </div> */}
              </div>
            )}
          </div>
        </div>
      </section>
    </Stack>
  );
};

export default QuickFeesPage;