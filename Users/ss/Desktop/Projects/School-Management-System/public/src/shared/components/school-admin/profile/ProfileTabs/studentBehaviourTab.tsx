'use client';

import React, { useState, useEffect } from 'react';
import { MessageCircle } from 'lucide-react';
import { CommentsDialog } from '@/shared/components/school-admin/profile/ProfileTabs/messagesDialog';
import { useStudentIncidents, IncidentEntry, BehaviourPoint } from '@/shared/components/school-admin/profile/Services/studentBehaviour';
import { Comment } from '@/shared/components/school-admin/profile/Services/studentBehaviour';
import { useTranslation } from "react-i18next";

interface BehaviourEntry {
  title: string;
  point: number;
  date: string;
  description: string;
  assignedBy: string;
  id: string;
}

const StudentBehaviourTab: React.FC = () => {
  const { t } = useTranslation();
  const { incidentData, loading, error, refetch, fetchCommentsForIncident, addCommentToIncident } = useStudentIncidents();
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const [selectedComments, setSelectedComments] = useState<Comment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);

  // Transform incident data to BehaviourEntry format
  const behaviourEntries: BehaviourEntry[] = incidentData.flatMap((incident: IncidentEntry) =>
    incident.behaviourPoints.map((bp: BehaviourPoint) => ({
      id: `${incident.id}-${bp.id}`, // Unique ID combining incident and behaviour point IDs
      title: bp.incidentType,
      point: bp.pointsAssigned,
      date: incident.date,
      description: incident.description,
      assignedBy: bp.assignedBy,
    }))
  );

  const isNegativePoint = (point: number) => point < 0;

  const selectedEntry = behaviourEntries.find((entry) => entry.id === selectedEntryId);

  // Parse incidentId from selectedEntryId
  const incidentId = selectedEntryId ? parseInt(selectedEntryId.split('-')[0]) : null;

  // Fetch comments when comment icon is clicked
  const handleFetchComments = async (incidentId: number) => {
    setCommentsLoading(true);
    try {
      const comments = await fetchCommentsForIncident(incidentId);
      setSelectedComments(comments);
    } catch (err) {
      console.error('Error fetching comments:', err);
      setSelectedComments([]);
    } finally {
      setCommentsLoading(false);
    }
  };

  // Handle comment icon click
  const handleCommentClick = async (entryId: string) => {
    setSelectedEntryId(entryId);
    const incidentId = parseInt(entryId.split('-')[0]);
    await handleFetchComments(incidentId);
  };

  if (loading) {
    return <div className="flex flex-col items-center justify-center gap-3 mt-6">
      <div className="w-8 h-8 border-3 border-[#4E99AD] border-t-transparent rounded-full animate-spin"></div>
      <span className="text-sm text-slate-600 font-medium">{t("studentInformation.profileDetail.Loading Behaviour records...")}</span>
    </div>;
  }

  if (error) {
    return (
      <div className="w-full bg-white p-4">
        <p className="text-red-600">{error}</p>
        <button onClick={refetch} className="text-[#4E99AD] hover:underline">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="w-full bg-white p-4">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-300">
              <th className="text-left px-2 py-2 font-semibold text-gray-900 text-xs">{t("studentInformation.profileDetail.Title")}</th>
              <th className="text-left px-2 py-2 font-semibold text-gray-900 text-xs">{t("studentInformation.profileDetail.Points")}</th>
              <th className="text-left px-2 py-2 font-semibold text-gray-900 text-xs">{t("studentInformation.profileDetail.Date")}</th>
              <th className="text-left px-2 py-2 font-semibold text-gray-900 text-xs">{t("studentInformation.profileDetail.Description")}</th>
              <th className="text-left px-2 py-2 font-semibold text-gray-900 text-xs">{t("studentInformation.profileDetail.Assign By")}</th>
              <th className="text-left px-2 py-2 font-semibold text-gray-900 text-xs">{t("studentInformation.profileDetail.Action")}</th>
            </tr>
          </thead>
          <tbody>
            {behaviourEntries.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="text-center py-4 text-gray-500 text-sm"
                >
                  {t("studentInformation.profileDetail.No Data in Student Behaviour")}
                </td>
              </tr>
            ) : (behaviourEntries.map((entry) => (
              <tr
                key={entry.id}
                className={`border-b border-gray-200 ${isNegativePoint(entry.point) ? 'bg-red-100' : 'bg-white'
                  } hover:bg-opacity-80 transition-colors`}
              >
                <td className="px-2 py-2 text-gray-900 font-medium text-xs">{entry.title}</td>
                <td className={`px-2 py-2 font-semibold text-xs ${isNegativePoint(entry.point) ? 'text-red-600' : 'text-gray-900'}`}>
                  {entry.point}
                </td>
                <td className="px-2 py-2 text-gray-700 text-xs">{entry.date}</td>
                <td className="px-2 py-2 text-gray-700 text-xs max-w-xs truncate">{entry.description}</td>
                <td className="px-2 py-2 text-gray-700 text-xs">{entry.assignedBy}</td>
                <td className="px-2 py-2">
                  <button
                    onClick={() => handleCommentClick(entry.id)}
                    className="text-gray-600 hover:text-gray-900 transition-colors p-1"
                    title={t("studentInformation.profileDetail.Add comment")}
                  >
                    <MessageCircle size={16} />
                  </button>
                </td>
              </tr>
            )))}
          </tbody>
        </table>
      </div>

      {selectedEntryId && (
        <CommentsDialog
          isOpen={!!selectedEntryId}
          onClose={() => {
            setSelectedEntryId(null);
            setSelectedComments([]);
          }}
          entryId={selectedEntryId}
          title={t("studentInformation.profileDetail.Comments for {{title}}", { title: selectedEntry?.title })}
          comments={selectedComments.map((c) => ({
            id: c.id.toString(),
            author: c.commentedBy,
            role: c.commentedByRole,
            avatar: c.avatar || "/placeholder-avatar.png",
            text: c.commentText,
            timestamp: c.timestamp || "Unknown",
          }))}
          onAddComment={(text) => addCommentToIncident(incidentId!, text)}
          loading={commentsLoading}
        />
      )}
    </div>
  );
};

export default StudentBehaviourTab;