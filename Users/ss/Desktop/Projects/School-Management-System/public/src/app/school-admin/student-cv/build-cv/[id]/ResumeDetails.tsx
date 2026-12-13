/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable max-len */
/* eslint-disable @typescript-eslint/explicit-function-return-type */
"use client";
import React, { useState, useEffect } from "react";
import { Tabs, Tab, Box, IconButton } from "@mui/material";
import { styled } from "@mui/material/styles";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import { trytonApiCall } from "@/lib/utils";

// Types for our form data
interface WorkExperience {
  institute: string;
  designation: string;
  year: string;
  location: string;
  details: string;
  id?: number;
}

interface Education {
  course: string;
  university: string;
  year: string;
  details: string;
  id?: number;
}

interface TechnicalSkill {
  category: string;
  details: string;
  id?: number;
}

interface OtherDetails {
  designation: string;
  about: string;
  id?: number;
}

interface Reference {
  name: string;
  relation: string;
  age: string;
  profession: string;
  contact: string;
  id?: number;
}

interface ResumeData {
  workExperience: WorkExperience[];
  education: Education[];
  technicalSkills: TechnicalSkill[];
  references: Reference[];
  otherDetails: OtherDetails;
}

interface ApiResumeItem {
  id: number;
  student: number;
  section_type: string;
  institute?: string;
  designation?: string;
  year?: string;
  location?: string;
  course?: string;
  university?: string;
  skill_category?: string;
  name?: string;
  relation?: string;
  age?: number;
  profession?: string;
  contact?: string;
  details?: string;
  about?: string;
}

interface CVSettings {
  work_experience: boolean;
  education: boolean;
  technical_skills: boolean;
  reference: boolean;
  other_details: boolean;
}

const ScrollableTabs = styled(Tabs)({
  maxWidth: "100%",
  "& .MuiTabs-scroller": {
    overflow: "auto !important",
  },
  "& .MuiTabs-indicator": {
    backgroundColor: "#4E99AD", // blue-800 indicator line
  },
});


const StyledTab = styled(Tab)({
  minWidth: "auto",
  whiteSpace: "nowrap",
  fontWeight: "600",
  color: "#374151", // default gray text
  "&.Mui-selected": {
    color: "#4E99AD" // tailwind's blue-800
  },
  "&.Mui-selected .MuiTab-wrapper": {
    color: "#193cb8"
  },
});


interface Props {
  student_id: number;
}

