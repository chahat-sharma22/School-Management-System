"use client"
import type * as React from "react"
import { useState, useMemo } from "react"
import AddTimelineDialog from "./addTimelineDialog"
import { useTimeline, TimelineEntry } from "@/shared/components/school-admin/profile/Services/timelineAPI" // Adjust path as needed
import DeleteConfirmationModal from "@/components/ui/ConfirmModal"
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

type ExtendedItem = TimelineEntry & {
  formattedDate: string
}

const TimelineTab = () => {
  const { t } = useTranslation();
  const { timelineEntries, loading, error, refetch, createTimelineEntry, updateTimelineEntry, deleteTimelineEntry } = useTimeline()
  const [showDialog, setShowDialog] = useState(false)
  const [editingEntry, setEditingEntry] = useState<TimelineEntry | null>(null)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [timelineToDelete, setTimelineToDelete] = useState<number | null>(null)

  const sortedEntries: ExtendedItem[] = useMemo(() => {
    if (!timelineEntries || timelineEntries.length === 0) return []
    return timelineEntries
      .sort((a: TimelineEntry, b: TimelineEntry) => {
        const dateA = a.timelineDate ? new Date(a.timelineDate).getTime() : 0;
        const dateB = b.timelineDate ? new Date(b.timelineDate).getTime() : 0;
        return dateB - dateA; // Changed to descending for newest first
      })
      .map((entry: TimelineEntry) => {
        const entryDate = entry.timelineDate ? new Date(entry.timelineDate) : new Date();
        const formattedDate = entryDate.toLocaleDateString('en-US', {
          month: '2-digit',
          day: '2-digit',
          year: 'numeric'
        });
        return {
          ...entry,
          formattedDate: isNaN(entryDate.getTime()) ? 'Invalid Date' : formattedDate,
        };
      })
  }, [timelineEntries])

  const handleDownload = async (entry: ExtendedItem) => {
    const fileName = entry.attachmentFilename || `timeline_attachment_${entry.id}`;
    const downloadUrl = entry.attachmentUrl;

    if (!downloadUrl) {
      toast.custom((tItem) => (
        <div className="flex items-center gap-2">
          <div className="text-red-500">{t("studentInformation.profileDetail.Attachment unavailable")}</div>
          <button onClick={() => toast.dismiss(tItem.id)} className="ml-auto text-gray-500">×</button>
        </div>
      ));
      return;
    }

    try {
      const apiUrl = `/api/complaints/download?url=${encodeURIComponent(
        downloadUrl
      )}&filename=${encodeURIComponent(fileName)}`;

      const res = await fetch(apiUrl);
      if (!res.ok) throw new Error(t("studentInformation.profileDetail.Failed to fetch file"));

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      toast.custom((tItem) => (
        <div className="flex items-center gap-2">
          <div className="text-green-500">{t("studentInformation.profileDetail.File downloaded successfully")}</div>
          <button onClick={() => toast.dismiss(tItem.id)} className="ml-auto text-gray-500">×</button>
        </div>
      ));
    } catch (err: any) {
      toast.custom((tItem) => (
        <div className="flex items-center gap-2">
          <div className="text-red-500">{t("studentInformation.profileDetail.Download failed")}</div>
          <div className="text-gray-500">{err?.message || t("studentInformation.profileDetail.Could not download the file")}</div>
          <button onClick={() => toast.dismiss(tItem.id)} className="ml-auto text-gray-500">×</button>
        </div>
      ));
    }
  }

  const handleEdit = (entry: TimelineEntry) => {
    setEditingEntry(entry)
    setShowDialog(true)
  }

  const handleDelete = (entry: TimelineEntry) => {
    setTimelineToDelete(entry.id)
    setIsDeleteModalOpen(true)
  }

  const confirmDelete = async () => {
    if (timelineToDelete) {
      try {
        const success = await deleteTimelineEntry(timelineToDelete)
        if (success) {
          refetch()
        } else {
          alert(t("studentInformation.profileDetail.Failed to delete timeline entry"))
        }
      } catch (err) {
        console.error("Failed to delete timeline entry:", err)
        alert(t("studentInformation.profileDetail.Failed to delete timeline entry"))
      }
    }
    setIsDeleteModalOpen(false)
    setTimelineToDelete(null)
  }

  const handleSubmit = async (title: string, description: string, timelineDate: string, file?: File) => {
    try {
      if (editingEntry) {
        await updateTimelineEntry(editingEntry.id, title, description, timelineDate, file)
        setEditingEntry(null)
      } else {
        await createTimelineEntry(title, description, timelineDate, file)
      }
      await refetch()
      setShowDialog(false)
    } catch (err) {
      console.error("Error saving timeline entry:", err)
      alert("Failed to save timeline entry")
    }
  }

  const handleClose = () => {
    setShowDialog(false)
    setEditingEntry(null)
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 mt-6">
      <div className="w-8 h-8 border-3 border-[#4E99AD] border-t-transparent rounded-full animate-spin"></div>
      <span className="text-sm text-slate-600 font-medium">{t("studentInformation.profileDetail.Loading timelines...")}</span>
    </div>
    )
  }

  if (error) {
    return (
      <section className="relative w-full px-4 py-6 md:px-6" aria-label={t("studentInformation.profileDetail.Timeline")}>
        <div className="text-center py-4 text-red-600">{t("studentInformation.profileDetail.Error:")} {error}</div>
      </section>
    )
  }

  return (
    <>
      <section
        style={
          {
            ["--tl-blue" as any]: "#1378B6",
            ["--tl-title" as any]: "#1E40AF",
            ["--tl-border" as any]: "#D1D5DB",
            ["--tl-muted" as any]: "#F3F4F6",
            ["--tl-ink" as any]: "#1F2937",
          } as React.CSSProperties
        }
        className="relative w-full px-4 py-6 md:px-6"
        aria-label={t("studentInformation.profileDetail.Timeline")}
      >
        <div className="mb-4 flex items-center justify-end">
          <button
            type="button"
            onClick={() => setShowDialog(true)}
            className="rounded-md border border-[color:var(--tl-border)] bg-[#4E99AD] px-3 py-1 text-sm font-medium text-white shadow-sm hover:opacity-95"
            aria-label={t("studentInformation.profileDetail.Add")}
          >
            {t("studentInformation.profileDetail.Add")}
          </button>
        </div>

        {sortedEntries.length === 0 ? (
          <div className="col-span-full text-center py-8 text-gray-500">{t("studentInformation.profileDetail.No timeline entries yet")}.</div>
        ) : (
          <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-x-4">
            {sortedEntries.map((entry, idx) => (
              <Row 
                key={entry.id} 
                entry={entry} 
                isFirst={idx === 0} 
                isLast={idx === sortedEntries.length - 1} 
                onEdit={handleEdit}
                onDelete={handleDelete}
                onDownload={handleDownload}
              />
            ))}

            <div className="relative col-start-1 col-end-2 py-8">
              <div className="pointer-events-none absolute left-[52px] top-0 h-full w-1 rounded bg-[#4E99AD] opacity-70" />
              <div className="absolute left-[44px] top-6 flex h-9 w-9 items-center justify-center rounded-full border border-[color:var(--tl-border)] bg-white text-[color:var(--tl-ink)]/50">
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
                  <circle cx="12" cy="12" r="2" fill="currentColor" />
                </svg>
              </div>
            </div>
            <div className="col-start-2 col-end-3 h-10" />
          </div>
        )}

        {showDialog && (
          <AddTimelineDialog 
            isEdit={!!editingEntry}
            editEntry={editingEntry || undefined}
            onSubmit={handleSubmit}
            onClose={handleClose}
          />
        )}
      </section>

      <DeleteConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("studentInformation.profileDetail.Are you sure?")}
        message={t("studentInformation.profileDetail.This action will delete the timeline entry. You won’t be able to revert this!")}
        confirmLabel={t("studentInformation.profileDetail.Yes, delete it")}
        cancelLabel={t("studentInformation.profileDetail.Cancel")}
        type="delete"
      />
    </>
  )
}

