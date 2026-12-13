import React from "react";
import ClassSectionSelector from "../build-cv/ClassSectionSelector";

const DownloadCVPage: React.FC = () => (
  <div>
    <ClassSectionSelector mode="download" title="Download Student CVs" autoFetchStudents={true} />
  </div>
);
export default DownloadCVPage;
