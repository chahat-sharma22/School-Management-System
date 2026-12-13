/* eslint-disable max-len */
"use client";

import React from "react";
import { FormField } from "@/components/forms/FormField";
import { useRouter, useParams } from "next/navigation";
import { useState, useEffect } from "react";
import { PiFolderOpenFill } from "react-icons/pi";
import { createComment, deleteComment, getLessonPlanById } from "@/lib/api/lesson-plan/manage-lesson-plan";
import { Input } from "@/components/ui/Input";
import {
  readLessonNamesByIds,
  fetchLessonByIdDetailed // Add this import
} from "@/lib/api/lesson-plan/lesson";
import { fetchTopicById } from "@/lib/api/lesson-plan/topic";
import { useUrl } from "@/shared/hooks/useUrl";
import { showToast } from "@/shared/core/Toast";
import { useAuth } from "@/lib/context/AuthContext";
import { MdDelete } from "react-icons/md";
import { IconButton } from "@mui/material";
import PopConfirm from "@/shared/core/PopConfirm";
import { useTranslation } from "react-i18next";

interface LessonPlanData {
  id: number;
  class: string;
  subject: string;
  date: string;
  lesson: string;
  topic: string;
  subTopic: string;
  objectives: string;
  teachingMethod: string;
  previousKnowledge: string;
  comprehensiveQuestions: string;
  presentation: string;
  timeFrom: string;
  timeTo: string;
  lessonId: number;
  topicId: number;
  classId?: number;
  sectionId?: number;
  subjectId: number;
  comments: {
    comment: string;
    comment_id: number;
    commented_by: string;
    commented_on: string;
    commented_by_id: number;
  }[];
}

