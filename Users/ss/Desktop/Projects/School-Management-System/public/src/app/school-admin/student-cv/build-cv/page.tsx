/* eslint-disable max-len */
import React from "react";
import ClassSectionSelector from "./ClassSectionSelector";
import Link from "next/link";
import { Settings } from "lucide-react";

const BuildCvPage: React.FC = () => (
  <div className="relative">
    <Link
      className="absolute top-4 right-4 flex items-center text-white cursor-pointer bg-[#4E99AD] px-3 py-1 font-semibold rounded-md shadow-sm"
      href="/school-admin/student-cv/cv-settings"
    >
      <Settings className="h-4 w-4" />
      <span className="ml-2 text-sm">Settings</span>
    </Link>
    <ClassSectionSelector mode="view-edit" title="Build CV" autoFetchStudents={true} />
  </div>
);

export default BuildCvPage;
