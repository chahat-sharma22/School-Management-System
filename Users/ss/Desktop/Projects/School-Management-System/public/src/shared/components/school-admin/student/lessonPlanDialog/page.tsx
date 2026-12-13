"use client";

import React, { useState, useRef, useEffect } from 'react';
import { X, Printer, Send, Loader2, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import Toast from '@/components/ui/Toast';
import {
  createLessonPlanComment,
  fetchLessonPlanComments,
  deleteLessonPlanComment,
  LessonPlanComment
} from "@/shared/services/student/lesson-plan/page";

// Import the same ConfirmModal used in AssignClassTeacherPage
import ConfirmModal from "@/components/ui/ConfirmModal";

interface LessonPlanData {
  id: number;
  class: string;
  subject: string;
  date: string;
  time_from: string;
  time_to: string;
  lesson: string;
  topic: string;
  subTopic: string;
  generalObjectives?: string;
  teachingMethod?: string;
  previousKnowledge?: string;
  comprehensiveQuestions?: string;
  presentation?: string;
}

interface LessonPlanDialogProps {
  isOpen: boolean;
  onClose: () => void;
  data: LessonPlanData;
}

const formatCommentDate = (dateInput: any): string => {
  let date: Date;

  if (dateInput && typeof dateInput === 'object' && dateInput.__class__ === 'datetime') {
    const d = dateInput;
    date = new Date(Date.UTC(
      d.year,
      d.month - 1,
      d.day,
      d.hour,
      d.minute,
      d.second,
      Math.floor(d.microsecond / 1000)
    ));
  }
  else if (typeof dateInput === 'string') {
    date = new Date(dateInput);
  }
  else {
    return ('lessonPlan.comments.justNow');
  }

  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).replace(',', ' |');
};

