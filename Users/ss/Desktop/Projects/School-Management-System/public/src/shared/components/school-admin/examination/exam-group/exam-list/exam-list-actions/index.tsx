import React from "react";
import { useTranslation } from "react-i18next";
import Modal from "@/shared/core/Modal";
import AssignStudents from "./AssignStudents";
import ExamSubjects from "./ExamSubjects";
import ExamMarks from "./ExamMarks";
import { ExamActions } from "../constants";
import { FaBookBookmark, FaRegNewspaper, FaTags, FaComment } from "react-icons/fa6";
import { BiSolidSpreadsheet } from "react-icons/bi";
import type { Exam } from "@/shared/services/examination";
import ExamTeacherRemark from "./ExamTeacherRemark";
import GenerateRank from "./GenerateRank";

const getTitle = (action: ExamActions, t: (key: string) => string): { title: string; subTitle: string; icon: React.ReactNode } => {
  switch (action) {
    case ExamActions.ASSIGN:
      return {
        title: t("examination.examGroup.examListActions.assignStudents.title"),
        subTitle: t("examination.examGroup.examListActions.assignStudents.subtitle"),
        icon: <FaTags size={22} className="text-[#4E99AD]" />
      };
    case ExamActions.SUBJECTS:
      return {
        title: t("examination.examGroup.examListActions.examSubjects.title"),
        subTitle: t("examination.examGroup.examListActions.examSubjects.subtitle"),
        icon: <FaBookBookmark size={22} className="text-[#4E99AD]" />
      };
    case ExamActions.MARKS:
      return {
        title: t("examination.examGroup.examListActions.examMarks.title"),
        subTitle: t("examination.examGroup.examListActions.examMarks.subtitle"),
        icon: <FaRegNewspaper size={22} className="text-[#4E99AD]" />
      };
    case ExamActions.TEACHER_REMARKS:
      return {
        title: t("examination.examGroup.examListActions.teacherRemarks.title"),
        subTitle: t("examination.examGroup.examListActions.teacherRemarks.subtitle"),
        icon: <FaComment size={22} className="text-[#4E99AD]" />
      };
    case ExamActions.GENERATE_RANK:
      return {
        title: t("examination.examGroup.examListActions.generateRank.title"),
        subTitle: t("examination.examGroup.examListActions.generateRank.subtitle"),
        icon: <BiSolidSpreadsheet size={22} className="text-[#4E99AD]" />
      };
    default:
      return { title: "", subTitle: "", icon: null };
  }
};

const renderActionModalContent = ({
  action,
  exam,
  handleCancel
}: {
  action: ExamActions;
  exam: Exam;
  handleCancel: () => void;
}): React.ReactNode => {
  switch (action) {
    case ExamActions.ASSIGN:
      return <AssignStudents exam={exam} handleCancel={handleCancel} />;
    case ExamActions.SUBJECTS:
      return <ExamSubjects exam={exam} handleCancel={handleCancel} />;
    case ExamActions.MARKS:
      return <ExamMarks exam={exam} handleCancel={handleCancel} />;
    case ExamActions.TEACHER_REMARKS:
      return <ExamTeacherRemark exam={exam} open={true} onClose={handleCancel} />;
    case ExamActions.GENERATE_RANK:
      return <GenerateRank exam={exam} open={true} onClose={handleCancel} />;
    default:
      return null;
  }
};

const ExamListActions = ({
  action,
  exam,
  handleCancel
}: {
  action: ExamActions;
  exam: Exam;
  handleCancel: () => void;
}): React.ReactNode => {
  const { t } = useTranslation();
  const { title, subTitle, icon } = getTitle(action, t);
  return action !== ExamActions.NULL ? (
    <Modal
      width="max-w-screen-lg"
      open={true}
      title={title}
      subTitle={subTitle}
      startIcon={icon}
      onClose={handleCancel}
    >
      {renderActionModalContent({ action, exam, handleCancel })}
    </Modal>
  ) : (
    <React.Fragment />
  );
};

export default ExamListActions;
