'use client';

import { useExamData } from '../Services/examAPI';
import { useEffect, useState } from 'react';
import { useTranslation } from "react-i18next";

interface Subject {
  name: string;
  maxMarks: number;
  minMarks: number;
  marksObtained: number;
  result?: string;
  grade?: string;
  status?: string;
}

interface ExamSection {
  title: string;
  subjects: Subject[];
  percentage: number;
  rank: number;
  division: string;
  grandTotal: number;
  totalObtainMarks: number;
  showGrade?: boolean;
  overallResult?: string;
}

export default function ExamTab() {
  const { t } = useTranslation();
  const { examData, loading, error, refetch } = useExamData();
  const [examSections, setExamSections] = useState<ExamSection[]>([]);

  const calculateGrade = (marks: number, maxMarks: number): string => {
    const percentage = (marks / maxMarks) * 100;
    if (percentage >= 90) return 'A+';
    if (percentage >= 80) return 'A';
    if (percentage >= 70) return 'B++';
    if (percentage >= 60) return 'B+';
    if (percentage >= 50) return 'B';
    if (percentage >= 40) return 'C';
    return 'F';
  };

  const calculateDivision = (percentage: number): string => {
    if (percentage >= 60) return 'First';
    if (percentage >= 45) return 'Second';
    if (percentage >= 33) return 'Third';
    return 'Fail';
  };

  useEffect(() => {
    if (examData && examData.results) {
      const sections: ExamSection[] = examData.results.map((result: any, index: number) => {
        const subjects: Subject[] = result.lines.map((line: any) => {
          const marksObtained = line.marks;
          const maxMarks = line.max_marks;
          const minMarks = line.min_marks;

          const subjectGrade = calculateGrade(marksObtained, maxMarks);
          const subjectResult = line.status || (marksObtained >= minMarks ? t("studentInformation.profileDetail.Pass"): t("studentInformation.profileDetail.Fail"));

          return {
            name: line.subject.name,
            maxMarks,
            minMarks,
            marksObtained,
            result: subjectResult,
            grade: subjectGrade,
            status: line.status,
          };
        });

        const totalObtainMarks = result.grand_total || subjects.reduce((sum, sub) => sum + sub.marksObtained, 0);
        const grandTotal = subjects.reduce((sum, sub) => sum + sub.maxMarks, 0);
        const percentage = result.percent || (grandTotal > 0 ? (totalObtainMarks / grandTotal) * 100 : 0);
        const division = result.result.toLowerCase() === 'fail' ? t("studentInformation.profileDetail.Fail") : calculateDivision(percentage);

        return {
          title: result.exam.name,
          subjects,
          percentage: parseFloat(percentage.toFixed(2)),
          rank: result.rank || index + 1,
          division,
          grandTotal,
          totalObtainMarks,
          showGrade: true,
          overallResult: result.result,
        };
      });
      setExamSections(sections);
    } else {
      setExamSections([]);
    }
  }, [examData]);

  const renderExamSection = (section: ExamSection, index: number) => {
    const displayResult = section.overallResult || (section.percentage >= 33 ? t("studentInformation.profileDetail.Pass"): t("studentInformation.profileDetail.Fail"));
    const isPass = section.overallResult 
      ? section.overallResult.toLowerCase().includes(t("studentInformation.profileDetail.pass")) 
      : section.percentage >= 33;

    return (
      <div key={`exam-section-${index}`} className="mb-6">
        <div className="bg-[#4E99AD] px-4 py-2 rounded-t-md">
          <h2 className="text-base font-semibold text-white">{section.title}</h2>
        </div>

        <div className="bg-white rounded-b-md shadow-sm overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-gray-100 border-b">
                <th className="px-3 py-1.5 text-left font-semibold text-gray-700">{t("studentInformation.profileDetail.Subject")}</th>
                <th className="px-3 py-1.5 text-left font-semibold text-gray-700">{t("studentInformation.profileDetail.Max Marks")}</th>
                <th className="px-3 py-1.5 text-left font-semibold text-gray-700">{t("studentInformation.profileDetail.Min Marks")}</th>
                <th className="px-3 py-1.5 text-left font-semibold text-gray-700">{t("studentInformation.profileDetail.Marks Obtained")}</th>
                <th className="px-3 py-1.5 text-left font-semibold text-gray-700">
                  {section.showGrade ?t("studentInformation.profileDetail.Grade"): t("studentInformation.profileDetail.Result")}
                </th>
                <th className="px-3 py-1.5 text-left font-semibold text-gray-700">Status</th>
              </tr>
            </thead>
            <tbody>
              {section.subjects.map((subject, idx) => (
                <tr key={idx} className="border-b hover:bg-gray-50">
                  <td className="px-3 py-2 text-gray-800">{subject.name}</td>
                  <td className="px-3 py-2 text-gray-800">{subject.maxMarks.toFixed(2)}</td>
                  <td className="px-3 py-2 text-gray-800">{subject.minMarks.toFixed(2)}</td>
                  <td className="px-3 py-2 text-gray-800">{subject.marksObtained.toFixed(2)}</td>
                  <td className="px-3 py-2">
                    {section.showGrade ? (
                      <span className="text-gray-800 font-medium">{subject.grade || '-'}</span>
                    ) : (
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded text-xs font-semibold ${
                          subject.result === 'Pass' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
                        }`}
                      >
                        {subject.result || '-'}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-gray-600">{subject.status || '-'}</td>
                </tr>
              ))}
              {!!section.overallResult && (
                <tr className="bg-gray-50 border-t font-semibold">
                  <td className="px-3 py-2 text-gray-800">{t("studentInformation.profileDetail.Total")}</td>
                  <td className="px-3 py-2 text-gray-800">{section.grandTotal.toFixed(2)}</td>
                  <td className="px-3 py-2 text-gray-800">-</td>
                  <td className="px-3 py-2 text-gray-800">{section.totalObtainMarks.toFixed(2)}</td>
                  <td className="px-3 py-2">
                    <span
                      className={`inline-block px-1.5 py-0.5 rounded text-xs font-semibold ${
                        section.overallResult.toLowerCase().includes('pass') ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
                      }`}
                    >
                      {section.overallResult}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-gray-800">-</td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="bg-gray-100 px-4 py-3 flex flex-wrap gap-4 items-center justify-between border-t text-xs">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-gray-700">{t("studentInformation.profileDetail.Percentage:")}</span>
                <span className="text-gray-800 font-medium">{section.percentage}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-gray-700">{t("studentInformation.profileDetail.Rank:")}</span>
                <span className="text-gray-800 font-medium">{section.rank}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-gray-700">{t("studentInformation.profileDetail.Result:")}</span>
                <span
                  className={`inline-block px-1.5 py-0.5 rounded text-xs font-semibold ${
                    isPass ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
                  }`}
                >
                  {displayResult}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-gray-700">{t("studentInformation.profileDetail.Division:")}</span>
                <span className="text-gray-800 font-medium">{section.division}</span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-gray-700">{t("studentInformation.profileDetail.Grand Total:")}</span>
                <span className="text-gray-800 font-medium">{section.grandTotal}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-gray-700">{t("studentInformation.profileDetail.Total Obtain Marks:")}</span>
                <span className="text-gray-800 font-medium">{section.totalObtainMarks}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 mt-6">
        <div className="w-8 h-8 border-3 border-[#4E99AD] border-t-transparent rounded-full animate-spin"></div>
        <span className="text-sm text-slate-600 font-medium">{t("studentInformation.profileDetail.Loading...")}</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-gray-50 min-h-screen">
        <div className="max-w-6xl mx-auto text-center text-red-500">{error}</div>
      </div>
    );
  }

  return (
    <div className="p-4 bg-gray-50 min-h-screen">
      <div className="max-w-6xl mx-auto">
        {examSections.length > 0 ? (
          examSections.map((section, index) => renderExamSection(section, index))
        ) : (
          <div className="text-center text-gray-600">{t("studentInformation.profileDetail.No exam data available")}</div>
        )}
      </div>
    </div>
  );
}