export default function ViewLessonPlan(): React.ReactNode {
  const { t } = useTranslation();
  const [comment, setComment] = useState("");
  const [lessonPlan, setLessonPlan] = useState<LessonPlanData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const params = useParams();
  const [selectedLessonName, setSelectedLessonName] = useState<string>("—");
  const [selectedTopicName, setSelectedTopicName] = useState<string>("—");
  const [deleteCommentModalOpen, setDeleteCommentModalOpen] = useState<number | null>(null);
  const [deleteCommentLoading, setDeleteCommentLoading] = useState(false);
  const lessonPlanId = params.id;
  const { user } = useAuth();
  const userId = user?.id;
  const { params: urlParams } = useUrl();
  const selectedTeacher = urlParams.selectedTeacher;
  // Helper function to strip HTML tags for display

  const handleSendComment = async (comment: string): Promise<void> => {
    await createComment(Number(lessonPlanId), comment);
    await fetchLessonPlan();
  };

  const handleDeleteComment = async (commentId: number): Promise<void> => {
    setDeleteCommentLoading(true);
    await deleteComment(commentId);
    await fetchLessonPlan();
    setDeleteCommentModalOpen(null);
    setDeleteCommentLoading(false);
  };

  const stripHtmlTags = (html: string): string => {
    if (!html) return "—";
    // Create a temporary div element to parse HTML
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = html;
    return tempDiv.textContent || tempDiv.innerText || "—";
  };

  // Helper function to render HTML content safely
  const renderHtmlContent = (html: string): React.ReactNode => {
    if (!html || html === "—") return "—";
    return <div dangerouslySetInnerHTML={{ __html: html }} />;
  };

  // Main useEffect to fetch lesson plan data
  const fetchLessonPlan = async (): Promise<void> => {
    if (!lessonPlanId) {
      setError(
        "Lesson Plan ID is missing from the route parameters. Please ensure you're accessing this page via the correct route."
      );
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await getLessonPlanById(Number(lessonPlanId));

      if (response && response.id) {
        // Format date and time for display
        const displayDateTime =
          response.date && response.time_from && response.time_to
            ? `${response.date} (${response.time_from} - ${response.time_to})`
            : response.date || "—";

        // Format class as "class_name - section_name"
        const displayClass =
          response.class_name && response.section_name
            ? `${response.class_name} - ${response.section_name}`
            : response.class_name || "—";

        setLessonPlan({
          id: response.id,
          comments: response?.comments || [],
          class: displayClass,
          subject: response.subject_name || "—",
          date: displayDateTime,
          lesson: response.lesson_name || "—",
          topic: response.topic_name || "—",
          subTopic: response.sub_topic || "—",
          objectives: response.general_objectives || "—",
          teachingMethod: response.teaching_method || "—",
          previousKnowledge: response.previous_knowledge || "—",
          comprehensiveQuestions: response.comprehensive_questions || "—",
          presentation: response.presentation || "—", // Keep HTML format
          timeFrom: response.time_from || "—",
          timeTo: response.time_to || "—",
          lessonId: response.lesson,
          topicId: response.topic,
          classId: (response as any).class_id || 0,
          sectionId: (response as any).section_id || 0,
          subjectId: response.subject_id || 0
        });
      } else {
        setError("Failed to fetch lesson plan details - no valid data found");
      }
    } catch (err) {
      setError("Error fetching lesson plan: " + (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLessonPlan();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonPlanId]);

  // Second useEffect to fetch individual lesson and topic names with better error handling
  useEffect(() => {
    if (!lessonPlan) return;

    // Fetch correct lesson name with multiple fallback strategies
    if (lessonPlan.lessonId) {
      readLessonNamesByIds([lessonPlan.lessonId])
        .then((res) => {
          if (Array.isArray(res) && res.length > 0) {
            setSelectedLessonName(res[0].name);
          } else {
            throw new Error("No lesson names returned");
          }
        })
        .catch(() => {
          fetchLessonByIdDetailed(lessonPlan.lessonId)
            .then((detailedRes) => {
              if (detailedRes?.name) {
                setSelectedLessonName(detailedRes.name);
              } else if (
                detailedRes?.lesson_names &&
                Array.isArray(detailedRes.lesson_names) &&
                detailedRes.lesson_names.length > 0
              ) {
                // If it has lesson_names array, use the first one
                const firstName = detailedRes.lesson_names[0]?.name || "—";
                setSelectedLessonName(firstName);
              } else {
                throw new Error("No lesson data in detailed response");
              }
            })
            .catch(() => {
              const fallbackName = lessonPlan.lesson;
              if (fallbackName && fallbackName !== "—") {
                // Extract first lesson name if it's concatenated
                const firstLessonName = fallbackName.split(",")[0].trim();
                setSelectedLessonName(firstLessonName);
              } else {
                setSelectedLessonName("Lesson not found");
              }
            });
        });
    }

    // Fetch correct topic name with better error handling
    if (lessonPlan.topicId) {
      fetchTopicById(lessonPlan.topicId)
        .then((res) => {
          if (res?.name) {
            setSelectedTopicName(res.name);
          } else if (res?.topic_names && Array.isArray(res.topic_names) && res.topic_names.length > 0) {
            // If topic has topic_names array, get the first one
            const firstTopicName = res.topic_names[0].name || "—";
            setSelectedTopicName(firstTopicName);
          } else {
            throw new Error("No topic name found in response");
          }
        })
        .catch(() => {
          const topicNameFromPlan = lessonPlan.topic;
          if (topicNameFromPlan && topicNameFromPlan !== "—") {
            // Extract first topic name if it's concatenated
            const firstTopicName = topicNameFromPlan.split(",")[0].trim();
            setSelectedTopicName(firstTopicName);
          } else {
            setSelectedTopicName("Topic not found");
          }
        });
    }
  }, [lessonPlan]);

  const lessonDetailsFields = [
    { label: t("lessonPlan.manageLessonPlan.Class"), value: lessonPlan?.class || "—" },
    { label: t("lessonPlan.manageLessonPlan.Subject"), value: lessonPlan?.subject || "—" },
    { label: t("lessonPlan.manageLessonPlan.Date"), value: lessonPlan?.date || "—" },
    { label: t("lessonPlan.manageLessonPlan.Lesson"), value: selectedLessonName },
    { label: t("lessonPlan.manageLessonPlan.Topic"), value: selectedTopicName },
    { label: t("lessonPlan.manageLessonPlan.Sub Topic"), value: lessonPlan?.subTopic || "—" }
  ];

  // Updated contentFields with special handling for presentation
  const contentFields = [
    {
      label: t("lessonPlan.manageLessonPlan.Teaching Method"),
      value: lessonPlan?.teachingMethod || "—",
      type: "text"
    },
    {
      label: t("lessonPlan.manageLessonPlan.General Objectives"),
      value: lessonPlan?.objectives || "—",
      type: "text"
    },
    {
      label: t("lessonPlan.manageLessonPlan.Previous Knowledge"),
      value: lessonPlan?.previousKnowledge || "—",
      type: "text"
    },
    {
      label: t("lessonPlan.manageLessonPlan.Comprehensive Questions"),
      value: lessonPlan?.comprehensiveQuestions || "—",
      type: "text"
    },
    {
      label: t("lessonPlan.manageLessonPlan.Presentation"),
      value: lessonPlan?.presentation || "—",
      type: "html" // Mark this as HTML content
    }
  ];

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-red-500 text-lg">{error}</div>
      </div>
    );
  }

  return (
    <div className="relative">
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center z-10 backdrop-blur-[1.6px]">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-[#4E99AD]" />
        </div>
      )}
      <section className="mx-auto rounded-lg bg-white shadow p-6 max-w-screen-2xl w-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-4 mr-4">
              <PiFolderOpenFill size={28} />
            </div>
            <div>
              <h2 className="text-3xl font-semibold text-gray-800">{t("lessonPlan.manageLessonPlan.Lesson Plan Details")}</h2>
              <p className="text-sm text-gray-600 mt-1">{t("lessonPlan.manageLessonPlan.Complete lesson plan information and resources")}</p>
            </div>
          </div>
          <button
            className="flex justify-end items-center bg-[#4E99AD] text-white hover:bg-[#4E99AD] hover:opacity-90 px-6 py-2 rounded-lg shadow transition-colors"
            onClick={() =>
              router.push(
                `/school-admin/lesson-plan/manage-lesson-plan${selectedTeacher ? `?selectedTeacher=${selectedTeacher}&refresh=true` : ""}`
              )
            }
          >
            {t("lessonPlan.manageLessonPlan.Back")}
          </button>
        </div>

        {/* Lesson Details Section */}
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-gray-800 mb-4 border-b border-gray-200 pb-2">{t("lessonPlan.manageLessonPlan.Lesson Details")}</h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {lessonDetailsFields.map((field, index) => (
              <FormField key={index} label={field.label} className="flex-1">
                <Input
                  type="text"
                  value={field.value}
                  readOnly
                  disabled
                  className="flex w-full rounded-md border border-gray-300 bg-gray-50 px-3 py-2 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                />
              </FormField>
            ))}
          </div>
        </div>

        {/* Content Fields Section */}
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-gray-800 mb-4 border-b border-gray-200 pb-2">{t("lessonPlan.manageLessonPlan.Lesson Content")}</h3>
          <div className="space-y-4">
            {contentFields.map((field, index) => (
              <FormField key={index} label={field.label} className="flex-1">
                {field.type === "html" && field.value !== "—" ? (
                  // Render HTML content with proper formatting
                  <div className="flex w-full rounded-md border border-gray-300 bg-gray-50 px-3 py-2 text-sm shadow-sm min-h-[100px] prose prose-sm max-w-none">
                    {renderHtmlContent(field.value)}
                  </div>
                ) : (
                  // Regular textarea for non-HTML content
                  <textarea
                    value={field.type === "html" ? stripHtmlTags(field.value) : field.value}
                    readOnly
                    rows={4}
                    className="flex w-full rounded-md border border-gray-300 bg-gray-50 px-3 py-2 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
                  />
                )}
              </FormField>
            ))}
          </div>
        </div>
      </section>

      {/* Comments section */}
      <section className="mx-auto rounded-lg bg-white shadow mt-6 p-6 max-w-screen-2xl w-full">
        <h3 className="text-xl font-semibold text-gray-800 mb-4 border-b border-gray-200 pb-2">{t("lessonPlan.manageLessonPlan.Comments & Feedback")}</h3>
        <FormField label={t("lessonPlan.manageLessonPlan.Add Comment")} className="flex-1">
          <textarea
            rows={5}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="flex w-full rounded-md border border-gray-300 bg-transparent px-3 py-2 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E99AD] disabled:cursor-not-allowed disabled:opacity-50 resize-none"
            placeholder="Enter your comment or feedback about this lesson plan..."
            maxLength={500}
          />
          <div className="text-xs text-gray-500 mt-1">{comment.length}/500 {t("lessonPlan.manageLessonPlan.characters")}</div>
        </FormField>
        <div className="w-full mt-6 flex justify-between items-center">
          <div className="text-sm text-gray-600">{t("lessonPlan.manageLessonPlan.Your comment will be saved and associated with this lesson plan.")}</div>
          <button
            onClick={async () => {
              if (comment.trim()) {
                await handleSendComment(comment);
                // alert("Comment sent: " + comment);
                setComment("");
              } else {
                showToast("error", t("lessonPlan.manageLessonPlan.Please enter a comment before sending."));
              }
            }}
            disabled={!comment.trim()}
            className="flex items-center bg-[#4E99AD] text-white hover:bg-[#4E99AD] hover:opacity-90 disabled:bg-gray-400 disabled:cursor-not-allowed px-6 py-2 rounded-lg shadow transition-colors"
          >
            {t("lessonPlan.manageLessonPlan.Send Comment")}
          </button>
        </div>

        <div style={{ marginTop: "20px" }}>
          {lessonPlan?.comments?.map((comment) => (
            <div
              key={comment.comment}
              style={{
                display: "flex",
                gap: "16px",
                backgroundColor: "#f0f0f0",
                padding: "12px 16px",
                borderRadius: "10px",
                width: "100%",
                marginTop: "10px"
              }}
            >
              <div
                style={{
                  width: "50px",
                  height: "50px",
                  backgroundColor: "#e5e5e5",
                  aspectRatio: 1,
                  borderRadius: "50%"
                }}
              />
              <div style={{ display: "flex", flexDirection: "column", gap: "4px", width: "100%" }}>
                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    justifyContent: "space-between",
                    alignItems: "center",
                    width: "100%"
                  }}
                >
                  <p style={{ fontWeight: "bold", fontSize: "15px" }}>{comment.commented_by}</p>
                  <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                    <p style={{ fontSize: "14px", color: "#666" }}>{comment.commented_on}</p>
                    {comment.commented_by_id === userId && (
                      <IconButton
                        style={{ fontSize: "14px", color: "#666" }}
                        onClick={() => setDeleteCommentModalOpen(comment.comment_id)}
                      >
                        <MdDelete size={18} />
                      </IconButton>
                    )}
                  </div>
                </div>
                <p style={{ fontSize: "14px" }}>{comment.comment}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
      <PopConfirm
        title={t("lessonPlan.manageLessonPlan.Are you sure you want to delete this comment?")}
        onConfirm={() => handleDeleteComment(deleteCommentModalOpen || 0)}
        onClose={() => setDeleteCommentModalOpen(null)}
        isOpen={Boolean(deleteCommentModalOpen)}
        loading={deleteCommentLoading}
      />
    </div>
  );
}
