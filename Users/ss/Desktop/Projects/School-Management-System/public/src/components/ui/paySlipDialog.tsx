'use client';

import React from 'react';
import { X, Printer } from 'lucide-react';
import { PayrollEntry, EarningsEntry, DeductionsEntry } from '@/shared/components/school-admin/profile/Services/payRollTab';
import { useCurrencyStore } from '@/lib/store/currencyStore';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  payroll: PayrollEntry;
}

export default function PayslipDialog({ isOpen, onClose, payroll }: Props) {
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  const handlePrint = () => {
    window.print();
  };

  if (!isOpen) return null;

  return (
    <>
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          
          #payslip-content,
          #payslip-content * {
            visibility: visible;
          }
          
          #payslip-content {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            background: white;
          }
          
          .print-hide {
            display: none !important;
          }
          
          @page {
            margin: 0.5cm;
            size: A4;
          }
          
          .payslip-table {
            width: 100%;
            border-collapse: collapse;
          }
          
          .payslip-table th,
          .payslip-table td {
            border: 1px solid #e5e7eb;
            padding: 6px;
            text-align: left;
            font-size: 12px;
          }
          
          .payslip-table th {
            background-color: #4f46e5;
            color: white;
            font-weight: bold;
          }
          
          .payslip-table tr:nth-child(even) {
            background-color: #f8f8f8;
          }
        }
      `}</style>

      <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
        <div className="bg-white rounded-sm shadow-2xl max-w-5xl w-full max-h-[95vh] overflow-y-auto">
          {/* Header - Hidden in print */}
          <div className="flex items-center justify-between p-3 border-b print-hide">
            <h2 className="text-lg font-semibold">Payslip Details</h2>
            <div className="flex gap-2">
              <button
                onClick={handlePrint}
                className="p-2 hover:bg-gray-100 rounded"
                title="Print"
              >
                <Printer className="w-4 h-4" />
              </button>
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Printable Content */}
          <div id="payslip-content" className="p-6">
            {/* School Header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold">{localStorage.getItem('schoolName') || 'School Name'}</h1>
              </div>
              <div className="text-right text-xs">
                <p><strong>Address:</strong> {payroll.address || 'N/A'}</p>
                <p><strong>Phone No.:</strong> {payroll.phone || 'N/A'}</p>
                <p><strong>Email:</strong> {payroll.email || 'N/A'}</p>
              </div>
            </div>

            {/* Payslip Banner */}
            <div className="bg-blue-800 text-white text-center mb-4">
              <h2 className="text-base font-semibold py-1">Payslip</h2>
            </div>

            {/* Period Title */}
            <h3 className="text-center text-xl text-gray-700 mb-4">
              Payslip For The Period Of {payroll.month} {payroll.year}
            </h3>

            {/* Payslip Info */}
            <div className="flex justify-between items-center mb-6 pb-2 border-b">
              <p className="font-semibold text-sm">Payslip #{payroll.number}</p>
              <p className="font-semibold text-sm">Payment Date: {payroll.paymentDate}</p>
            </div>

            {/* Employee Details */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 mb-6">
              <div className="flex">
                <span className="font-semibold w-24 text-sm">Staff ID</span>
                <span className="text-sm">{payroll.staffId || 'N/A'}</span>
              </div>
              <div className="flex">
                <span className="font-semibold w-24 text-sm">Name</span>
                <span className="text-sm">{payroll.name || 'N/A'}</span>
              </div>
              <div className="flex">
                <span className="font-semibold w-24 text-sm">Department</span>
                <span className="text-sm">{payroll.department || 'N/A'}</span>
              </div>
              <div className="flex">
                <span className="font-semibold w-24 text-sm">Designation</span>
                <span className="text-sm">{payroll.designation || 'N/A'}</span>
              </div>
            </div>

            {/* Earnings and Deductions */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              {/* Earnings Table */}
              <div>
                <div className="flex justify-between font-semibold border-b pb-1 mb-2 text-sm">
                  <span>Earnings</span>
                  <span>Amount ({currencySymbol})</span>
                </div>
                <table className="payslip-table">
                  <thead>
                    <tr>
                      <th>Earnings</th>
                      <th>Amount ({currencySymbol})</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payroll.earnings.length > 0 ? (
                      payroll.earnings.map((earning: EarningsEntry, index: number) => (
                        <tr key={`earning-${index}`}>
                          <td>{earning.description}</td>
                          <td>
                            {earning.amount.toLocaleString('en-US', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={2}>No earnings recorded</td>
                      </tr>
                    )}
                  </tbody>
                </table>
                {/* <div className="flex justify-between font-semibold border-t pt-2 mt-2 text-sm">
                  <span>Total Earnings</span>
                  <span>
                    {payroll.totalEarnings.toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div> */}
              </div>

              {/* Deductions Table */}
              <div>
                <div className="flex justify-between font-semibold border-b pb-1 mb-2 text-sm">
                  <span>Deductions</span>
                  <span>Amount ({currencySymbol})</span>
                </div>
                <table className="payslip-table">
                  <thead>
                    <tr>
                      <th>Deduction</th>
                      <th>Amount ({currencySymbol})</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payroll.deductions.length > 0 ? (
                      payroll.deductions.map((deduction: DeductionsEntry, index: number) => (
                        <tr key={`deduction-${index}`}>
                          <td>{deduction.description}</td>
                          <td>
                            {deduction.amount.toLocaleString('en-US', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={2}>No deductions recorded</td>
                      </tr>
                    )}
                  </tbody>
                </table>
                {/* <div className="flex justify-between font-semibold border-t pt-2 mt-2 text-sm">
                  <span>Total Deductions</span>
                  <span>
                    {payroll.totalDeductions.toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div> */}
              </div>
            </div>

            {/* Payment Summary */}
            <div className="space-y-2 pt-4 border-t text-sm">
              <div className="flex justify-between">
                <span className="font-semibold">Payment Mode</span>
                <span>{payroll.paymentMode || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold">Basic Salary ({currencySymbol})</span>
                <span>
                  {payroll.basicSalary.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold">Gross Salary ({currencySymbol})</span>
                <span>
                  {payroll.grossSalary.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold">Tax ({currencySymbol})</span>
                <span>
                  {payroll.tax.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
              <div className="flex justify-between text-base">
                <span className="font-bold">Net Salary ({currencySymbol})</span>
                <span className="font-bold">
                  {payroll.netSalary.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}