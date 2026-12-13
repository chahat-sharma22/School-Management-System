"use client";

import React, { useState, useEffect } from "react";
import { Stack, Typography } from "@mui/material";
import FormInput from "@/shared/core/FormInput";
import Button from "@/components/ui/Button";
import { fetchClasses, fetchSections } from "@/lib/api/academics/classes";
import { fetchPassOutSessions } from "@/shared/services/alumni";
import type { AlumniSearchCriteria } from "@/shared/services/alumni";
import { RiUserSearchFill } from "react-icons/ri";
import { useTranslation } from "react-i18next";

interface AlumniSearchCriteriaProps {
  onCriteriaSearch: (criteria: AlumniSearchCriteria) => void;
  onAdmissionSearch: (admissionNumber: string) => void;
  loading: boolean;
}

export default function AlumniSearchCriteria({
  onCriteriaSearch,
  onAdmissionSearch,
  loading
}: AlumniSearchCriteriaProps) {
  const { t } = useTranslation(); // ✅ initialize translation

  // Dropdown data states
  const [sessions, setSessions] = useState<{ id: number; name: string }[]>([]);
  const [classes, setClasses] = useState<{ id: number; name: string }[]>([]);
  const [sections, setSections] = useState<{ id: number; name: string }[]>([]);

  // Selected values states
  const [selectedSession, setSelectedSession] = useState<number | null>(null);
  const [selectedClass, setSelectedClass] = useState<number | null>(null);
  const [selectedSection, setSelectedSection] = useState<number | null>(null);
  const [admissionNumber, setAdmissionNumber] = useState<string>("");

  // Loading states
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [loadingClasses, setLoadingClasses] = useState(false);
  const [loadingSections, setLoadingSections] = useState(false);

  // Fetch sessions on component mount
  useEffect(() => {
    const fetchSessionsData = async () => {
      setLoadingSessions(true);
      try {
        const sessionsData = await fetchPassOutSessions();
        setSessions(
          sessionsData.map((session) => ({
            id: session.id,
            name: session.name
          }))
        );
      } catch (error) {
        console.error("Failed to fetch sessions:", error);
      } finally {
        setLoadingSessions(false);
      }
    };

    fetchSessionsData();
  }, []);

  // Fetch classes on component mount
  useEffect(() => {
    const fetchClassesData = async () => {
      setLoadingClasses(true);
      try {
        const classesData = await fetchClasses();
        setClasses(classesData || []);
      } catch (error) {
        console.error("Failed to fetch classes:", error);
      } finally {
        setLoadingClasses(false);
      }
    };

    fetchClassesData();
  }, []);

  // Fetch sections when class is selected
  useEffect(() => {
    const fetchSectionsForClass = async () => {
      if (selectedClass) {
        setLoadingSections(true);
        try {
          const classSections = await fetchSections([selectedClass]);
          if (Array.isArray(classSections) && classSections.length > 0) {
            const sectionList = classSections.flatMap((cs) =>
              Array.isArray(cs["sections."])
                ? cs["sections."].map((section) => ({
                    id: section.id,
                    name: section.name || "Unknown"
                  }))
                : []
            );
            const uniqueSections = Array.from(new Map(sectionList.map((section) => [section.id, section])).values());
            setSections(uniqueSections);
          } else {
            setSections([]);
          }
          // Reset section selection when class changes
          setSelectedSection(null);
        } catch (error) {
          console.error("Failed to fetch sections:", error);
          setSections([]);
        } finally {
          setLoadingSections(false);
        }
      } else {
        setSections([]);
        setSelectedSection(null);
      }
    };

    fetchSectionsForClass();
  }, [selectedClass]);

  // Handle criteria search (dropdown-based search)
  const handleCriteriaSearch = () => {
    const criteria: AlumniSearchCriteria = {
      pass_out_session_id: selectedSession || undefined,
      class_id: selectedClass || undefined,
      section_id: selectedSection || undefined
    };
    onCriteriaSearch(criteria);
  };

  // Handle admission number search
  const handleAdmissionSearch = () => {
    if (admissionNumber.trim()) {
      onAdmissionSearch(admissionNumber.trim());
    }
  };

  return (
    <Stack spacing={3}>
      {/* Header */}
      <div className="flex items-center">
        <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
          <RiUserSearchFill size={28} />
        </div>
        <div>
          <Typography variant="h5" className="text-2xl font-medium text-gray-800">
            {t("alumniSearch.title")}
          </Typography>
          <Typography variant="body2" className="text-gray-400 mt-1">
            {t("alumniSearch.subtitle")}
          </Typography>
        </div>
      </div>

      {/* Search Criteria - Grid Layout */}
      <div className="bg-white rounded-md shadow p-4">
        {/* Grid Layout: Two main sections */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Grid: Academic Details Section */}
          <div className="flex flex-col gap-3">
            {/* Inputs Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <FormInput
                label={t("alumniSearch.fields.session")}
                type="select"
                required={true}
                value={selectedSession ?? ""}
                onChange={(value) => setSelectedSession(Number(value) || null)}
                placeholder={t("alumniSearch.placeholders.session")}
                options={sessions.map((session) => ({
                  value: session.id.toString(),
                  label: session.name
                }))}
                disabled={loadingSessions}
                fullWidth
              />

              <FormInput
                label={t("alumniSearch.fields.class")}
                type="select"
                required={true}
                value={selectedClass ?? ""}
                onChange={(value) => setSelectedClass(Number(value) || null)}
                placeholder={t("alumniSearch.placeholders.class")}
                options={classes.map((cls) => ({
                  value: cls.id.toString(),
                  label: cls.name
                }))}
                disabled={loadingClasses}
                fullWidth
              />

              <FormInput
                label={t("alumniSearch.fields.section")}
                type="select"
                value={selectedSection ?? ""}
                onChange={(value) => setSelectedSection(Number(value) || null)}
                placeholder={t("alumniSearch.placeholders.section")}
                options={sections.map((section) => ({
                  value: section.id.toString(),
                  label: section.name
                }))}
                disabled={!selectedClass || loadingSections}
                fullWidth
              />
            </div>

            {/* Button Row */}
            <div className="flex justify-end">
              <Button
                type="button"
                text={t("alumniSearch.buttons.search")}
                onClick={handleCriteriaSearch}
                disabled={loading || !selectedSession || !selectedClass}
                className="bg-[#003EBF] min-w-[100px] h-10"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 items-start">
            <div>
              <FormInput
                label={t("alumniSearch.fields.admissionNumber")}
                type="text"
                value={admissionNumber}
                allowedSpecialChars="/:-()"
                onChange={(value) => setAdmissionNumber(value as string)}
                placeholder={t("alumniSearch.placeholders.admissionNumber")}
                fullWidth
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="button"
                text={t("alumniSearch.buttons.search")}
                onClick={handleAdmissionSearch}
                disabled={loading || !admissionNumber.trim()}
                className="bg-[#003EBF] min-w-[100px] h-10"
              />
            </div>
          </div>
        </div>
      </div>
    </Stack>
  );
}
