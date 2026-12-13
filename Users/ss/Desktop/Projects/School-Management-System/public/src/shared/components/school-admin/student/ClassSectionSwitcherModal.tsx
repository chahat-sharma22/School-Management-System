"use client";

import React, { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import FormInput from "@/shared/core/FormInput";
import Modal from "@/shared/core/Modal";
import toast from 'react-hot-toast';
import Toast from "@/components/ui/Toast";
import { CircularProgress } from "@mui/material";
import type { FC } from "react";
import { cn, trytonApiCall } from "@/lib/utils";

import { useAuth } from "@/lib/context/AuthContext"; 

interface ClassSection {
  id: number;
  name: string; 
  section: string;
  classId: number;
  sectionId: number;
}

interface ClassSectionSwitcherModalProps {
  isOpen: boolean;
  onClose: () => void;
  onClassSwitch: (classSection: ClassSection) => void;
}

const ClassSectionSwitcherModal: FC<ClassSectionSwitcherModalProps> = ({
  isOpen,
  onClose,
  onClassSwitch,
}) => {
  const [classSections, setClassSections] = useState<ClassSection[]>([]);
  const [selectedClassSectionId, setSelectedClassSectionId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user } = useAuth(); 

  useEffect(() => {
    if (isOpen) {
      fetchClassSections();
    }
  }, [isOpen]);

  const fetchClassSections = async () => {
    setLoading(true);
    try {
      const studentIdStr = localStorage.getItem("studentId");
      if (!studentIdStr) {
        throw new Error("No student ID found");
      }
      const studentId = Number(studentIdStr);
      const domain = [["id", "=", studentId]];
      const body = {
        jsonrpc: "2.0",
        method: "model.school.student.search_read",
        params: [
          [domain],
          0,
          null,
          null,
          [
            "id",
            "class_sections.id",
            "class_sections.class_.id",
            "class_sections.class_.name",
            "class_sections.section.id",
            "class_sections.section.name",
          ],
          {}
        ]
      };

      const response = await trytonApiCall(body);
      const studentsData = Array.isArray(response) ? response : response?.result || [];

      const classSectionMap = new Map<number, ClassSection>();
      studentsData.forEach((student: any) => {
        const classSectionsArray = student['class_sections.'] || [];
        classSectionsArray.forEach((classSection: any) => {
          const classObj = classSection['class_.'] || {};
          const sectionObj = classSection['section.'] || {};
          const classSectionId = classSection.id;
          const classId = classObj.id;
          const sectionId = sectionObj.id;
          if (classSectionId && classId && sectionId) {
            classSectionMap.set(classSectionId, {
              id: classSectionId,
              name: classObj.name || '',
              section: sectionObj.name || '',
              classId,
              sectionId,
            });
          }
        });
      });


      let sections: ClassSection[] = Array.from(classSectionMap.values());
      sections = sections.sort((a, b) =>
        a.name.localeCompare(b.name) || a.section.localeCompare(b.section)
      );

      setClassSections(sections);

      if (sections.length > 0) {
        const currentClassIdStr = localStorage.getItem("classId");
        const currentSectionIdStr = localStorage.getItem("sectionId");
        let initialSelectedId: number | null = sections[0].id;
        if (currentClassIdStr && currentSectionIdStr) {
          const parsedClassId = parseInt(currentClassIdStr, 10);
          const parsedSectionId = parseInt(currentSectionIdStr, 10);
          const current = sections.find((s) => s.classId === parsedClassId && s.sectionId === parsedSectionId);
          if (current) {
            initialSelectedId = current.id;
          }
        }
        setSelectedClassSectionId(initialSelectedId);
      }
    } catch (err) {
      console.error("Failed to fetch class sections:", err);
      toast.custom((t) => (
        <Toast
          type="error"
          message="Failed to load class sections"
          subText="Please try again later"
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const handleClassSelect = (value: any) => {
    setSelectedClassSectionId(value);
  };

  const handleUpdate = async () => {
    if (selectedClassSectionId === null) return;
    
    setIsSubmitting(true);
    
    try {
      const studentIdStr = localStorage.getItem("studentId");
      if (!studentIdStr) return;
      const studentId = Number(studentIdStr);
      const selected = classSections.find((s) => s.id === selectedClassSectionId);
      if (selected) {
        localStorage.setItem("classId", String(selected.classId));
        localStorage.setItem("sectionId", String(selected.sectionId));
        window.dispatchEvent(new CustomEvent('classSectionChanged', { 
          detail: { classId: selected.classId, sectionId: selected.sectionId } 
        }));
        onClassSwitch(selected);
      }
      
      // Show success toast
      toast.custom((t) => (
        <Toast
          type="success"
          message="Class section successfully switched"
          subText={`Switched to ${selected?.name} (${selected?.section})`}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      
      // Close modal
      onClose();
    } catch (error) {
      console.error("Failed to switch class section:", error);
      toast.custom((t) => (
        <Toast
          type="error"
          message="Failed to switch class section"
          subText="Please try again"
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setSelectedClassSectionId(null);
      onClose();
    }
  };

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      width="max-w-md"
      height="max-h-[80vh]"
      title="Switch Class Section"
      subTitle="Select a class section to switch to"
    >
      <div className="space-y-6">
        {/* Loading State */}
        {loading && (
          <div className="flex justify-center items-center py-8">
            <CircularProgress size={32} className="text-gray-500" />
          </div>
        )}

        {/* Class Sections List */}
        {!loading && classSections && classSections.length > 0 && (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {classSections.map((classSection) => (
              <div key={classSection.id} className="flex items-center space-x-1 p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
                 <FormInput
                   type="radio"
                   name="classSection"
                   radioValidValue={classSection.id}
                   value={selectedClassSectionId}
                   onChange={handleClassSelect}
                   disabled={isSubmitting}
                 />
                <div className="flex-1">
                  <div className="font-medium text-gray-900">{classSection.name}</div>
                  <div className="text-sm text-gray-500">
                    {classSection.section}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* No Class Sections State */}
        {!loading && (!classSections || classSections.length === 0) && (
          <div className="text-center py-8 text-gray-500">
            No class sections available
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
          <Button
            type="button"
            text="Cancel"
            onClick={handleClose}
            className="px-6 py-2 bg-[#003CBD] text-white hover:bg-[#003CBD]/90 bg-[#003CBD]"
            disabled={isSubmitting}
          />
          <Button
            type="button"
            text={isSubmitting ? "Updating..." : "Switch Class Section"}
            onClick={handleUpdate}
            className="px-6 py-2 bg-[#003CBD] text-white hover:bg-[#003CBD]/90 bg-[#003CBD]"
            disabled={!selectedClassSectionId || isSubmitting}
          />
        </div>
      </div>
    </Modal>
  );
};

export default ClassSectionSwitcherModal;