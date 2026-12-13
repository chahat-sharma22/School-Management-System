import React from 'react';
import { useTranslation } from "react-i18next";

interface SubjectProgressItem {
  subject: string;
  code: string;
  percentage: number;
}

interface SubjectProgressCircleProps {
  subject: string;
  code: string;
  percentage: number;
}

const SubjectProgressCircle: React.FC<SubjectProgressCircleProps> = ({ subject, code, percentage }) => {
  const { t } = useTranslation();
  const radius = 45;
  const strokeWidth = 12;
  const normalizedRadius = radius - strokeWidth / 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-32 h-32">
        <svg className="w-full h-full transform -rotate-90">
          {/* Background circle */}
          <circle
            cx="64"
            cy="64"
            r={normalizedRadius}
            stroke="#D1D5DB"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          {/* Progress circle */}
          <circle
            cx="64"
            cy="64"
            r={normalizedRadius}
            stroke="#1e40b0"
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-500"
          />
        </svg>
      </div>
      <div className="mt-2 bg-black text-white px-3 py-1 rounded text-sm font-medium">
        {t('subjectProgress.completion', { percentage })}
      </div>
      <div className="mt-2 text-center">
        <div className="font-semibold text-gray-800">{subject}</div>
        <div className="text-sm text-gray-600">{code}</div>
      </div>
    </div>
  );
};

interface SubjectProgressDashboardProps {
  subjects?: SubjectProgressItem[];
}

const SubjectProgressDashboard: React.FC<SubjectProgressDashboardProps> = ({ subjects = [] }) => {
  // If no subjects provided, fallback to empty array
  const displaySubjects = subjects.length > 0 ? subjects : [];

  return (
    <div className="bg-gray-50 px-8 pb-8">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-8">
          {displaySubjects.map((item, index) => (
            <SubjectProgressCircle
              key={index}
              subject={item.subject}
              code={item.code}
              percentage={item.percentage}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default SubjectProgressDashboard;