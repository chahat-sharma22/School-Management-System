'use client';

import React, { useState, useEffect } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useStudentFees, FeeEntry } from '@/shared/components/school-admin/profile/Services/feesAPI';
import { useCurrencyStore } from '@/lib/store/currencyStore';
import { useTranslation } from "react-i18next";

interface Payment {
  id: string;
  date: string;
  discount: number;
  fine: number;
  paid: number;
  mode: string;
}

interface FeeRow {
  fees: string;
  dueDate: string;
  status: 'Unpaid' | 'Paid' | 'Partial';
  amount: number;
  penalty: number;
  paymentId?: string;
  discount?: number;
  fine?: number;
  paid?: number;
  balance?: number;
  payments?: Payment[];
}

const statusConfig = {
  Unpaid: { bg: 'bg-red-100', text: 'text-red-800', badge: 'bg-red-500' },
  Paid: { bg: 'bg-green-100', text: 'text-green-800', badge: 'bg-green-500' },
  Partial: { bg: 'bg-yellow-100', text: 'text-yellow-800', badge: 'bg-yellow-500' },
};

const FeesTable: React.FC = () => {
   const { t } = useTranslation();
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const { feeData, loading, error, refetch } = useStudentFees();
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  // Transform API data to match FeeRow structure
  const transformedData: FeeRow[] = feeData.map((fee: FeeEntry) => ({
    fees: fee.feesType,
    dueDate: fee.dueDate,
    status: fee.status as 'Unpaid' | 'Paid' | 'Partial',
    amount: fee.amount,
    penalty: fee.fine,
    paymentId: fee.paymentId !== 'N/A' ? fee.paymentId : undefined,
    discount: fee.discount,
    fine: fee.fine,
    paid: fee.paid,
    balance: fee.balance,
    payments: fee.paymentId !== 'N/A' ? [{
      id: fee.paymentId,
      date: fee.paymentDate,
      discount: fee.discount,
      fine: fee.fine,
      paid: fee.paid,
      mode: fee.paymentMode,
    }] : [],
  }));

  const toggleRow = (feesName: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(feesName)) {
      newExpanded.delete(feesName);
    } else {
      newExpanded.add(feesName);
    }
    setExpandedRows(newExpanded);
  };

  const isRowExpanded = (feesName: string) => expandedRows.has(feesName);

  // Refetch data when component mounts
  useEffect(() => {
    refetch();
  }, []);

  if (loading) {
    return <div className="text-center py-4">{t("studentInformation.profileDetail.Loading fees data...")}</div>;
  }

  if (error) {
    return (
      <div className="text-center py-4 text-red-600">
        {error}
        <button
          onClick={refetch}
          className="ml-2 text-[#4E99AD] hover:underline"
        >
          {t("studentInformation.profileDetail.Retry")}
        </button>
      </div>
    );
  }

  if (transformedData.length === 0) {
    return <div className="text-center py-4">{t("studentInformation.profileDetail.No fee data available.")}</div>;
  }

  return (
    <div className="w-full max-w-4xl overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200">
            <th className="text-left px-2 py-2 font-semibold text-gray-700"></th>
            <th className="text-left px-2 py-2 font-semibold text-gray-700">{t("studentInformation.profileDetail.Fees")}</th>
            <th className="text-left px-2 py-2 font-semibold text-gray-700">{t("studentInformation.profileDetail.Due Date")}</th>
            <th className="text-left px-2 py-2 font-semibold text-gray-700">{t("studentInformation.profileDetail.Status")}</th>
            <th className="text-left px-2 py-2 font-semibold text-gray-700">{t("studentInformation.profileDetail.Amount")} ({currencySymbol})</th>
            <th className="text-left px-2 py-2 font-semibold text-gray-700">{t("studentInformation.profileDetail.Payment Mode")}</th>
            <th className="text-left px-2 py-2 font-semibold text-gray-700">{t("studentInformation.profileDetail.Date")}</th>
            <th className="text-left px-2 py-2 font-semibold text-gray-700">{t("studentInformation.profileDetail.Discount")}({currencySymbol})</th>
            <th className="text-left px-2 py-2 font-semibold text-gray-700">{t("studentInformation.profileDetail.Fine")} ({currencySymbol})</th>
            <th className="text-left px-2 py-2 font-semibold text-gray-700">{t("studentInformation.profileDetail.Paid ")}({currencySymbol})</th>
            <th className="text-left px-2 py-2 font-semibold text-gray-700">{t("studentInformation.profileDetail.Balance")} ({currencySymbol})</th>
          </tr>
        </thead>
        <tbody>
          {transformedData.map((row, idx) => {
            const isExpanded = isRowExpanded(row.fees);
            const hasPayments = row.payments && row.payments.length > 0;

            return (
              <React.Fragment key={idx}>
                <tr
                  className="border-b border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  <td className="px-2 py-2">
                    {hasPayments && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleRow(row.fees);
                        }}
                        className="p-1 hover:bg-gray-200 rounded transition-colors"
                      >
                        {isExpanded ? (
                          <ChevronUp size={16} className="text-gray-600" />
                        ) : (
                          <ChevronDown size={16} className="text-gray-600" />
                        )}
                      </button>
                    )}
                  </td>
                  <td className="px-2 py-2 text-gray-900 font-medium">{row.fees}</td>
                  <td className="px-2 py-2 text-gray-600">{row.dueDate}</td>
                  <td className="px-2 py-2">
                    <span
                      className={`px-2 py-1 rounded-full text-[10px] font-semibold text-white ${statusConfig[row.status].badge}`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="px-2 py-2 text-gray-900">
                    {row.amount.toFixed(2)}
                    {row.penalty > 0 && (
                      <span className="text-red-600 ml-1">+ {row.penalty.toFixed(2)}</span>
                    )}
                  </td>
                  <td className="px-2 py-2 text-gray-600">{row.paymentId || '-'}</td>
                  <td className="px-2 py-2 text-gray-600">-</td>
                  <td className="px-2 py-2 text-gray-900">${(row.discount || 0).toFixed(2)}</td>
                  <td className="px-2 py-2 text-gray-900">${(row.fine || 0).toFixed(2)}</td>
                  <td className="px-2 py-2 text-gray-900">${(row.paid || 0).toFixed(2)}</td>
                  <td className="px-2 py-2 font-semibold text-gray-900">
                    ${(row.balance || 0).toFixed(2)}
                  </td>
                </tr>

                {isExpanded &&
                  hasPayments &&
                  row.payments!.map((payment, pidx) => (
                    <tr key={`${idx}-${pidx}`} className="border-b border-gray-100 bg-gray-50">
                      <td colSpan={2} className="px-2 py-2">
                        <div className="flex items-center text-gray-400 text-[10px]">
                          <span className="mr-2">↳</span>
                          <span className="font-mono">{payment.id}</span>
                        </div>
                      </td>
                      <td className="px-2 py-2"></td>
                      <td className="px-2 py-2"></td>
                      <td className="px-2 py-2"></td>
                      <td className="px-2 py-2 text-gray-600">{payment.mode}</td>
                      <td className="px-2 py-2 text-gray-600">{payment.date}</td>
                      <td className="px-2 py-2 text-gray-900">${payment.discount.toFixed(2)}</td>
                      <td className="px-2 py-2 text-gray-900">${payment.fine.toFixed(2)}</td>
                      <td className="px-2 py-2 text-gray-900">${payment.paid.toFixed(2)}</td>
                      <td className="px-2 py-2"></td>
                    </tr>
                  ))}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default FeesTable;