function Row({ 
  entry, 
  isFirst, 
  isLast, 
  onEdit,
  onDelete,
  onDownload
}: { 
  entry: ExtendedItem; 
  isFirst: boolean; 
  isLast: boolean; 
  onEdit: (entry: TimelineEntry) => void;
  onDelete: (entry: TimelineEntry) => void;
  onDownload: (entry: ExtendedItem) => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <div className="relative col-start-1 col-end-2 py-8">
        <div className="pointer-events-none absolute left-[52px] top-0 h-full w-1 rounded bg-[#4E99AD]" />

        <div
          className="absolute left-0 top-0 rounded-md bg-[#4E99AD] px-2.5 py-1 text-xs font-semibold leading-none text-white shadow-sm"
          style={{ boxShadow: "inset 0 -1px 0 rgba(0,0,0,0.1)" }}
          aria-label={`Date ${entry.formattedDate}`}
        >
          {entry.formattedDate}
        </div>

        <div className="absolute left-[40px] top-7 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#4E99AD] text-white shadow">
          <DocIcon />
        </div>
      </div>

      <article
        className="col-start-2 col-end-3 mb-8 w-full rounded-md border border-[color:var(--tl-border)] bg-white shadow-sm"
        role="group"
        aria-labelledby={`tl-${entry.title.replace(/\s+/g, "-").toLowerCase()}`}
      >
        <header className="flex items-center justify-between rounded-t-md border-b border-[color:var(--tl-border)] bg-[color:var(--tl-muted)] px-4 py-3">
          <h3
            id={`tl-${entry.title.replace(/\s+/g, "-").toLowerCase()}`}
            className="text-lg font-semibold leading-none text-[color:var(--tl-title)]"
          >
            {entry.title}
          </h3>
          <div className="flex items-center gap-4 text-[color:var(--tl-ink)]/75">
            {entry.attachmentUrl && (
              <IconButton label= {t("studentInformation.profileDetail.Download")}onClick={() => onDownload(entry)}>
                <DownloadIcon />
              </IconButton>
            )}
            <IconButton label={t("studentInformation.profileDetail.Edit")} onClick={() => onEdit(entry)}>
              <RiEdit2Fill className="h-4 w-4" />
            </IconButton>
            <IconButton label={t("studentInformation.profileDetail.Delete")} onClick={() => onDelete(entry)}>
              <RiDeleteBin5Fill className="h-4 w-4" />
            </IconButton>
          </div>
        </header>

        <div className="rounded-b-md bg-[color:var(--tl-muted)] px-4 py-4 text-sm text-[color:var(--tl-ink)]">
          {entry.description}
        </div>
      </article>
    </>
  )
}

function IconButton({
  children,
  label,
  onClick,
}: {
  children: React.ReactNode
  label: string
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-6 w-6 items-center justify-center rounded text-[color:var(--tl-ink)] hover:text-[color:var(--tl-ink)] cursor-pointer hover:bg-gray-100"
      aria-label={label}
      title={label}
    >
      {children}
    </button>
  )
}

function DocIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" stroke="currentColor" strokeWidth="2" />
      <path d="M14 3v6h6" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}
function DownloadIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3v12m0 0l4-4m-4 4l-4-4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M20 21H4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export default TimelineTab