export default function LessonPlanDialog({
  isOpen,
  onClose,
  data,
}: LessonPlanDialogProps) {
  const { t } = useTranslation();
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState<LessonPlanComment[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingComments, setFetchingComments] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  
  // Delete modal states (same pattern as AssignClassTeacherPage)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [commentToDelete, setCommentToDelete] = useState<number | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const currentUserId = Number(localStorage.getItem("userId"));
  const currentUserName = localStorage.getItem("userName") || t('lessonPlan.comments.you');

  useEffect(() => {
    if (isOpen && data.id) {
      loadComments();
    }
  }, [isOpen, data.id]);

  const loadComments = async () => {
    setFetchingComments(true);
    try {
      const fetched = await fetchLessonPlanComments(data.id);
      setComments(fetched);
    } catch (err) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t('lessonPlan.comments.errors.loadFailed')}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setFetchingComments(false);
    }
  };

  const handleCommentSubmit = async () => {
    if (!comment.trim()) return;

    const text = comment.trim();
    setComment('');
    setLoading(true);

    try {
      await createLessonPlanComment(data.id, text);
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t('lessonPlan.comments.sentSuccess')}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      await loadComments();
    } catch (err: any) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t('lessonPlan.comments.errors.sendFailed')}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  // Open delete confirmation modal
  const openDeleteModal = (commentId: number) => {
    setCommentToDelete(commentId);
    setDeleteModalOpen(true);
  };

  // Confirm deletion
  const confirmDelete = async () => {
    if (commentToDelete === null) return;

    setDeletingId(commentToDelete);
    try {
      const success = await deleteLessonPlanComment(commentToDelete, data.id);
      if (success == null) {
        toast.custom((tItem) => (
          <Toast
            type="success"
            message={t('lessonPlan.comments.deletedSuccess')}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
        setComments(prev => prev.filter(c => c.id !== commentToDelete));
      } else {
        toast.error(t('lessonPlan.comments.errors.deleteFailed'));
        await loadComments();
      }
    } catch (err) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t('lessonPlan.comments.errors.deleteFailed')}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      await loadComments();
    } finally {
      setDeletingId(null);
      setDeleteModalOpen(false);
      setCommentToDelete(null);
    }
  };

  const handlePrint = () => {
    const schoolName = localStorage.getItem('schoolName') || t('lessonPlan.print.schoolFallback');

    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${t('lessonPlan.print.title')} - ${schoolName}</title>
          <meta charset="utf-8">
          <style>
            body { margin: 20px; font-family: Arial, sans-serif; font-size: 12px; color: #000; }
            .print-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 2px solid #000; padding-bottom: 10px; }
            .school-name { font-size: 18px; font-weight: bold; }
            .print-title { font-size: 16px; font-weight: bold; text-align: center; flex: 1; }
            .lesson-plan-table { width: 100%; border-collapse: collapse; margin-bottom: 15px; }
            .lesson-plan-table th, .lesson-plan-table td { border: 1px solid #000; padding: 8px; text-align: left; vertical-align: top; }
            .lesson-plan-table th { background-color: #f5f5f5; font-weight: bold; width: 25%; }
            .content-segment { margin-bottom: 20px; page-break-inside: avoid; }
            .content-segment h3 { font-weight: bold; margin-bottom: 5px; border-bottom: 1px solid #000; padding-bottom: 3px; }
            .content-segment p { margin: 0; line-height: 1.5; }
          </style>
        </head>
        <body>
          <div class="print-header">
            <div class="print-title">${t('lessonPlan.print.lessonPlanTitle')}</div>
            <div class="school-name">${schoolName}</div>
          </div>
          
          <table class="lesson-plan-table">
            <tr><th>${t('lessonPlan.fields.class')}</th><td>${data.class || '-'}</td></tr>
            <tr><th>${t('lessonPlan.fields.subject')}</th><td>${data.subject || '-'}</td></tr>
            <tr><th>${t('lessonPlan.fields.dateTime')}</th><td>${data.date} | ${data.time_from} to ${data.time_to}</td></tr>
            <tr><th>${t('lessonPlan.fields.lesson')}</th><td>${data.lesson || '-'}</td></tr>
            <tr><th>${t('lessonPlan.fields.topic')}</th><td>${data.topic || '-'}</td></tr>
            <tr><th>${t('lessonPlan.fields.subTopic')}</th><td>${data.subTopic || '-'}</td></tr>
          </table>

          ${data.generalObjectives ? `<div class="content-segment"><h3>${t('lessonPlan.fields.generalObjectives')}</h3><p>${data.generalObjectives.replace(/\n/g, '<br>')}</p></div>` : ''}
          ${data.teachingMethod ? `<div class="content-segment"><h3>${t('lessonPlan.fields.teachingMethod')}</h3><p>${data.teachingMethod.replace(/\n/g, '<br>')}</p></div>` : ''}
          ${data.previousKnowledge ? `<div class="content-segment"><h3>${t('lessonPlan.fields.previousKnowledge')}</h3><p>${data.previousKnowledge.replace(/\n/g, '<br>')}</p></div>` : ''}
          ${data.comprehensiveQuestions ? `<div class="content-segment"><h3>${t('lessonPlan.fields.comprehensiveQuestions')}</h3><p>${data.comprehensiveQuestions.replace(/\n/g, '<br>')}</p></div>` : ''}
          ${data.presentation ? `<div class="content-segment"><h3>${t('lessonPlan.fields.presentation')}</h3><p>${data.presentation.replace(/\n/g, '<br>')}</p></div>` : ''}
        </body>
      </html>
    `;

    let iframe = iframeRef.current;
    if (!iframe) {
      iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);
    }

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(printContent);
      doc.close();
      iframe.onload = () => {
        try {
          iframe?.contentWindow?.focus();
          iframe?.contentWindow?.print();
        } catch (e) {
          console.error('Print failed', e);
        }
      };
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <iframe ref={iframeRef} title="print-frame" />

      <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-3 z-50">
        <div className="bg-white rounded-lg shadow-2xl w-full max-w-8xl h-[80vh] flex flex-col text-sm">
          {/* Header */}
          <header className="flex items-center justify-between border-b px-5 py-3 bg-white sticky top-0 z-10">
            <h1 className="text-lg font-bold text-gray-900">
              {t('lessonPlan.dialog.titleDetailed')}
            </h1>
            <div className="flex gap-2">
              <button
                onClick={handlePrint}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
                title={t('common.print')}
                aria-label={t('common.print')}
              >
                <Printer size={18} />
              </button>
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
                title={t('common.close')}
                aria-label={t('common.close')}
              >
                <X size={18} />
              </button>
            </div>
          </header>

          <div className="flex-1 flex overflow-hidden">
            {/* Main content */}
            <section ref={scrollRef} className="flex-1 p-6 overflow-y-auto bg-white space-y-5">
              {/* ... existing content ... */}
              <div className="grid grid-cols-2 gap-x-12 gap-y-3 text-sm">
                {[
                  [t('lessonPlan.fields.class'), data.class],
                  [t('lessonPlan.fields.subject'), data.subject],
                  [t('lessonPlan.fields.dateTime'), `${data.time_from} to ${data.time_to}`],
                  [t('lessonPlan.fields.lesson'), data.lesson],
                  [t('lessonPlan.fields.topic'), data.topic],
                  [t('lessonPlan.fields.subTopic'), data.subTopic],
                ].map(([label, value]) => (
                  <div key={label}>
                    <span className="font-medium text-gray-600">{label}</span>
                    <p className="text-gray-900 mt-1 break-words">{value || '-'}</p>
                  </div>
                ))}
              </div>

              <hr className="border-gray-300" />

              {[
                [t('lessonPlan.fields.generalObjectives'), data.generalObjectives],
                [t('lessonPlan.fields.teachingMethod'), data.teachingMethod],
                [t('lessonPlan.fields.previousKnowledge'), data.previousKnowledge],
                [t('lessonPlan.fields.comprehensiveQuestions'), data.comprehensiveQuestions],
                [t('lessonPlan.fields.presentation'), data.presentation],
              ].map(([title, text]) => text && (
                <div key={title}>
                  <h3 className="font-bold text-gray-800 mb-2">{title}</h3>
                  <p className="text-gray-700 leading-relaxed break-words whitespace-pre-wrap">{text}</p>
                </div>
              ))}
            </section>

            {/* Comments sidebar */}
            <aside className="w-96 bg-gray-50 border-l flex flex-col">
              <div className="p-4 border-b bg-white">
                <h2 className="font-bold text-gray-800 flex items-center gap-2">
                  {t('lessonPlan.comments.title')}
                  {fetchingComments && <Loader2 className="w-4 h-4 animate-spin" />}
                </h2>
              </div>

              <div className="p-4 bg-white border-b">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder={t('lessonPlan.comments.placeholder')}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleCommentSubmit();
                      }
                    }}
                    disabled={loading}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] disabled:opacity-60"
                  />
                  <button
                    onClick={handleCommentSubmit}
                    disabled={loading || !comment.trim()}
                    className="bg-[#4E99AD] hover:bg-[#4E99AD] hover:opacity-90 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    {t('lessonPlan.comments.send')}
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-1">{t('lessonPlan.comments.pressEnterHint')}</p>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {fetchingComments ? (
                  <p className="text-gray-500 text-sm italic">{t('lessonPlan.comments.loading')}</p>
                ) : comments.length === 0 ? (
                  <p className="text-gray-500 text-sm italic">{t('lessonPlan.comments.noComments')}</p>
                ) : (
                  comments.map((c) => {
                    const isCurrentUser = typeof c.commented_by === 'object'
                      ? c.commented_by.id === currentUserId
                      : c.commented_by === currentUserId;

                    const userName = typeof c.commented_by === 'object'
                      ? c.commented_by.name || t('lessonPlan.comments.user')
                      : isCurrentUser ? currentUserName : t('lessonPlan.comments.user');

                    return (
                      <div
                        key={c.id}
                        className={`p-3 rounded-lg text-sm relative group ${isCurrentUser
                          ? 'bg-blue-600 text-white ml-8 shadow-lg'
                          : 'bg-white border border-gray-200 text-gray-800 mr-8 shadow'}`}
                      >
                        <div className="flex justify-between items-start gap-3">
                          <div className="flex-1">
                            <p className="font-semibold text-xs opacity-90">{userName}</p>
                            <p className="mt-2 leading-relaxed">{c.comment}</p>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-xs opacity-70 bg-white/20 px-2 py-0.5 rounded whitespace-nowrap">
                              {formatCommentDate(c.commented_on)}
                            </span>

                            {isCurrentUser && (
                              <button
                                onClick={() => openDeleteModal(c.id)}
                                disabled={deletingId === c.id}
                                className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-white/20 rounded"
                                title={t('lessonPlan.comments.delete')}
                                aria-label={t('lessonPlan.comments.delete')}
                              >
                                {deletingId === c.id ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3 h-3" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </aside>
          </div>
        </div>
      </div>

      {/* Reusable ConfirmModal – same as AssignClassTeacherPage */}
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => {
          setDeleteModalOpen(false);
          setCommentToDelete(null);
        }}
        onConfirm={confirmDelete}
        title={t('lessonPlan.comments.deleteTitle') || t('common.deleteConfirmation')}
        message={t('lessonPlan.comments.deleteMessage') || t('common.deleteConfirmMessage')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
      />
    </>
  );
}