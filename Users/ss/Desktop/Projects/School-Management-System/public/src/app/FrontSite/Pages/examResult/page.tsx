'use client';

import { useState, useEffect, useCallback } from 'react';
import { Search, Printer } from 'lucide-react';
import {
  fetchStudentExams,
  fetchStudentResult,
  clearExamCache,
  clearResultCache,
} from '@/app/FrontSite/services/fetchExamDetails';

interface Subject {
  name: string;
  code: string;
  maxMarks: number;
  minMarks: number;
  marksObtained: number;
  result: 'Pass' | 'Fail';
  note?: string;
}

interface StudentResult {
  studentName: string;
  admissionNo: string;
  rollNumber: string;
  class: string;
  section: string;
  subjects: Subject[];
  percentage: number;
  rank: number;
  division: 'First' | 'Second' | 'Third';
  grandTotal: number;
  totalObtainMarks: number;
}

export default function ExamResult() {
  const [admissionNo, setAdmissionNo] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('');
  const [examGroups, setExamGroups] = useState<string[]>([]);
  const [displayData, setDisplayData] = useState<StudentResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [loadingResult, setLoadingResult] = useState(false);

  const loadExamGroups = useCallback(async (adm: string) => {
    if (!adm.trim()) return;
    setLoadingGroups(true);
    setError(null);
    clearExamCache();

    try {
      const records = await fetchStudentExams(adm);
      const groups = [...new Set(records.map(r => r.exam_group.name))];
      setExamGroups(groups);
      if (groups.length && !selectedGroup) setSelectedGroup(groups[0]);
    } catch (e: any) {
      setError('Could not load exam groups: ' + e.message);
    } finally {
      setLoadingGroups(false);
    }
  }, [selectedGroup]);

  useEffect(() => {
    const timer = setTimeout(() => loadExamGroups(admissionNo), 500);
    return () => clearTimeout(timer);
  }, [admissionNo, loadExamGroups]);

  const handleSearch = async () => {
    if (!admissionNo.trim() || !selectedGroup) return;

    setLoadingResult(true);
    setError(null);
    clearResultCache();

    try {
      const resultRecs = await fetchStudentResult(admissionNo, selectedGroup);
      if (resultRecs.length === 0) {
        setError(`No result found for "${selectedGroup}".`);
        setDisplayData(null);
        return;
      }

      const rec = resultRecs[0];
      const lines = rec.lines ?? [];
      const student = rec.student ?? {};

      const subjects: Subject[] = lines.map((l: any, idx: number) => ({
        name: l.subject?.name ?? '—',
        code: `SUB-${idx + 1}`,
        maxMarks: Number(l.max_marks ?? 0),
        minMarks: Number(l.min_marks ?? 0),
        marksObtained: Number(l.marks ?? 0),
        result: (l.status ?? '').toLowerCase() === 'pass' ? 'Pass' : 'Fail',
        note: l.remarks?.trim() ? l.remarks : '-',
      }));

      const totalObt = subjects.reduce((s, sub) => s + sub.marksObtained, 0);
      const grand = subjects.reduce((s, sub) => s + sub.maxMarks, 0);

      const division =
        rec.percent >= 60 ? 'First' :
        rec.percent >= 45 ? 'Second' :
        rec.percent >= 33 ? 'Third' : 'Third';

      const ui: StudentResult = {
        studentName: `${student.first_name ?? ''} ${student.last_name ?? ''}`.trim() || '—',
        admissionNo: student.admission_no ?? '—',
        rollNumber: student.roll_number ?? '—',
        class: String(student.class_ ?? '—'),
        section: String(student.section ?? '—'),
        subjects,
        percentage: Number(rec.percent ?? 0),
        rank: Number(rec.rank ?? 0),
        division,
        grandTotal: grand,
        totalObtainMarks: totalObt,
      };

      setDisplayData(ui);
    } catch (e: any) {
      setError('Failed to load result: ' + e.message);
      setDisplayData(null);
    } finally {
      setLoadingResult(false);
    }
  };

  const handlePrint = () => {
    const printContent = document.getElementById('printable-result');
    if (!printContent) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Exam Result - ${displayData?.studentName}</title>
          <style>
            body { 
              font-family: Arial, sans-serif; 
              margin: 0;
              padding: 20px;
              color: #000;
              background: #fff;
            }
            .print-container {
              max-width: 800px;
              margin: 0 auto;
              border: 1px solid #000;
              padding: 15px;
            }
            .student-info {
              margin-bottom: 15px;
              padding-bottom: 10px;
              border-bottom: 1px solid #000;
            }
            .info-grid {
              display: grid;
              grid-template-columns: repeat(5, 1fr);
              gap: 10px;
              font-size: 12px;
            }
            .exam-title {
              font-weight: bold;
              text-align: center;
              margin: 10px 0;
              font-size: 14px;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              font-size: 12px;
              margin-bottom: 15px;
            }
            th, td {
              border: 1px solid #000;
              padding: 6px 8px;
              text-align: left;
            }
            th {
              background-color: #f0f0f0;
              font-weight: bold;
              text-align: center;
            }
            .subject-name {
              font-weight: bold;
            }
            .subject-code {
              color: #666;
              font-size: 11px;
            }
            .pass-badge {
              background-color: #d1fae5;
              color: #065f46;
              padding: 2px 6px;
              border-radius: 3px;
              font-weight: bold;
              font-size: 11px;
            }
            .fail-badge {
              background-color: #fee2e2;
              color: #991b1b;
              padding: 2px 6px;
              border-radius: 3px;
              font-weight: bold;
              font-size: 11px;
            }
            .summary-grid {
              display: grid;
              grid-template-columns: repeat(6, 1fr);
              gap: 10px;
              font-size: 12px;
              margin-top: 15px;
              padding-top: 10px;
              border-top: 1px solid #000;
            }
            .summary-item {
              text-align: center;
            }
            .summary-label {
              color: #666;
              display: block;
            }
            .summary-value {
              font-weight: bold;
              margin-top: 2px;
            }
            .percentage {
              color: #dc2626;
            }
            .obtained {
              color: #059669;
            }
            .pass-result {
              background-color: #059669;
              color: white;
              padding: 3px 8px;
              border-radius: 3px;
              font-weight: bold;
            }
            .fail-result {
              background-color: #dc2626;
              color: white;
              padding: 3px 8px;
              border-radius: 3px;
              font-weight: bold;
            }
            @media print {
              body { margin: 0; padding: 15px; }
              .print-container { border: 1px solid #000; }
            }
          </style>
        </head>
        <body>
          <div class="print-container">
            ${printContent.innerHTML}
          </div>
          <script>
            window.onload = function() {
              window.print();
              setTimeout(() => window.close(), 500);
            };
          </script>
        </body>
      </html>
    `);
    
    printWindow.document.close();
  };

  return (
    <div className="bg-gray-50 px-4 py-6 sm:px-6 lg:px-8 text-xs">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-lg sm:text-xl font-bold text-gray-900 mb-4 text-center sm:text-left">
          Exam Result
        </h1>

        {/* Search Form */}
        <div className="bg-white border border-gray-200 rounded p-3 mb-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Admission No <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={admissionNo}
                onChange={e => setAdmissionNo(e.target.value)}
                className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-red-500 outline-none"
                placeholder="e.g. oxford-123/2025/0002"
                disabled={loadingGroups}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Exam Group <span className="text-red-500">*</span>
              </label>
              <select
                value={selectedGroup}
                onChange={e => setSelectedGroup(e.target.value)}
                disabled={examGroups.length === 0 || loadingGroups}
                className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-red-500 outline-none"
              >
                {examGroups.length === 0 ? (
                  <option>{loadingGroups ? 'Loading...' : 'No groups'}</option>
                ) : (
                  examGroups.map(g => <option key={g} value={g}>{g}</option>)
                )}
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={handleSearch}
                disabled={loadingResult || !selectedGroup || !admissionNo.trim()}
                className="w-full sm:w-auto bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white text-xs font-medium py-1.5 px-3 rounded flex items-center justify-center gap-1 transition"
              >
                <Search size={14} />
                {loadingResult ? 'Loading...' : 'Search'}
              </button>
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-2 rounded text-xs mb-4">
            {error}
          </div>
        )}

        {/* Result */}
        {displayData && (
          <div className="bg-white border border-gray-200 rounded overflow-hidden mb-4">
            {/* Student Info */}
            <div className="px-3 py-2 border-b border-gray-200">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                <div>
                  <span className="text-gray-500">Name:</span>
                  <span className="font-medium ml-1">{displayData.studentName}</span>
                </div>
                <div>
                  <span className="text-gray-500">Adm:</span>
                  <span className="font-medium ml-1">{displayData.admissionNo}</span>
                </div>
                <div>
                  <span className="text-gray-500">Roll:</span>
                  <span className="font-medium ml-1">{displayData.rollNumber}</span>
                </div>
                <div>
                  <span className="text-gray-500">Class:</span>
                  <span className="font-medium ml-1">{displayData.class}</span>
                </div>
                <div>
                  <span className="text-gray-500">Sec:</span>
                  <span className="font-medium ml-1">{displayData.section}</span>
                </div>
              </div>
            </div>

            {/* Exam Title */}
            <div className="px-3 py-1.5 font-medium text-gray-800 border-b border-gray-200 text-xs">
              {selectedGroup}
            </div>

            {/* Marks Table */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-xs">
                <thead>
                  <tr className="border-b border-gray-300">
                    <th className="px-2 py-1.5 text-left font-medium text-gray-700">Subject</th>
                    <th className="px-2 py-1.5 text-center font-medium text-gray-700">Max</th>
                    <th className="px-2 py-1.5 text-center font-medium text-gray-700">Min</th>
                    <th className="px-2 py-1.5 text-center font-medium text-gray-700">Obt</th>
                    <th className="px-2 py-1.5 text-center font-medium text-gray-700">Res</th>
                    <th className="px-2 py-1.5 text-left font-medium text-gray-700">Note</th>
                  </tr>
                </thead>
                <tbody>
                  {displayData.subjects.map((s, i) => (
                    <tr key={i} className="border-b border-gray-200">
                      <td className="px-2 py-1.5">
                        <span className="font-medium">{s.name}</span>
                        <span className="text-gray-500 text-xs ml-1">({s.code})</span>
                      </td>
                      <td className="px-2 py-1.5 text-center">{s.maxMarks}</td>
                      <td className="px-2 py-1.5 text-center">{s.minMarks}</td>
                      <td className="px-2 py-1.5 text-center font-medium">{s.marksObtained}</td>
                      <td className="px-2 py-1.5 text-center">
                        <span className={`inline-block px-1.5 py-0.5 rounded text-xs font-medium ${
                          s.result === 'Pass' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {s.result}
                        </span>
                      </td>
                      <td className="px-2 py-1.5 text-gray-600 text-xs">{s.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Summary */}
            <div className="px-3 py-2 border-t border-gray-200">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
                <div>
                  <span className="text-gray-600">%</span>
                  <span className="font-bold ml-1 text-red-600">{displayData.percentage.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-gray-600">Rank</span>
                  <span className="font-bold ml-1">{displayData.rank}</span>
                </div>
                <div>
                  <span className="text-gray-600">Result</span>
                  <span className={`inline-block ml-1 px-2 py-0.5 rounded text-xs font-bold ${
                    displayData.subjects.every(s => s.result === 'Pass')
                      ? 'bg-green-600 text-white'
                      : 'bg-red-600 text-white'
                  }`}>
                    {displayData.subjects.every(s => s.result === 'Pass') ? 'PASS' : 'FAIL'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-600">Div</span>
                  <span className="font-bold ml-1">{displayData.division}</span>
                </div>
                <div>
                  <span className="text-gray-600">Grand</span>
                  <span className="font-bold ml-1">{displayData.grandTotal}</span>
                </div>
                <div>
                  <span className="text-gray-600">Obt</span>
                  <span className="font-bold ml-1 text-green-700">{displayData.totalObtainMarks}</span>
                </div>
              </div>
            </div>

            {/* Hidden printable content */}
            <div id="printable-result" className="hidden">
              {/* Student Info */}
              <div className="student-info">
                <div className="info-grid">
                  <div>
                    <span className="summary-label">Name:</span>
                    <span className="summary-value">{displayData.studentName}</span>
                  </div>
                  <div>
                    <span className="summary-label">Admission:</span>
                    <span className="summary-value">{displayData.admissionNo}</span>
                  </div>
                  <div>
                    <span className="summary-label">Roll:</span>
                    <span className="summary-value">{displayData.rollNumber}</span>
                  </div>
                  <div>
                    <span className="summary-label">Class:</span>
                    <span className="summary-value">{displayData.class}</span>
                  </div>
                  <div>
                    <span className="summary-label">Section:</span>
                    <span className="summary-value">{displayData.section}</span>
                  </div>
                </div>
              </div>

              {/* Exam Title */}
              <div className="exam-title">
                {selectedGroup}
              </div>

              {/* Marks Table */}
              <table>
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Max Marks</th>
                    <th>Min Marks</th>
                    <th>Marks Obtained</th>
                    <th>Result</th>
                    <th>Note</th>
                  </tr>
                </thead>
                <tbody>
                  {displayData.subjects.map((s, i) => (
                    <tr key={i}>
                      <td>
                        <span className="subject-name">{s.name}</span>
                        <span className="subject-code">({s.code})</span>
                      </td>
                      <td style={{ textAlign: 'center' }}>{s.maxMarks}</td>
                      <td style={{ textAlign: 'center' }}>{s.minMarks}</td>
                      <td style={{ textAlign: 'center', fontWeight: 'bold' }}>{s.marksObtained}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span className={s.result === 'Pass' ? 'pass-badge' : 'fail-badge'}>
                          {s.result}
                        </span>
                      </td>
                      <td>{s.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Summary */}
              <div className="summary-grid">
                <div className="summary-item">
                  <span className="summary-label">Percentage</span>
                  <span className="summary-value percentage">{displayData.percentage.toFixed(2)}%</span>
                </div>
                <div className="summary-item">
                  <span className="summary-label">Rank</span>
                  <span className="summary-value">{displayData.rank}</span>
                </div>
                <div className="summary-item">
                  <span className="summary-label">Result</span>
                  <span className={`summary-value ${
                    displayData.subjects.every(s => s.result === 'Pass') ? 'pass-result' : 'fail-result'
                  }`}>
                    {displayData.subjects.every(s => s.result === 'Pass') ? 'PASS' : 'FAIL'}
                  </span>
                </div>
                <div className="summary-item">
                  <span className="summary-label">Division</span>
                  <span className="summary-value">{displayData.division}</span>
                </div>
                <div className="summary-item">
                  <span className="summary-label">Grand Total</span>
                  <span className="summary-value">{displayData.grandTotal}</span>
                </div>
                <div className="summary-item">
                  <span className="summary-label">Total Obtained</span>
                  <span className="summary-value obtained">{displayData.totalObtainMarks}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Print Button */}
        {displayData && (
          <div className="flex justify-center sm:justify-end">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1 bg-gray-700 hover:bg-gray-800 text-white text-xs font-medium py-1.5 px-3 rounded transition"
            >
              <Printer size={14} />
              Print
            </button>
          </div>
        )}
      </div>
    </div>
  );
}