const ResumeDetails: React.FC<Props> = ({ student_id }) => {
  const [activeTab, setActiveTab] = useState(0);
  const [resumeData, setResumeData] = useState<ResumeData>({
    workExperience: [],
    education: [],
    technicalSkills: [],
    references: [],
    otherDetails: { designation: "", about: "" }
  });
  const [studentId, setStudentId] = useState<number>(student_id);
  const [existingResumeIds, setExistingResumeIds] = useState<{
    workExperience: number[];
    education: number[];
    technicalSkills: number[];
    references: number[];
    otherDetails: number[];
  }>({
    workExperience: [],
    education: [],
    technicalSkills: [],
    references: [],
    otherDetails: []
  });
  const [isLoading, setIsLoading] = useState(false);
  const [cvSettings, setCvSettings] = useState<CVSettings | null>(null);

  // Safely get tenantId
  const getTenantId = (): number => {
    if (typeof window === "undefined") return 0;
    return parseInt(localStorage.getItem("tenantIDs") ?? "0");
  };

  // Fetch CV settings for Other Fields
  const fetchCVSettings = async () => {
    try {
      const tenantId = getTenantId();
      if (!tenantId) return;

      const readPayload = {
        jsonrpc: "2.0",
        method: "model.school.cv.settings.search_read",
        params: [
          [["tenant", "=", tenantId]],
          0,
          1,
          null,
          ["work_experience", "education", "technical_skills", "reference", "other_details"],
          {}
        ]
      };

      const settingsResponse = await trytonApiCall(readPayload);
      if (settingsResponse && settingsResponse.length > 0) {
        setCvSettings(settingsResponse[0]);
      }
    } catch (err) {
      console.error("Error fetching CV settings:", err);
    }
  };

  useEffect(() => {
    fetchResumeData();
    fetchCVSettings();
  }, [studentId]);

  const fetchResumeData = async () => {
    try {
      setIsLoading(true);
      const payload = {
        id: 101,
        method: "model.school.student.resume.search_read",
        params: [
          [["student", "=", studentId]],
          0,
          100,
          null,
          [
            "id",
            "student",
            "section_type",
            "institute",
            "designation",
            "year",
            "location",
            "course",
            "university",
            "skill_category",
            "name",
            "relation",
            "age",
            "profession",
            "contact",
            "details",
            "about",
            "tenant"
          ],
          {}
        ],
        jsonrpc: "2.0"
      };

      const response = (await trytonApiCall(payload)) as ApiResumeItem[];

      if (response && response.length > 0) {
        processResumeData(response);
      }
    } catch (error) {
      console.error("Error fetching resume data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const processResumeData = (apiData: ApiResumeItem[]) => {
    const workExperience: WorkExperience[] = [];
    const education: Education[] = [];
    const technicalSkills: TechnicalSkill[] = [];
    const references: Reference[] = [];
    let otherDetails: OtherDetails = { designation: "", about: "" };

    const workExpIds: number[] = [];
    const eduIds: number[] = [];
    const techSkillIds: number[] = [];
    const refIds: number[] = [];
    let otherDetailsId: number | undefined;

    // Use a Map to filter out duplicates by ID
    const uniqueData = new Map();
    apiData.forEach((item) => {
      if (!uniqueData.has(item.id)) {
        uniqueData.set(item.id, item);
      }
    });

    const uniqueApiData = Array.from(uniqueData.values());

    uniqueApiData.forEach((item) => {
      switch (item.section_type) {
        case "work_experience":
          workExperience.push({
            institute: item.institute || "",
            designation: item.designation || "",
            year: item.year || "",
            location: item.location || "",
            details: item.details || "",
            id: item.id
          });
          if (item.id) workExpIds.push(item.id);
          break;

        case "education":
          education.push({
            course: item.course || "",
            university: item.university || "",
            year: item.year || "",
            details: item.details || "",
            id: item.id
          });
          if (item.id) eduIds.push(item.id);
          break;

        case "technical_skill":
          technicalSkills.push({
            category: item.skill_category || "",
            details: item.details || "",
            id: item.id
          });
          if (item.id) techSkillIds.push(item.id);
          break;

        case "reference":
          references.push({
            name: item.name || "",
            relation: item.relation || "",
            age: item.age?.toString() || "",
            profession: item.profession || "",
            contact: item.contact || "",
            id: item.id
          });
          if (item.id) refIds.push(item.id);
          break;

        case "other_details":
          otherDetails = {
            designation: item.designation || "",
            about: item.about || "",
            id: item.id
          };
          if (item.id) otherDetailsId = item.id;
          break;
      }
    });

    setResumeData({
      workExperience,
      education,
      technicalSkills,
      references,
      otherDetails
    });

    setExistingResumeIds({
      workExperience: workExpIds,
      education: eduIds,
      technicalSkills: techSkillIds,
      references: refIds,
      otherDetails: otherDetailsId ? [otherDetailsId] : []
    });
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  // Helper function to check if tab should be shown
  const shouldShowTab = (tabKey: keyof CVSettings): boolean => {
    if (!cvSettings) return true; // Show all tabs if no settings loaded
    return cvSettings[tabKey] !== false; // Show tab unless explicitly false
  };

  // Get visible tabs and their indices
  const getVisibleTabs = () => {
    const tabs = [];
    let tabIndex = 0;

    if (shouldShowTab("work_experience")) {
      tabs.push({ label: "Work Experience", index: tabIndex++ });
    }
    if (shouldShowTab("education")) {
      tabs.push({ label: "Education/Qualification", index: tabIndex++ });
    }
    if (shouldShowTab("technical_skills")) {
      tabs.push({ label: "Technical Skills", index: tabIndex++ });
    }
    if (shouldShowTab("reference")) {
      tabs.push({ label: "Reference", index: tabIndex++ });
    }
    if (shouldShowTab("other_details")) {
      tabs.push({ label: "Other Details", index: tabIndex++ });
    }

    return tabs;
  };

  const visibleTabs = getVisibleTabs();

  // Adjust active tab if current active tab is not in visible tabs
  useEffect(() => {
    const currentTabLabel = visibleTabs.find((tab) => tab.index === activeTab)?.label;
    if (!currentTabLabel && visibleTabs.length > 0) {
      setActiveTab(visibleTabs[0].index);
    }
  }, [visibleTabs, activeTab]);

  const handleWorkExperienceChange = (index: number, field: keyof WorkExperience, value: string) => {
    const updatedWorkExp = [...resumeData.workExperience];
    updatedWorkExp[index] = { ...updatedWorkExp[index], [field]: value };
    setResumeData({ ...resumeData, workExperience: updatedWorkExp });
  };

  const handleEducationChange = (index: number, field: keyof Education, value: string) => {
    const updatedEducation = [...resumeData.education];
    updatedEducation[index] = { ...updatedEducation[index], [field]: value };
    setResumeData({ ...resumeData, education: updatedEducation });
  };

  const handleTechnicalSkillsChange = (index: number, field: keyof TechnicalSkill, value: string) => {
    const updatedSkills = [...resumeData.technicalSkills];
    updatedSkills[index] = { ...updatedSkills[index], [field]: value };
    setResumeData({ ...resumeData, technicalSkills: updatedSkills });
  };

  const handleReferenceChange = (index: number, field: keyof Reference, value: string) => {
    const updatedReferences = [...resumeData.references];
    updatedReferences[index] = { ...updatedReferences[index], [field]: value };
    setResumeData({ ...resumeData, references: updatedReferences });
  };

  const addReference = () => {
    setResumeData({
      ...resumeData,
      references: [...resumeData.references, { name: "", relation: "", age: "", profession: "", contact: "" }]
    });
  };

  const removeReference = (index: number) => {
    const updatedReferences = resumeData.references.filter((_, i) => i !== index);
    setResumeData({ ...resumeData, references: updatedReferences });
  };

  const handleOtherDetailsChange = (field: keyof OtherDetails, value: string) => {
    setResumeData({
      ...resumeData,
      otherDetails: { ...resumeData.otherDetails, [field]: value }
    });
  };

  const addWorkExperience = () => {
    setResumeData({
      ...resumeData,
      workExperience: [
        ...resumeData.workExperience,
        { institute: "", designation: "", year: "", location: "", details: "" }
      ]
    });
  };

  const removeWorkExperience = (index: number) => {
    const updatedWorkExp = resumeData.workExperience.filter((_, i) => i !== index);
    setResumeData({ ...resumeData, workExperience: updatedWorkExp });
  };

  const addEducation = () => {
    setResumeData({
      ...resumeData,
      education: [...resumeData.education, { course: "", university: "", year: "", details: "" }]
    });
  };

  const removeEducation = (index: number) => {
    const updatedEducation = resumeData.education.filter((_, i) => i !== index);
    setResumeData({ ...resumeData, education: updatedEducation });
  };

  const addTechnicalSkill = () => {
    setResumeData({
      ...resumeData,
      technicalSkills: [...resumeData.technicalSkills, { category: "", details: "" }]
    });
  };

  const removeTechnicalSkill = (index: number) => {
    const updatedSkills = resumeData.technicalSkills.filter((_, i) => i !== index);
    setResumeData({ ...resumeData, technicalSkills: updatedSkills });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const hasExistingRecords = Object.values(existingResumeIds).some((arr) => arr.length > 0);

      if (hasExistingRecords) {
        await updateResumeData();
      } else {
        await createResumeData();
      }
      await fetchResumeData();
    } catch (error) {
      console.error("Error saving resume data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const createResumeData = async () => {
    const createPayloads = [];

    // Work Experience
    for (const work of resumeData.workExperience) {
      createPayloads.push({
        student: studentId,
        section_type: "work_experience",
        institute: work.institute,
        designation: work.designation,
        year: work.year,
        location: work.location,
        details: work.details
      });
    }

    // Education
    for (const edu of resumeData.education) {
      createPayloads.push({
        student: studentId,
        section_type: "education",
        course: edu.course,
        university: edu.university,
        year: edu.year,
        details: edu.details
      });
    }

    // Technical Skills
    for (const skill of resumeData.technicalSkills) {
      createPayloads.push({
        student: studentId,
        section_type: "technical_skill",
        skill_category: skill.category,
        details: skill.details
      });
    }

    // References
    for (const ref of resumeData.references) {
      createPayloads.push({
        student: studentId,
        section_type: "reference",
        name: ref.name,
        relation: ref.relation,
        age: parseInt(ref.age) || 0,
        profession: ref.profession,
        contact: ref.contact
      });
    }

    // Other Details
    if (resumeData.otherDetails.designation || resumeData.otherDetails.about) {
      createPayloads.push({
        student: studentId,
        section_type: "other_details",
        designation: resumeData.otherDetails.designation,
        about: resumeData.otherDetails.about
      });
    }

    if (createPayloads.length > 0) {
      const payload = {
        jsonrpc: "2.0",
        method: "model.school.student.resume.create",
        params: [createPayloads, {}]
      };

      await trytonApiCall(payload);
    }
  };

  const updateResumeData = async () => {
    const updatePromises = [];

    // First, delete all existing records to avoid duplicates
    const allExistingIds = [
      ...existingResumeIds.workExperience,
      ...existingResumeIds.education,
      ...existingResumeIds.technicalSkills,
      ...existingResumeIds.references,
      ...existingResumeIds.otherDetails
    ];

    if (allExistingIds.length > 0) {
      const deletePayload = {
        jsonrpc: "2.0",
        method: "model.school.student.resume.delete",
        params: [allExistingIds, {}]
      };
      await trytonApiCall(deletePayload);
    }

    // Then create new records
    await createResumeData();
  };

  const renderEmptyState = (section: string) => (
    <div className="text-center text-gray-500 py-4 border border-dashed border-gray-300 rounded-lg">
      No {section} added yet. Click the + button to add one.
    </div>
  );

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-lg">Loading resume data...</div>
      </div>
    );
  }

  return (
    <div className="mx-auto p-6 bg-white shadow-lg rounded-lg">
      <h1 className="text-2xl font-bold text-center mb-6 text-gray-800">Fill Resume Details</h1>

      {visibleTabs.length > 0 ? (
        <>
          <Box sx={{ borderBottom: 1, borderColor: "divider", width: "100%", overflow: "hidden" }}>
            <ScrollableTabs
              value={activeTab}
              onChange={handleTabChange}
              variant="scrollable"
              scrollButtons="auto"
              allowScrollButtonsMobile
              aria-label="resume tabs"
            >
              {visibleTabs.map((tab) => (
                <StyledTab key={tab.label} label={tab.label} />
              ))}
            </ScrollableTabs>
          </Box>

          <form onSubmit={handleSubmit} className="mt-6">
            {/* Work Experience Tab */}
            {shouldShowTab("work_experience") &&
              activeTab === visibleTabs.find((t) => t.label === "Work Experience")?.index && (
                <div className="space-y-4">
                  <h2 className="text-xl font-semibold text-gray-700 mb-4">Work Experience</h2>
                  {resumeData.workExperience.length > 0
                    ? resumeData.workExperience.map((work, index) => (
                        <div key={index} className="rounded-lg p-4 ">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Institute</label>
                              <input
                                type="text"
                                value={work.institute}
                                onChange={(e) => handleWorkExperienceChange(index, "institute", e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                                placeholder="Enter institute name"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Designation</label>
                              <input
                                type="text"
                                value={work.designation}
                                onChange={(e) => handleWorkExperienceChange(index, "designation", e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                                placeholder="Enter designation"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Year</label>
                              <input
                                type="text"
                                value={work.year}
                                onChange={(e) => handleWorkExperienceChange(index, "year", e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                                placeholder="Enter year"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                              <input
                                type="text"
                                value={work.location}
                                onChange={(e) => handleWorkExperienceChange(index, "location", e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                                placeholder="Enter location"
                              />
                            </div>
                          </div>
                          <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Details</label>
                            <textarea
                              value={work.details}
                              onChange={(e) => handleWorkExperienceChange(index, "details", e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                              placeholder="Enter work details"
                              rows={3}
                            />
                          </div>
                          <div className="flex justify-end">
                            <IconButton onClick={() => removeWorkExperience(index)} color="error" size="small">
                              <DeleteIcon />
                            </IconButton>
                          </div>
                        </div>
                      ))
                    : renderEmptyState("work experience")}
                  <div className="flex justify-center mt-4">
                    <IconButton
                      onClick={addWorkExperience}
                      color="primary"
                      className="bg-[#4E99AD] hover:bg-[#4E99AD] text-white"
                    >
                      <AddIcon />
                    </IconButton>
                  </div>
                </div>
              )}

            {/* Education Tab */}
            {shouldShowTab("education") &&
              activeTab === visibleTabs.find((t) => t.label === "Education/Qualification")?.index && (
                <div className="space-y-4">
                  <h2 className="text-xl font-semibold text-gray-700 mb-4">Education/Qualification</h2>
                  {resumeData.education.length > 0
                    ? resumeData.education.map((edu, index) => (
                        <div key={index} className="rounded-lg p-4 ">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Course</label>
                              <input
                                type="text"
                                value={edu.course}
                                onChange={(e) => handleEducationChange(index, "course", e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                                placeholder="Enter course name"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">University</label>
                              <input
                                type="text"
                                value={edu.university}
                                onChange={(e) => handleEducationChange(index, "university", e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                                placeholder="Enter university name"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Year</label>
                              <input
                                type="text"
                                value={edu.year}
                                onChange={(e) => handleEducationChange(index, "year", e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                                placeholder="Enter year"
                              />
                            </div>
                          </div>
                          <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Details</label>
                            <textarea
                              value={edu.details}
                              onChange={(e) => handleEducationChange(index, "details", e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                              placeholder="Enter education details"
                              rows={3}
                            />
                          </div>
                          <div className="flex justify-end">
                            <IconButton onClick={() => removeEducation(index)} color="error" size="small">
                              <DeleteIcon />
                            </IconButton>
                          </div>
                        </div>
                      ))
                    : renderEmptyState("education")}
                  <div className="flex justify-center mt-4">
                    <IconButton
                      onClick={addEducation}
                      color="primary"
                      className="bg-[#4E99AD] hover:bg-[#4E99AD] text-white"
                    >
                      <AddIcon />
                    </IconButton>
                  </div>
                </div>
              )}

            {/* Technical Skills Tab */}
            {shouldShowTab("technical_skills") &&
              activeTab === visibleTabs.find((t) => t.label === "Technical Skills")?.index && (
                <div className="space-y-4">
                  <h2 className="text-xl font-semibold text-gray-700 mb-4">Technical Skills</h2>
                  {resumeData.technicalSkills.length > 0
                    ? resumeData.technicalSkills.map((skill, index) => (
                        <div key={index} className="rounded-lg p-4 ">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Skill Category</label>
                              <input
                                type="text"
                                value={skill.category}
                                onChange={(e) => handleTechnicalSkillsChange(index, "category", e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                                placeholder="Enter skill category"
                              />
                            </div>
                          </div>
                          <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Details</label>
                            <textarea
                              value={skill.details}
                              onChange={(e) => handleTechnicalSkillsChange(index, "details", e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                              placeholder="Enter skill details"
                              rows={3}
                            />
                          </div>
                          <div className="flex justify-end">
                            <IconButton onClick={() => removeTechnicalSkill(index)} color="error" size="small">
                              <DeleteIcon />
                            </IconButton>
                          </div>
                        </div>
                      ))
                    : renderEmptyState("technical skills")}
                  <div className="flex justify-center mt-4">
                    <IconButton
                      onClick={addTechnicalSkill}
                      color="primary"
                      className="bg-[#4E99AD] hover:bg-[#4E99AD] text-white"
                    >
                      <AddIcon />
                    </IconButton>
                  </div>
                </div>
              )}

            {/* Reference Tab */}
            {shouldShowTab("reference") && activeTab === visibleTabs.find((t) => t.label === "Reference")?.index && (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold text-gray-700 mb-4">Reference</h2>
                {resumeData.references.length > 0
                  ? resumeData.references.map((reference, index) => (
                      <div key={index} className="rounded-lg p-4 ">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                            <input
                              type="text"
                              value={reference.name}
                              onChange={(e) => handleReferenceChange(index, "name", e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                              placeholder="Enter reference name"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Relation</label>
                            <input
                              type="text"
                              value={reference.relation}
                              onChange={(e) => handleReferenceChange(index, "relation", e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                              placeholder="Enter relation"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Age</label>
                            <input
                              type="text"
                              value={reference.age}
                              onChange={(e) => handleReferenceChange(index, "age", e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                              placeholder="Enter age"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Profession</label>
                            <input
                              type="text"
                              value={reference.profession}
                              onChange={(e) => handleReferenceChange(index, "profession", e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                              placeholder="Enter profession"
                            />
                          </div>
                          <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Contact</label>
                            <input
                              type="text"
                              value={reference.contact}
                              onChange={(e) => handleReferenceChange(index, "contact", e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                              placeholder="Enter contact information"
                            />
                          </div>
                        </div>
                        <div className="flex justify-end">
                          <IconButton onClick={() => removeReference(index)} color="error" size="small">
                            <DeleteIcon />
                          </IconButton>
                        </div>
                      </div>
                    ))
                  : renderEmptyState("references")}
                <div className="flex justify-center mt-4">
                  <IconButton
                    onClick={addReference}
                    color="primary"
                    className="bg-[#4E99AD] hover:bg-[#4E99AD] text-white"
                  >
                    <AddIcon />
                  </IconButton>
                </div>
              </div>
            )}

            {/* Other Details Tab */}
            {shouldShowTab("other_details") &&
              activeTab === visibleTabs.find((t) => t.label === "Other Details")?.index && (
                <div className="space-y-4">
                  <h2 className="text-xl font-semibold text-gray-700 mb-4">Other Details</h2>
                  <div className="rounded-lg p-4 ">
                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Designation</label>
                        <input
                          type="text"
                          value={resumeData.otherDetails.designation}
                          onChange={(e) => handleOtherDetailsChange("designation", e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                          placeholder="Enter designation"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">About *</label>
                        <textarea
                          value={resumeData.otherDetails.about}
                          onChange={(e) => handleOtherDetailsChange("about", e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                          placeholder="Tell us about yourself"
                          rows={4}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

            {/* Submit Button */}
            <div className="mt-8 flex justify-center">
              <button
                type="submit"
                disabled={isLoading}
                className="px-6 py-2 bg-[#4E99AD] text-white font-medium rounded-md hover:bg-[#4E99AD] focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        </>
      ) : (
        <div className="text-center py-8 text-gray-500">
          No resume sections are enabled. Please contact administrator to enable resume sections.
        </div>
      )}
    </div>
  );
};

export default ResumeDetails;
