'use client';
import React, { useEffect, useState, useMemo } from 'react';
import { useTranslation } from "react-i18next";
import CommonTable from '@/components/ui/CommonTable';
import SubjectProgressDashboard from '@/components/ui/SubjectProgressCircle';
import { RiCheckFill, RiCloseFill, RiTimeFill, RiPrinterLine, RiPrinterFill } from 'react-icons/ri';
import { fetchSyllabusStatusReport } from '@/lib/api/syllabus-status';
import PageHeader from '@/components/ui/PageHeader';

type RowData = {
  label: string;
  status: string;
  statusType?: 'complete' | 'incomplete' | 'partial' | 'no-status';
  level?: 'subject' | 'lesson' | 'topic';
};

interface SubjectProgressItem {
  subject: string;
  code: string;
  percentage: number;
}

const useSyllabusStatusReport = (
  classId: number,
  sectionId: number,
  subjectGroupId: number | null = null,
  offset: number = 0,
  limit: number = 30,
  tenant: number,
) => {
  const [rawData, setRawData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const apiData = await fetchSyllabusStatusReport({
          classId,
          sectionId,
          subjectGroupId,
          offset,
          limit,
          tenant,
        });

        setRawData(Array.isArray(apiData) ? apiData : []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [classId, sectionId, subjectGroupId, offset, limit, tenant]);

  return { rawData, loading, error };
};

function formatDate(dateStr: string, i18n: any) {
  if (!dateStr) return '';
  try {
    const locale = i18n?.language || (typeof navigator !== 'undefined' ? navigator.language : 'en-US');
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat(locale, { month: '2-digit', day: '2-digit', year: 'numeric' }).format(d);
  } catch {
    return dateStr;
  }
}

function Page() {
  const { t, i18n } = useTranslation();
  const [classId, setClassId] = useState<number | undefined>();
  const [sectionId, setSectionId] = useState<number | undefined>();
  const tenantId =
    localStorage.getItem('tenantId') &&
    parseInt(localStorage.getItem('tenantId') as string, 10);

  useEffect(() => {
    const storedClassId = Number(localStorage.getItem('classId'));
    const storedSectionId = Number(localStorage.getItem('sectionId'));
    if (storedClassId) {
      console.log("class--->",storedClassId);
      
      setClassId(storedClassId);
    }
    if (storedSectionId) {
      setSectionId(storedSectionId);
    }
  }, []);

  useEffect(() => {
    const handleClassSectionChange = (event: Event) => {
      const customEvent = event as CustomEvent;
      const { classId: newClassId, sectionId: newSectionId } = customEvent.detail || {};
      if (newClassId !== undefined) {
        setClassId(newClassId);
      }
      if (newSectionId !== undefined) {
        setSectionId(newSectionId);
      }
    };

    window.addEventListener('classSectionChanged', handleClassSectionChange);
    return () => {
      window.removeEventListener('classSectionChanged', handleClassSectionChange);
    };
  }, []);

  const { rawData, loading, error } = useSyllabusStatusReport(
    classId || 0,
    sectionId || 0,
    null,
    0,
    30,
    tenantId || 0
  );

  const mappedData = useMemo(() => {
    if (!rawData.length) return [];
    const result: RowData[] = [];
    rawData.forEach((subject: any) => {
      result.push({
        label: t('syllabusStatusReport.subjectLabel', { name: subject.subject_name, code: subject.subject_code }),
        status: t('syllabusStatusReport.completion', { percentage: subject.subject_completion_percentage }),
        statusType:
          subject.subject_completion_percentage === 100
            ? 'complete'
            : subject.subject_completion_percentage > 0
            ? 'partial'
            : 'incomplete',
        level: 'subject',
      });

      (subject.lesson_names || []).forEach(
        (lesson: any, lessonIndex: number) => {
          result.push({
            label: t('syllabusStatusReport.lessonLabel', { index: lessonIndex + 1, name: lesson.lesson_name }),
            status: t('syllabusStatusReport.completion', { percentage: lesson.completion_percentage }),
            statusType:
              lesson.completion_percentage === 100
                ? 'complete'
                : lesson.completion_percentage > 0
                ? 'partial'
                : 'incomplete',
            level: 'lesson',
          });

          (lesson.topic_names || []).forEach(
            (topic: any, topicIndex: number) => {
              const statusText = topic.completed
                ? t('syllabusStatusReport.completeWithDate', { date: formatDate(topic.completion_date, i18n) })
                : t('syllabusStatusReport.incomplete');
              result.push({
                label: t('syllabusStatusReport.topicLabel', {
                  lessonIndex: lessonIndex + 1,
                  topicIndex: topicIndex + 1,
                  name: topic.topic_name
                }),
                status: statusText,
                statusType: topic.completed ? 'complete' : 'incomplete',
                level: 'topic',
              });
            }
          );
        }
      );
    });
    return result;
  }, [rawData, t, i18n]);

 // In the Page component, update the subjects mapping:
const subjects: SubjectProgressItem[] = mappedData
  .filter((row): row is RowData & { level: 'subject' } => row.level === 'subject')
  .map((row) => {
    const percentageMatch = row.status.match(/(\d+)\s*%?/);
    const percentage = percentageMatch ? parseInt(percentageMatch[1], 10) : 0;
    const codeMatch = row.label.match(/\(([^)]+)\)/);
    const code = codeMatch ? `(${codeMatch[1]})` : '';
    const subjectMatch = row.label.match(/^(.+?)\s+\(/);
    const subject = subjectMatch ? subjectMatch[1] : row.label;
    return { subject, code, percentage };
  });

  const handlePrint = () => {
    window.print();
  };

  const getStatusCell = (value: unknown, statusType?: string) => {
    const statusText = String(value);
    let icon = null;

    switch (statusType) {
      case 'complete':
        icon = <RiCheckFill className="w-4 h-4 text-green-500 mr-1" />;
        break;
      case 'incomplete':
        icon = <RiCloseFill className="w-4 h-4 text-red-500 mr-1" />;
        break;
      case 'partial':
        icon = <RiTimeFill className="w-4 h-4 text-yellow-500 mr-1" />;
        break;
      default:
    }

    return (
      <div className="flex items-center justify-end p-3 rounded print:flex print:items-center print:justify-end print:p-2 print:rounded-none">
        {icon}
        <span className="font-medium">{statusText}</span>
      </div>
    );
  };

  const getLabelCell = (value: unknown, level?: string) => {
    const label = String(value);
    let className = '';
    let fontClass = 'text-gray-800';

    switch (level) {
      case 'subject':
        fontClass += ' font-bold text-lg';
        className += ' pl-0 ';
        break;
      case 'lesson':
        fontClass += ' font-bold text-md';
        className += ' pl-4 ';
        break;
      case 'topic':
        fontClass += ' font-normal text-sm';
        className += ' pl-8 bg-white';
        break;
    }

    return (
      <div className={`${className} print:${className.replace('bg-white', '')}`}>
        <span className={fontClass}>{label}</span>
      </div>
    );
  };

  const columns = [
    {
      header: t('syllabusStatusReport.table.subjectLessonTopicStatus'),
      accessor: 'label',
      cell: (value: unknown, row: RowData) => getLabelCell(value, row.level),
    },
    {
      header: t('syllabusStatusReport.table.status'),
      accessor: 'status',
      cell: (value: unknown, row: RowData) => getStatusCell(value, row.statusType),
    },
  ];

  if (loading)
    return (
      <div className="flex flex-col space-y-6">
        <SubjectProgressDashboard subjects={[]} />
        <div className="flex justify-center items-center h-64">
          <p>{t('syllabusStatusReport.loading')}</p>
        </div>
      </div>
    );

  if (error)
    return (
      <div className="flex flex-col space-y-6">
        <SubjectProgressDashboard subjects={[]} />
        <div className="flex justify-center items-center h-64">
          <p className="text-red-500">{t('syllabusStatusReport.error', { message: error })}</p>
        </div>
      </div>
    );

  return (
    <div className="flex flex-col space-y-6">
<PageHeader title={t('syllabusStatusReport.title')} />      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #print-section, #print-section * {
            visibility: visible;
          }
          #print-section {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            background: white;
          }
          #print-section .shadow-lg {
            box-shadow: none !important;
            border: 1px solid #000 !important;
          }
          #print-section table, #print-section th, #print-section td {
            border: 1px solid #000 !important;
            page-break-inside: avoid;
          }
          #print-section th, #print-section td {
            padding: 8px !important;
          }
          @page {
            size: A4;
            margin: 1in;
          }
        }
      `}</style>
      
      <SubjectProgressDashboard subjects={subjects} />
      <div className="flex justify-end print:hidden">
        <button
          onClick={handlePrint}
          className="flex items-center space-x-2 px-4 py-2 bg-[#4E99AD] text-white rounded hover:bg-blue-600 transition-colors"
          aria-label={t('syllabusStatusReport.printAria')}
        >
          <RiPrinterFill className="w-4 h-4" />
        </button>
      </div>
      <div id="print-section">
        <CommonTable
          columns={columns}
          data={mappedData}
          isDashboard={true}
          className="shadow-lg rounded-lg border border-gray-200"
        />
      </div>
    </div>
  );
}

export default Page;