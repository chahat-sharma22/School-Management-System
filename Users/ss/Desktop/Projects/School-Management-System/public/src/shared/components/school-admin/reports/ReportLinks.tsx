"use client";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { MdLibraryBooks } from "react-icons/md";
import { PiStudentFill } from "react-icons/pi";

interface ReportContentType {
  title: string;
  action: () => void;
}

interface ReportLinksProps {
  reportContent: ReportContentType[];
}

const ReportLinks: React.FC<ReportLinksProps> = ({ reportContent }) => {
  const [selectedReport, setSelectedReport] = useState<string | null>(null);
  const { t } = useTranslation();

  const handleSelect = (title: string, action: () => void) => {
    setSelectedReport(title);
    action();
  };

  return (
    <div className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
      {/* Header */}
      <div className="flex items-center p-4 pb-0">
        <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
          <PiStudentFill size={28} />
        </div>
        <div>
          <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
            {t('reports.studentInformation.title')}
          </h2>
          <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
            {t('reports.studentInformation.subtitle')}
          </div>
        </div>
      </div>

      {/* Grid of reports */}
      <div className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {reportContent.map((content, index) => {
            const isSelected = selectedReport === content.title;
            return (
              <div
                key={index}
                onClick={() => handleSelect(content.title, content.action)}
                className={`cursor-pointer flex items-center p-2 rounded-lg transition-all duration-150 ${
                  isSelected
                    ? "bg-[#4E99AD] text-white"
                    : "hover:bg-gray-50 text-gray-800"
                }`}
              >
                <div
                  className={`rounded-full p-2 mr-3 flex items-center justify-center ${
                    isSelected ? "bg-[#4E99AD]/10 text-[#4E99AD]" : "bg-[#4E99AD]/10 text-[#4E99AD]"
                  }`}
                >
                  <MdLibraryBooks size={18} />
                </div>
                <p
                  className={`text-md font-medium font-sans ${
                    isSelected ? "text-white" : "text-gray-800 hover:text-[#4E99AD]"
                  }`}
                >
                  {content.title}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ReportLinks;
