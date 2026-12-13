"use client"
import type * as React from "react"
import { useState } from "react"
import { useStaffDocuments, type Document } from "@/shared/components/school-admin/profile/Services/documentsAPI"
import UploadDocumentsDialog from "./uploadDocuments"
import toast from "react-hot-toast"
import { useTranslation } from "react-i18next";

/**
 * DocumentsTable – Clean table layout matching the reference image
 */
const DocumentsTable = () => {
  const { t } = useTranslation();
  const { documents, loading, error, uploadDocument, refetch } = useStaffDocuments()
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const handleOpenDialog = () => {
    setIsDialogOpen(true)
  }

  const handleCloseDialog = () => {
    setIsDialogOpen(false)
  }

  const handleSaveDocument = async (data: { title: string; file: File }) => {
    try {
      const success = await uploadDocument(data.title, data.file)
      if (success) {
        toast.custom((tItem) => (
          <div className="flex items-center gap-2">
            <div className="text-green-500">{t("studentInformation.profileDetail.Document uploaded successfully")}</div>
            <button onClick={() => toast.dismiss(tItem.id)} className="ml-auto text-gray-500">×</button>
          </div>
        ))
        await refetch() // Refetch after successful upload
        setIsDialogOpen(false) // Close dialog on success
      } else {
        throw new Error("Upload failed")
      }
    } catch (err: any) {
      toast.custom((tItem) => (
        <div className="flex items-center gap-2">
          <div className="text-red-500">{t("studentInformation.profileDetail.Failed to upload document")}</div>
          <div className="text-gray-500">{err?.message || "Could not upload the file"}</div>
          <button onClick={() => toast.dismiss(tItem.id)} className="ml-auto text-gray-500">×</button>
        </div>
      ))
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 mt-6">
        <div className="w-8 h-8 border-3 border-[#4E99AD] border-t-transparent rounded-full animate-spin"></div>
        <span className="text-sm text-slate-600 font-medium">{t("studentInformation.profileDetail.Loading documents...")}</span>
      </div>
    )
  }

  if (error) {
    return (
      <section className="w-full bg-white p-6">
        <div className="flex items-center justify-center">
          <p className="text-sm text-red-500">{error}</p>
          <button
            onClick={refetch}
            className="ml-2 text-sm text-[#4E99AD] underline"
          >
            {t("studentInformation.profileDetail.Retry")}
          </button>
        </div>
      </section>
    )
  }

  return (
    <>
      <section
        style={
          {
            ["--border-color" as any]: "#E5E7EB",
            ["--header-bg" as any]: "#F9FAFB",
            ["--text-primary" as any]: "#111827",
            ["--text-secondary" as any]: "#6B7280",
            ["--hover-bg" as any]: "#F3F4F6",
          } as React.CSSProperties
        }
        className="w-full bg-white"
        aria-label="Documents Table"
      >
        {/* Header with Upload button */}
        <div className="flex items-center justify-end border-b-2 border-gray-400 px-6 py-3">
          <button
            type="button"
            onClick={handleOpenDialog}
            className="inline-flex items-center gap-2 rounded bg-[#4E99AD] px-2 py-1 text-xs font-medium text-white shadow-sm hover:bg-[#4E99AD]/80 cursor-pointer"
            aria-label={t("studentInformation.profileDetail.Upload Documents")}
          >
            <UploadIcon />
            {t("studentInformation.profileDetail.Upload Documents")}
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[color:var(--border-color)] bg-[color:var(--header-bg)]">
                <th className="px-6 py-3 text-left text-sm font-semibold text-[color:var(--text-primary)]">
                  {t("studentInformation.profileDetail.Title")}
                </th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-[color:var(--text-primary)]">
                  {t("studentInformation.profileDetail.File Name")}
                </th>
                <th className="px-6 py-3 text-right text-sm font-semibold text-[color:var(--text-primary)]">
                  {t("studentInformation.profileDetail.Action")}
                </th>
              </tr>
            </thead>
            <tbody>
              {documents.length > 0 ? (
                documents.map((item: any) => (
                  <TableRow key={item.id} {...item} />
                ))
              ) : (
                <tr>
                  <td colSpan={3} className="px-6 py-4 text-center text-sm text-[color:var(--text-secondary)]">
                    {t("studentInformation.profileDetail.No documents available.")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Dialog */}
      <UploadDocumentsDialog
        isOpen={isDialogOpen}
        onClose={handleCloseDialog}
        onSave={handleSaveDocument} // Pass handleSaveDocument to the dialog
      />
    </>
  )
}

type TableRowProps = Document

function TableRow({ title, attachmentFilename, attachmentUrl, id }: TableRowProps) {
  const { t } = useTranslation();
  const handleDownload = async () => {
    const fileName = attachmentFilename || `${title}-${id}.pdf`
    const downloadUrl = attachmentUrl

    if (!downloadUrl) {
      toast.custom((tItem) => (
        <div className="flex items-center gap-2">
          <div className="text-red-500">{t("studentInformation.profileDetail.Attachment unavailable")}</div>
          <button onClick={() => toast.dismiss(tItem.id)} className="ml-auto text-gray-500">×</button>
        </div>
      ))
      return
    }

    try {
      const apiUrl = `/api/complaints/download?url=${encodeURIComponent(
        downloadUrl
      )}&filename=${encodeURIComponent(fileName)}`

      const res = await fetch(apiUrl)
      if (!res.ok) throw new Error("Failed to fetch file")

      const blob = await res.blob()
      const url = URL.createObjectURL(blob)

      const a = document.createElement("a")
      a.href = url
      a.download = fileName
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)

      toast.custom((tItem) => (
        <div className="flex items-center gap-2">
          <div className="text-green-500">{t("studentInformation.profileDetail.File downloaded successfully")}</div>
          <button onClick={() => toast.dismiss(tItem.id)} className="ml-auto text-gray-500">×</button>
        </div>
      ))
    } catch (err: any) {
      toast.custom((tItem) => (
        <div className="flex items-center gap-2">
          <div className="text-red-500">{t("studentInformation.profileDetail.Download failed")}</div>
          <div className="text-gray-500">{err?.message || "Could not download the file"}</div>
          <button onClick={() => toast.dismiss(tItem.id)} className="ml-auto text-gray-500">×</button>
        </div>
      ))
    }
  }

  return (
    <tr className="border-b border-[color:var(--border-color)] hover:bg-[color:var(--hover-bg)] transition-colors">
      <td className="px-6 py-4 text-sm text-[color:var(--text-primary)]">
        {title}
      </td>
      <td className="px-6 py-4 text-sm text-[color:var(--text-secondary)]">
        {attachmentFilename || "No file name"}
      </td>
      <td className="px-6 py-4 text-right">
        <button
          type="button"
          onClick={handleDownload}
          disabled={!attachmentUrl}
          className="inline-flex h-8 w-8 items-center justify-center rounded text-[color:var(--text-secondary)] hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label={t("studentInformation.profileDetail.Download")}
          title={t("studentInformation.profileDetail.Download")}
        >
          <DownloadIcon />
        </button>
      </td>
    </tr>
  )
}

// Icons
function UploadIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 15V3m0 0l-4 4m4-4l4 4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2 17l.621 2.485A2 2 0 0 0 4.561 21h14.878a2 2 0 0 0 1.94-1.515L22 17"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function DownloadIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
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

export default DocumentsTable