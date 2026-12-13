// AddTimelineDialog.tsx
"use client"
import type * as React from "react"
import { useState, useEffect } from "react"
import { TimelineEntry } from "@/shared/components/school-admin/profile/Services/timelineAPI"
import { useTranslation } from "react-i18next";

type Props = {
  isEdit?: boolean
  editEntry?: TimelineEntry
  onSubmit: (title: string, description: string, timelineDate: string, file?: File) => Promise<void>
  onClose: () => void
}

/**
 * AddTimelineDialog – Modal dialog for adding or editing a timeline item.
 */
const AddTimelineDialog = ({ 
  isEdit = false,
  editEntry,
  onSubmit,
  onClose 
}: Props) => {
  const { t } = useTranslation();
  const [title, setTitle] = useState("")
  const [date, setDate] = useState("10/15/2025")
  const [description, setDescription] = useState("")
  const [visible, setVisible] = useState(true)
  const [file, setFile] = useState<File | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const defaultDate = "10/15/2025"

  const parseDateToISO = (dateStr: string): string => {
    const parts = dateStr.split('/')
    if (parts.length !== 3) {
      throw new Error(t("studentInformation.profileDetail.Invalid date format. Please use MM/DD/YYYY."))
    }
    const [month, day, year] = parts.map(p => parseInt(p, 10))
    if (isNaN(month) || isNaN(day) || isNaN(year) || month < 1 || month > 12 || day < 1 || day > 31) {
      throw new Error(t("studentInformation.profileDetail.Invalid date values."))
    }
    return `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`
  }

  const formatISOToMMDD = (isoDate: string): string => {
    const d = new Date(isoDate)
    if (isNaN(d.getTime())) return defaultDate
    const month = (d.getMonth() + 1).toString().padStart(2, '0')
    const day = d.getDate().toString().padStart(2, '0')
    const year = d.getFullYear()
    return `${month}/${day}/${year}`
  }

  useEffect(() => {
    if (isEdit && editEntry) {
      setTitle(editEntry.title || "")
      setDate(editEntry.timelineDate ? formatISOToMMDD(editEntry.timelineDate) : defaultDate)
      setDescription(editEntry.description || "")
      setFile(null)
    } else {
      setTitle("")
      setDate(defaultDate)
      setDescription("")
      setFile(null)
    }
    setVisible(true)
  }, [isEdit, editEntry])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !date.trim()) {
      alert(t("studentInformation.profileDetail.Title and Date are required."))
      return
    }

    try {
      const timelineDate = parseDateToISO(date)
      setIsLoading(true)
      await onSubmit(title.trim(), description.trim(), timelineDate, file || undefined)
    } catch (error) {
      alert(`Error: ${(error as Error).message}`)
    } finally {
      setIsLoading(false)
    }
  }

  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const droppedFile = e.dataTransfer.files[0]
    if (droppedFile && (
      droppedFile.type.startsWith('application/') || 
      droppedFile.type.startsWith('text/') || 
      droppedFile.type.startsWith('image/')
    )) {
      setFile(droppedFile)
    }
  }

  const handleFileClick = (input: HTMLInputElement) => {
    input.click()
  }

  const currentAttachment = file ? file.name : (isEdit && editEntry?.attachmentFilename)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
      <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between rounded-t-lg bg-[#4E99AD] px-6 py-4 text-white">
          <h2 className="text-lg font-semibold">{isEdit ? t("studentInformation.profileDetail.Edit Timeline") : t("studentInformation.profileDetail.Add Timeline")}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-white hover:opacity-75"
            aria-label={t("studentInformation.profileDetail.Close")}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t("studentInformation.profileDetail.Title")} <span className="text-red-700">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
              required
              disabled={isLoading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t("studentInformation.profileDetail.Date")}<span className="text-red-700">*</span>
            </label>
            <input
              type="text"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
              placeholder={t("studentInformation.profileDetail.MM/DD/YYYY")}
              required
              disabled={isLoading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t("studentInformation.profileDetail.Description")}</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
              disabled={isLoading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t("studentInformation.profileDetail.Attach Document")}</label>
            <div
              className={`relative border-2 border-dashed border-gray-300 rounded-md p-6 text-center hover:border-gray-400 transition-colors ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
              onDrop={!isLoading ? handleFileDrop : undefined}
              onDragOver={!isLoading ? (e) => e.preventDefault() : undefined}
            >
              <input
                type="file"
                onChange={!isLoading ? (e) => setFile(e.target.files?.[0] || null) : undefined}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png,.gif,.bmp"
                disabled={isLoading}
              />
              <div className="text-gray-500">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mx-auto mb-2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7,10 12,15 17,10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                {t("studentInformation.profileDetail.Drag and drop a file here or click")}
                {currentAttachment && (
                  <p className={`text-sm mt-2 ${file ? 'text-green-600' : 'text-[#4E99AD]'}`}>
                    {file ? `Selected: ${currentAttachment}` : `Current: ${currentAttachment}`}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="visible"
              checked={visible}
              onChange={(e) => setVisible(e.target.checked)}
              className="h-4 w-4 text-[#4E99AD] focus:ring-[#4E99AD] border-gray-300 rounded"
              disabled={isLoading}
            />
            <label htmlFor="visible" className="ml-2 block text-sm text-gray-700">
              {t("studentInformation.profileDetail.Visible to this person")}
            </label>
          </div>

          <div className="flex justify-end pt-4">
            <button
              type="submit"
              disabled={isLoading}
              className={`px-6 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD] inline-flex items-center ${isLoading ? 'bg-gray-400 cursor-not-allowed text-gray-700' : 'bg-[#4E99AD] hover:bg-[#4E99AD]/80 text-white'}`}
            >
              {isLoading && (
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              )}
              {isLoading ? (isEdit ? t("studentInformation.profileDetail.Updating...") : t("studentInformation.profileDetail.Saving...")) : (isEdit ? t("studentInformation.profileDetail.Update") : t("studentInformation.profileDetail.Save"))}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default AddTimelineDialog