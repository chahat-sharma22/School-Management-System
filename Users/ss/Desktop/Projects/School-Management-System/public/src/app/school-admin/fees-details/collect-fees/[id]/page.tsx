"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams, useRouter } from "next/navigation";
import { readStudent } from '@/lib/api/student-info/student-details';
import { fetchClasses } from '@/lib/api/academics/classes';
import { fetchSections } from '@/lib/api/academics/sections';
import { fetchStudentFees } from '@/lib/api/student-info/student-details';
import PageHeader from '@/components/ui/PageHeader';
import Image from 'next/image';
import { Printer } from "lucide-react"
import { trytonApiCall, showSuccessToast } from "@/lib/utils";
import { useCurrencyStore } from "@/lib/store/currencyStore";

const fetchFeeTypes = async () => {
  return { 33: "Tuition Fee" };
};

export default function CollectFeesStudentPage() {
  const params = useParams();
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const studentId = params?.id ? Number(params.id) : null;
  const [student, setStudent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [classMap, setClassMap] = useState<Record<number, string>>({});
  const [sectionMap, setSectionMap] = useState<Record<number, string>>({});
  const [fees, setFees] = useState<any[]>([]);
  const [feesLoading, setFeesLoading] = useState(true);
  const [feesError, setFeesError] = useState<string | null>(null);
  const [feeTypeMap, setFeeTypeMap] = useState<Record<number, string>>({});
  const [selectedFees, setSelectedFees] = useState<number[]>([]);
  const [showCollectPopup, setShowCollectPopup] = useState(false);
  const [showSinglePopup, setShowSinglePopup] = useState(false);
  const [paymentData, setPaymentData] = useState({
    payment_date: new Date().toISOString().split('T')[0], // Default to today: 2025-08-03
    paid_amount: 0,
    discount: 0,
    fine: 0,
    mode: 'cash',
    note: '',
  });
  const currencyCode = useCurrencyStore((s) => s.currencyCode) || "USD";
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  useEffect(() => {
    Promise.all([
      fetchClasses().then((res) => {
        const arr = Array.isArray(res) ? res : res?.result || [];
        const map: Record<number, string> = {};
        arr.forEach((c: any) => { map[c.id] = c.name; });
        setClassMap(map);
      }),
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
        const map: Record<number, string> = {};
        sectionsData.forEach((s: any) => { map[s.id] = s.name; });
        setSectionMap(map);
      }),
      fetchFeeTypes().then((res) => {
        setFeeTypeMap(res);
      }),
    ]).catch(() => {
      setError(t('feesDetails.collectStudent.status.mappingError'));
    });
  }, []);

  useEffect(() => {
    if (!studentId) return;
    setLoading(true);
    readStudent(studentId)
      .then((res) => {
        setStudent(Array.isArray(res) ? res[0] : res?.result?.[0] || res?.result || null);
        setError(null);
      })
      .catch((err) => {
        setError(err.message || t('feesDetails.collectStudent.status.loadStudentError'));
        setStudent(null);
      })
      .finally(() => setLoading(false));
  }, [studentId]);

  useEffect(() => {
    if (!studentId) return;
    setFeesLoading(true);
    fetchStudentFees(studentId)
      .then((res) => {
        const arr = Array.isArray(res) ? res : res?.result || [];
        setFees(arr);
        setFeesError(null);
      })
      .catch((err) => {
        setFeesError(err.message || t('feesDetails.collectStudent.status.loadFeesError'));
        setFees([]);
      })
      .finally(() => setFeesLoading(false));
  }, [studentId]);

  function getClassSection(student: any) {
    const className = classMap[student.class_] || student.class_ || '-';
    const sectionName = sectionMap[student.section] || student.section || '-';
    return className && sectionName ? `${className} (${sectionName})` : className || '-';
  }

  function formatDate(dateObj: any) {
    if (!dateObj || typeof dateObj !== 'object' || !dateObj.year || !dateObj.month || !dateObj.day) return '-';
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

  function formatAmount(val: any) {
    if (val == null) return '0.00';
    const num = typeof val === 'object' && val.decimal ? Number(val.decimal) : Number(val);
    const locale = i18n?.language || (typeof navigator !== 'undefined' ? navigator.language : 'en-US');
    try {
      return new Intl.NumberFormat(locale, { style: 'currency', currency: currencyCode, minimumFractionDigits: 2 }).format(num);
    } catch {
      return num.toFixed(2);
    }
  }

  function getFeeType(feeTypeId: number) {
    return feeTypeMap[feeTypeId] || `${feeTypeId}`;
  }

  function getCanonicalStatus(status: string) {
    const s = (status || '').toLowerCase();
    if (s === 'paid') return 'paid';
    if (s === 'partial') return 'partial';
    return 'unpaid';
  }

  function getStatusLabel(status: string) {
    const s = getCanonicalStatus(status);
    if (s === 'paid') return t('feesDetails.collectStudent.status.paid');
    if (s === 'partial') return t('feesDetails.collectStudent.status.partial') || 'Partial';
    return t('feesDetails.collectStudent.status.unpaid');
  }

  const handleCollectSelected = () => {
    if (selectedFees.length === 0) return;
    setShowCollectPopup(true);
    const totalAmount = selectedFees.reduce((sum, feeId) => {
      const fee = fees.find(f => f.id === feeId);
      const balance = Number(fee?.balance?.decimal) || 0;
      return sum + balance;
    }, 0);
    setPaymentData(prev => ({ ...prev, paid_amount: totalAmount, discount: 0, fine: 0 }));
  };

  const handlePay = async () => {
    const payload = {
      jsonrpc: "2.0",
      method: "model.school.student.fees.payment.create",
      id: 3,
      params: [
        [{
          student: studentId,
          payment_date: paymentData.payment_date,
          mode: paymentData.mode,
          paid_amount: paymentData.paid_amount,
          discount: paymentData.discount,
          fine: paymentData.fine,
          comment: paymentData.note,
          fees: selectedFees.map(feeId => ["add", [feeId]])
        }],
        {},
      ],
    };

    try {
      const response = await trytonApiCall(payload);
      if (response) {
        showSuccessToast(
          t('feesDetails.collectStudent.status.successTitle'),
          t('feesDetails.collectStudent.status.successMessage')
        );
        setShowCollectPopup(false);
        setShowSinglePopup(false);

        setFees((prev) =>
          prev.map((fee) =>
            selectedFees.includes(fee.id)
              ? {
                ...fee,
                status: 'paid',
                paid: { decimal: (paymentData.paid_amount / selectedFees.length).toString() },
                payment_mode: paymentData.mode,
                discount: { decimal: (paymentData.discount / selectedFees.length).toString() },
                fine: { decimal: (paymentData.fine / selectedFees.length).toString() },
                payment_date: paymentData.payment_date,
              }
              : fee
          )
        );
        setSelectedFees([]);
      }
    } catch (err) {
      setError(t('feesDetails.collectStudent.status.collectError'));
    }
  };

  const handleSingleFee = (fee: any) => {
    setSelectedFees([fee.id]);
    setPaymentData({
      payment_date: new Date().toISOString().split('T')[0],
      paid_amount: Number(fee?.balance?.decimal) || 0,
      discount: Number(fee?.discount?.decimal) || 0,
      fine: Number(fee?.fine?.decimal) || 0,
      mode: 'cash',
      note: '',
    });
    setShowSinglePopup(true);
  };

  const getStudentPhotoSrc = () => {
    // Check if student_photo_url exists (new format from backend)
    if (student?.student_photo_url) {
      return student.student_photo_url;
    }

    // Check if student_photo.base64 exists (old format)
    if (student?.student_photo?.base64) {
      return `data:image/jpeg;base64,${student.student_photo.base64.replace(/\n$/, '')}`;
    }

    // Return default avatar if no photo available
    return "/default-avatar.svg";
  };

  const handlePrintReceipt = async (feeId: number) => {
    const fee = fees.find(f => f.id === feeId);
    if (!fee) {
      console.error('Fee not found');
      return;
    }

    try {
      const payload = {
        jsonrpc: "2.0",
        method: "model.school.student.fees.payment.generate_receipt_pdf",
        id: 3,
        params: [feeId, {}],
      };

      const response = await trytonApiCall(payload);

      if (!response.success) {
        throw new Error('Failed to fetch invoice');
      }

      // Handle the new response format with pdf_base64
      let blob;
      let filename = 'receipt.pdf'; // Default filename

      if (response.pdf_base64) {
        // New response format with pdf_base64
        const base64Data = response.pdf_base64;
        const byteCharacters = atob(base64Data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        blob = new Blob([byteArray], { type: 'application/pdf' });

        // Use filename from response if available
        if (response.filename) {
          filename = response.filename;
        }
      } else if (response.result instanceof Blob) {
        blob = response.result;
      } else if (response.result && typeof response.result.blob === 'function') {
        blob = await response.result.blob();
      } else if (response.result && response.result.data) {
        // Legacy response format with result.data
        const base64Data = response.result.data;
        const byteCharacters = atob(base64Data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        blob = new Blob([byteArray], { type: 'application/pdf' });
      } else {
        throw new Error('Invalid response format');
      }

      // Create object URL
      const fileURL = window.URL.createObjectURL(blob);

      // Create iframe to load the PDF and trigger print dialog (like Cmd+P or Ctrl+P)
      const iframe = document.createElement('iframe');
      iframe.style.width = '100%';
      iframe.style.height = '600px';
      iframe.style.border = 'none';
      iframe.src = fileURL;

      document.body.appendChild(iframe);

      iframe.onload = () => {
        setTimeout(() => {
          if (iframe.contentWindow) {
            // Trigger print dialog in the current window (like Cmd+P or Ctrl+P)
            iframe.contentWindow.focus();
            iframe.contentWindow.print();
          }
        }, 500);
      };


      // Clean up only when the page is unloaded or user navigates away
      const cleanup = () => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
        window.URL.revokeObjectURL(fileURL);
      };

      // Listen for page unload to clean up
      window.addEventListener('beforeunload', cleanup);

      // Also clean up after a longer delay as fallback
      setTimeout(() => {
        cleanup();
        window.removeEventListener('beforeunload', cleanup);
      }, 30000); // 30 seconds fallback

    } catch (err) {
      console.error('Print receipt error:', err);
      setError('Failed to load invoice for printing');
    }
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <PageHeader title={t('feesDetails.collectStudent.title')} />
        <button
          className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded flex items-center"
          onClick={() => router.back()}
        >
          <span className="mr-2">&larr;</span> {t('feesDetails.collectStudent.back')}
        </button>
      </div>
      {loading ? (
        <div>{t('feesDetails.collectStudent.table.loading')}</div>
      ) : student ? (
        <div className="bg-white rounded-lg shadow p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-6 mb-4">
            <div className="w-32 h-32 rounded overflow-hidden bg-gray-100 flex items-center justify-center">
              <Image
                src={getStudentPhotoSrc()}
                alt={t('feesDetails.collectStudent.student.title')}
                width={128}
                height={128}
                className="object-cover w-full h-full"
                unoptimized={student?.student_photo_url ? true : false}
              />
            </div>
            <div className="flex-1 grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
              <div><b>{t('feesDetails.collectStudent.student.name')}</b><br />{student.first_name} {student.last_name}</div>
              <div><b>{t('feesDetails.collectStudent.student.classSection')}</b><br />{getClassSection(student)}</div>
              <div><b>{t('feesDetails.collectStudent.student.fatherName')}</b><br />{student.father_name || student.parents_name || '-'}</div>
              <div><b>{t('feesDetails.collectStudent.student.admissionNo')}</b><br />{student.admission_no || '-'}</div>
              <div><b>{t('feesDetails.collectStudent.student.mobileNumber')}</b><br />{student.mobile_number || '-'}</div>
              <div><b>{t('feesDetails.collectStudent.student.rollNumber')}</b><br />{student.roll_number || '-'}</div>
              <div><b>{t('feesDetails.collectStudent.student.category')}</b><br />{student.category || '-'}</div>
              <div><b>{t('feesDetails.collectStudent.student.rte')}</b><br /><span className={student.rte ? 'text-green-600' : 'text-red-600'}>{student.rte ? t('feesDetails.collectStudent.student.yes') : t('feesDetails.collectStudent.student.no')}</span></div>
            </div>
          </div>
          <div className="flex gap-2 mb-4">
            <button className="bg-gray-600 text-white px-4 py-2 rounded mr-2">{t('feesDetails.collectStudent.actions.printSelected')}</button>
            <button className="bg-[#4E99AD] text-white px-4 py-2 rounded cursor-pointer" onClick={handleCollectSelected}>{t('feesDetails.collectStudent.actions.collectSelected')}</button>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead>
                <tr>
                  <th className="px-2 py-2 text-left font-medium text-gray-500"><input type="checkbox" onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedFees(fees.filter(f => getCanonicalStatus(f.status) !== 'paid').map(f => f.id));
                    } else {
                      setSelectedFees([]);
                    }
                  }} /></th>
                  <th className="px-2 py-2 text-left font-medium text-gray-500">{t('feesDetails.collectStudent.table.fees')}</th>
                  <th className="px-2 py-2 text-left font-medium text-gray-500">{t('feesDetails.collectStudent.table.dueDate')}</th>
                  <th className="px-2 py-2 text-left font-medium text-gray-500">{t('feesDetails.collectStudent.table.status')}</th>
                  <th className="px-2 py-2 text-left font-medium text-gray-500">{t('feesDetails.collectStudent.table.amount')} ({currencySymbol})</th>
                  <th className="px-2 py-2 text-left font-medium text-gray-500">{t('feesDetails.collectStudent.table.paymentId')}</th>
                  <th className="px-2 py-2 text-left font-medium text-gray-500">{t('feesDetails.collectStudent.table.mode')}</th>
                  <th className="px-2 py-2 text-left font-medium text-gray-500">{t('feesDetails.collectStudent.table.date')}</th>
                  <th className="px-2 py-2 text-left font-medium text-gray-500">{t('feesDetails.collectStudent.table.discount')} ({currencySymbol})</th>
                  <th className="px-2 py-2 text-left font-medium text-gray-500">{t('feesDetails.collectStudent.table.fine')} ({currencySymbol})</th>
                  <th className="px-2 py-2 text-left font-medium text-gray-500">{t('feesDetails.collectStudent.table.paid')} ({currencySymbol})</th>
                  <th className="px-2 py-2 text-left font-medium text-gray-500">{t('feesDetails.collectStudent.table.balance')} ({currencySymbol})</th>
                  <th className="px-2 py-2 text-left font-medium text-gray-500">{t('feesDetails.collectStudent.table.action')}</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {feesLoading ? (
                  <tr><td colSpan={13} className="text-center py-8 text-gray-400">{t('feesDetails.collectStudent.table.loading')}</td></tr>
                ) : feesError ? (
                  <tr><td colSpan={13} className="text-center py-8 text-red-500">{feesError}</td></tr>
                ) : fees.length === 0 ? (
                  <tr><td colSpan={13} className="text-center py-8 text-gray-400">{t('feesDetails.collectStudent.table.empty')}</td></tr>
                ) : (
                  fees.map((fee, idx) => {
                    const canonical = getCanonicalStatus(fee.status);
                    return (
                      <tr key={fee.id || idx} className={canonical === 'unpaid' ? 'bg-red-50' : canonical === 'partial' ? 'bg-yellow-50' : ''}>
                        <td className="px-2 py-2"><input type="checkbox" disabled={canonical === 'paid'} checked={selectedFees.includes(fee.id)} onChange={(e) => setSelectedFees(e.target.checked ? [...selectedFees, fee.id] : selectedFees.filter(id => id !== fee.id))} /></td>
                        <td className="px-2 py-2">{fee["fees_type."].name || '-'}</td>
                        <td className="px-2 py-2">{formatDate(fee.due_date)}</td>
                        <td className="px-2 py-2">
                          {canonical === 'paid' && (
                            <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs">{getStatusLabel(fee.status)}</span>
                          )}
                          {canonical === 'partial' && (
                            <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded text-xs">{getStatusLabel(fee.status)}</span>
                          )}
                          {canonical === 'unpaid' && (
                            <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs">{getStatusLabel(fee.status)}</span>
                          )}
                        </td>
                        <td className="px-2 py-2">
                          {formatAmount(fee.amount)}
                        </td>
                        <td className="px-2 py-2">{fee.payment || '-'}</td>
                        <td className="px-2 py-2">{fee.payment_mode || '-'}</td>
                        <td className="px-2 py-2">{formatDate(fee.payment_date)}</td>
                        <td className="px-2 py-2 text-[#4E99AD]">{formatAmount(fee.discount)}</td>
                        <td className="px-2 py-2">{formatAmount(fee.fine)}</td>
                        <td className="px-2 py-2">{formatAmount(fee.paid)}</td>
                        <td className="px-2 py-2">{formatAmount(fee.balance)}</td>
                        <td className="px-2 py-2 flex items-center gap-2">
                          <button
                            className="text-green-600 hover:text-green-900 cursor-pointer"
                            onClick={() => handleSingleFee(fee)}
                          >
                            +
                          </button>
                          <button
                            className="text-black hover:text-black cursor-pointer"
                            onClick={() => handlePrintReceipt(fee.id)}
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div>{t('feesDetails.collectStudent.student.notFound')}</div>
      )}

      {showCollectPopup && (
        <div className="fixed inset-0 bg-black/40 bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto transform transition-all duration-300 hover:shadow-3xl">
            <div className="p-6 pb-4">
              <h2 className="text-xl font-semibold text-gray-800 mb-4 border-b-2 border-gray-300 pb-2">
                {t('feesDetails.collectStudent.actions.collect')}
              </h2>

              <div className="space-y-6">
                {/* Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('feesDetails.collectStudent.popups.date')}*</label>
                  <input
                    type="date"
                    value={paymentData.payment_date}
                    onChange={(e) => setPaymentData({ ...paymentData, payment_date: e.target.value })}
                    className="mt-1 block w-full border border-gray-300 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                  />
                </div>

                {/* Payment Mode */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('feesDetails.collectStudent.popups.paymentMode')}</label>
                  <div className="mt-2 flex flex-wrap gap-4">
                    {(t('feesDetails.collectStudent.modes', { returnObjects: true }) as string[]).map((m) => {
                      const mode = String(m);
                      const modeValue = mode.toLowerCase();
                      return (
                        <label key={mode} className="flex items-center cursor-pointer">
                          <input
                            type="radio"
                            name="paymentMode"
                            value={modeValue}
                            checked={paymentData.mode === modeValue}
                            onChange={(e) => setPaymentData({ ...paymentData, mode: e.target.value })}
                            className="mr-2 text-[#4E99AD] focus:ring-[#4E99AD]"
                          />
                          <span className="text-gray-800">{mode}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Note */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('feesDetails.collectStudent.popups.note')}</label>
                  <textarea
                    value={paymentData.note}
                    onChange={(e) => setPaymentData({ ...paymentData, note: e.target.value })}
                    className="mt-1 block w-full border border-gray-300 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-[#4E99AD] h-20 resize-none"
                  />
                </div>

                {/* Fee Items */}
                {selectedFees.map((feeId) => {
                  const fee = fees.find((f) => f.id === feeId);
                  return fee ? (
                    <div key={feeId}>
                      <label className="block text-sm font-medium text-[#4E99AD]">{fee["fees_type."].name}</label>
                      <input
                        type="text"
                        value={formatAmount(fee.amount)}
                        readOnly
                        className="mt-1 block w-full border border-gray-300 rounded-md p-2 bg-gray-100"
                      />
                    </div>
                  ) : null;
                })}

                {/* Total */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('feesDetails.collectStudent.popups.totalPay')}</label>
                  <input
                    type="text"
                    value={formatAmount(paymentData.paid_amount)}
                    readOnly
                    className="mt-1 block w-full border border-gray-300 rounded-md p-2 bg-gray-100 font-semibold"
                  />
                </div>

                {/* Buttons */}
                <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4">
                  <button
                    className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-5 py-2.5 rounded transition"
                    onClick={() => setShowCollectPopup(false)}
                  >
                    {t('feesDetails.collectStudent.actions.cancel')}
                  </button>
                  <button
                    className="bg-[#4E99AD] hover:bg-[#4E99AD] text-white px-5 py-2.5 rounded transition"
                    onClick={handlePay}
                  >
                    {t('feesDetails.collectStudent.actions.pay')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {showSinglePopup && selectedFees.length === 1 && (
        <div className="fixed inset-0 bg-black/40 bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto transform transition-all duration-300 hover:shadow-3xl">
            <div className="p-6 pb-4">
              <h2 className="text-xl font-semibold text-gray-800 mb-4 border-b-2 border-gray-300 pb-2">
                {getFeeType(fees.find((f) => f.id === selectedFees[0])?.fees_type)}: {getClassSection(student)}
              </h2>

              <div className="space-y-6">
                {/* Amount */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('feesDetails.collectStudent.table.amount')} ({currencySymbol})</label>
                  <input
                    type="text"
                    value={formatAmount(fees.find((f) => f.id === selectedFees[0])?.amount)}
                    readOnly
                    className="mt-1 block w-full border border-gray-300 rounded-md p-2 bg-gray-100"
                  />
                </div>

                {/* Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('feesDetails.collectStudent.popups.date')}*</label>
                  <input
                    type="date"
                    value={paymentData.payment_date}
                    onChange={(e) => setPaymentData({ ...paymentData, payment_date: e.target.value })}
                    className="mt-1 block w-full border border-gray-300 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>

                {/* Amount to Pay */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">Amount to Pay ({currencySymbol})*</label>
                  <input
                    type="number"
                    value={paymentData.paid_amount}
                    onChange={(e) => setPaymentData({ ...paymentData, paid_amount: Number(e.target.value) })}
                    className="mt-1 block w-full border border-gray-300 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>

                {/* Discount & Fine */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">{t('feesDetails.collectStudent.table.discount')} ({currencySymbol})</label>
                    <input
                      type="number"
                      value={paymentData.discount}
                      onChange={(e) => setPaymentData({ ...paymentData, discount: Number(e.target.value) })}
                      className="mt-1 block w-full border border-gray-300 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                    {paymentData.discount === 0 && <p className="text-red-600 text-xs mt-1">{t('feesDetails.collectStudent.popups.noDiscount')}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">{t('feesDetails.collectStudent.table.fine')} ({currencySymbol})</label>
                    <input
                      type="number"
                      value={paymentData.fine}
                      onChange={(e) => setPaymentData({ ...paymentData, fine: Number(e.target.value) })}
                      className="mt-1 block w-full border border-gray-300 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                </div>

                {/* Payment Mode */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('feesDetails.collectStudent.popups.paymentMode')}</label>
                  <div className="mt-2 flex flex-wrap gap-4">
                    {['Cash', 'Cheque', 'DD', 'Bank Transfer', 'UPI', 'Card'].map((mode) => (
                      <label key={mode} className="flex items-center cursor-pointer">
                        <input
                          type="radio"
                          name="paymentModeSingle"
                          value={mode.toLowerCase()}
                          checked={paymentData.mode === mode.toLowerCase()}
                          onChange={(e) => setPaymentData({ ...paymentData, mode: e.target.value })}
                          className="mr-2 text-green-600 focus:ring-green-500"
                        />
                        <span className="text-gray-800">{mode}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Note */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('feesDetails.collectStudent.popups.note')}</label>
                  <textarea
                    value={paymentData.note}
                    onChange={(e) => setPaymentData({ ...paymentData, note: e.target.value })}
                    className="mt-1 block w-full border border-gray-300 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-green-500 h-20 resize-none"
                  />
                </div>

                {/* Buttons */}
                <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4">
                  <button
                    className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-5 py-2.5 rounded transition"
                    onClick={() => setShowSinglePopup(false)}
                  >
                    {t('feesDetails.collectStudent.actions.cancel')}
                  </button>
                  <button
                    className="bg-[#4E99AD] hover:bg-[#4E99AD] text-white px-5 py-2.5 rounded transition"
                    onClick={handlePay}
                  >
                    {t('feesDetails.collectStudent.actions.collect')}
                  </button>
                  <button
                    className="bg-green-700 hover:bg-green-800 text-white px-5 py-2.5 rounded transition"
                    onClick={() => {
                      handlePay().then(() => {
                        const feeId = selectedFees[0];
                        handlePrintReceipt(feeId);
                      });
                    }}
                  >
                    {t('feesDetails.collectStudent.actions.collectAndPrint')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}