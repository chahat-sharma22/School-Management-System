"use client";

import React, { useState, useEffect } from "react";
import type { SubmitHandler } from "react-hook-form";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { X } from "lucide-react";
import { CgSoftwareDownload } from "react-icons/cg";
import { FaFilePdf } from "react-icons/fa";
import { MdOutlineHorizontalRule, MdShare } from "react-icons/md";
import Link from "next/link";
import { RiContactsBookUploadLine, RiContactsBookUploadFill, RiDeleteBin6Line, RiEarthLine } from "react-icons/ri";
import { yupResolver } from "@hookform/resolvers/yup";
import Image from "next/image";
import * as yup from "yup";
import { FormField } from "@/components/forms/FormField";
import FormInput from "@/shared/core/FormInput";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { Input } from "@/components/ui/Input";
import Stack from "@/components/ui/Stack";
import Toast from "@/components/ui/Toast";
import { listContentTypes } from "@/lib/api/download-center/content-type";
import {
  createContent,
  listContents,
  deleteContent,
  fetchContentCount,
  generateUrl
} from "@/lib/api/download-center/upload-share-content";
import ShareModal from "./ShareContent";
import { useTranslation } from "react-i18next";

type UploadFormValues = {
  contentType: string;
  file?: FileList | null;
  youtubeURL?: string;
  thumbnail?: FileList | null;
};

type UploadedItem = {
  id: string;
  name: string;
  type: "file" | "link";
  url?: string;
  uploadedBy: string;
  uploadedDate: string;
  attachment_url?: string;
  attachment_filename?: string;
  thumbnail_url?: string;
  thumbnail_filename?: string;
  video_file_url?: string;
  extension?: string;
};

interface ContentItem {
  id: number;
  content_type: number;
  attachment_filename?: string;
  file_type?: string;
  file_size?: number;
  uploaded_by?: string;
  upload_date: any;
  video_url?: string;
  title?: string;
  attachment_url?: string;
  thumbnail_url?: string;
  video_file_filename?: string;
}

interface ShareFormData {
  title: string;
  shareDate: string;
  validUpto: string;
  description: string;
  sendTo: "group" | "class" | "individual";
  recipients: string[];
  contentId: number[];
}

interface GenerateUrlFormData {
  title: string;
  contentIds: number[];
  shareDate: string;
  validUpto: string;
}

interface ContentListResponse {
  result: ContentItem[];
  count: number;
}

const schema: yup.ObjectSchema<UploadFormValues> = yup.object({
  contentType: yup.string().required("Content type is required"),
  file: yup.mixed<FileList>().nullable().optional(),
  youtubeURL: yup.string().optional(),
  thumbnail: yup.mixed<FileList>().nullable().optional()
});

const generateUrlSchema: yup.ObjectSchema<GenerateUrlFormData> = yup.object({
  title: yup.string().required("Title is required"),
  contentIds: yup.array().of(yup.number().required()).required().default([]),
  shareDate: yup.string().required("Share Date is required"),
  validUpto: yup.string().required("Valid Upto Date is required")
});

const ITEMS_PER_PAGE = 12;

const UploadForm: React.FC = (): React.ReactElement => {
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
    setValue,
    getValues
  } = useForm<UploadFormValues>({
    resolver: yupResolver(schema)
  });

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [uploadedItems, setUploadedItems] = useState<Array<UploadedItem>>([]);
  const [contentTypes, setContentTypes] = useState<Array<{ id: number; name: string; description: string }>>([]);
  const [loadingContentTypes, setLoadingContentTypes] = useState<boolean>(true);
  const [loadingContents, setLoadingContents] = useState<boolean>(true);
  const [currentPage, setCurrentPage] = useState<number>(0);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [search, setSearch] = useState("");
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [generateUrlModalOpen, setGenerateUrlModalOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedShareIds, setSelectedShareIds] = useState<number[]>([]);
  const [selectedDeleteIds, setSelectedDeleteIds] = useState<number[]>([]);
  const [selectedGenerateIds, setSelectedGenerateIds] = useState<number[]>([]);
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);
  const [urlGenerated, setUrlGenerated] = useState<boolean>(false);
  const [viewContentModalOpen, setViewContentModalOpen] = useState(false);
  const [selectedContent, setSelectedContent] = useState<UploadedItem | null>(null);

  const watchedFile = watch("file");
  const watchedYoutubeLink = watch("youtubeURL");
  const watchedThumbnail = watch("thumbnail");

  const hasFile: boolean = !!(watchedFile && watchedFile.length > 0);
  const hasYoutubeLink: boolean = !!(watchedYoutubeLink && watchedYoutubeLink.trim() !== "");

  const isAllowedType = (file: File) => ["application/pdf", "image/png", "image/jpeg"].includes(file.type);

  const showYoutubeField = !hasFile || (hasFile && isAllowedType(watchedFile![0]));

  const fileNeedsThumbnail = (file?: FileList | null): boolean => {
    if (!file || file.length === 0) return false;
    return !isAllowedType(file[0]);
  };
  const showThumbnailField = hasYoutubeLink || fileNeedsThumbnail(watchedFile);

  const removeFile = (field: "file" | "thumbnail") => {
    setValue(field, null);
  };

  const filteredItems = uploadedItems.filter((item) => item.name.toLowerCase().includes(search.toLowerCase()));

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setCurrentPage(0);
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>, id: string) => {
    e.stopPropagation();
    setSelectedIds((prev) => (e.target.checked ? [...prev, id] : prev.filter((i) => i !== id)));
  };

  const handleShare = (e: React.MouseEvent, item: UploadedItem): void => {
    e.stopPropagation();
    setSelectedShareIds([Number(item.id)]);
    setShareModalOpen(true);
  };

  const handleBulkShare = (e: React.MouseEvent): void => {
    e.stopPropagation();
    if (selectedIds.length > 0) {
      setSelectedShareIds(selectedIds.map(Number));
      setShareModalOpen(true);
    }
  };

  const handleShareSubmit = (shareData: ShareFormData): void => {
    setShareModalOpen(false);
    setSelectedShareIds([]);
    setSelectedIds([]);
  };

  const handleShareModalClose = (): void => {
    setShareModalOpen(false);
    setSelectedShareIds([]);
  };

  const fetchContentTypes = async (): Promise<void> => {
    try {
      setLoadingContentTypes(true);
      const response = await listContentTypes({ offset: 0, limit: 100 });
      if (response?.result) {
        setContentTypes(response.result);
      }
    } catch (error: any) {
      console.error("Error fetching content types:", error);
    } finally {
      setLoadingContentTypes(false);
    }
  };

  const loadContents = async (): Promise<void> => {
    try {
      setLoadingContents(true);
      const countResponse = await fetchContentCount();
      const total = countResponse;
      setTotalCount(total);

      const response = await listContents({
        offset: currentPage * ITEMS_PER_PAGE,
        limit: ITEMS_PER_PAGE
      });

      if (response?.result && Array.isArray(response.result)) {
        const mapped: UploadedItem[] = await Promise.all(
          response.result.map(async (item: ContentItem): Promise<UploadedItem> => {
            let name = "Unknown Content";
            let type: "file" | "link" = "file";
            let thumbnail: string | undefined;
            if (item.attachment_filename) name = item.attachment_filename;
            else if (item.attachment_url) name = extractFilenameFromUrl(item.attachment_url);
            else if (item.video_file_filename) {
              type = "link";
              name = item.video_file_filename;
              thumbnail = item.thumbnail_url;
            } else if (item.video_url) {
              type = "link";
              name = await fetchYouTubeTitle(item.video_url);
              thumbnail =
                item.thumbnail_url ||
                `https://img.youtube.com/vi/${extractYouTubeVideoId(item.video_url)}/maxresdefault.jpg`;
            }

            return {
              id: String(item.id),
              name,
              type,
              url: item.video_url,
              uploadedBy: item.uploaded_by || "Unknown User",
              uploadedDate: parseApiDate(item.upload_date),
              thumbnail_url: thumbnail,
              thumbnail_filename: item.thumbnail_url ? extractFilenameFromUrl(item.thumbnail_url) : undefined,
              attachment_url: item.attachment_url,
              attachment_filename: item.attachment_filename,
              extension: name !== "Unknown Content" ? name.split(".").pop() : undefined
            };
          })
        );
        setUploadedItems(mapped);
      } else {
        setUploadedItems([]);
      }
    } catch (err) {
      console.error("Failed to load contents:", err);
      setUploadedItems([]);
    } finally {
      setLoadingContents(false);
    }
  };

  useEffect(() => {
    fetchContentTypes();
  }, []);

  useEffect(() => {
    loadContents();
  }, [currentPage, t]);

  const formatYouTubeTitle = (title: string): string => {
    const words = title.trim().split(/\s+/);
    if (words.length <= 4) return title;
    return words.slice(0, 4).join(" ") + "....";
  };

  const fetchYouTubeTitle = async (url: string): Promise<string> => {
    try {
      const response = await fetch(`https://www.youtube.com/oembed?url=${url}&format=json`);
      if (!response.ok) throw new Error("Failed to fetch video title");
      const data = await response.json();
      return formatYouTubeTitle(data.title || "YouTube Video");
    } catch (error) {
      console.error("Error fetching YouTube title:", error);
      return "YouTube Video";
    }
  };

  const parseApiDate = (dateObj: any): string => {
    if (!dateObj) return "";
    try {
      const { year, month, day, hour, minute, second } = dateObj;
      const utcDate = new Date(Date.UTC(year, month - 1, day, hour || 0, minute || 0, second || 0));
      return utcDate.toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
      });
    } catch (error) {
      console.warn("Error parsing date:", error);
      return "";
    }
  };

  const extractFilenameFromUrl = (url: string): string => {
    if (!url) return "Unknown File";
    try {
      const urlParts = url.split("/");
      let clean = urlParts[urlParts.length - 1].replace(/^\d{8}_\d{6}_/, "");
      clean = clean.replace(/-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/, "");
      return clean;
    } catch {
      return "Unknown File";
    }
  };

  const extractYouTubeVideoId = (url: string): string => {
    const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/);
    return match ? match[1] : "";
  };

  const fileToBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (): void => resolve(reader.result as string);
      reader.onerror = (error): void => reject(error);
    });

  const onSubmit: SubmitHandler<UploadFormValues> = async (data) => {
    const hasFile = data.file && data.file.length > 0;
    const hasYoutubeLink = data.youtubeURL && data.youtubeURL.trim() !== "";

    if (showThumbnailField && (!data.thumbnail || data.thumbnail.length === 0)) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("uploadContentPage.toast.thumbnailRequired")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      return;
    }

    if (!hasFile && !hasYoutubeLink) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("uploadContentPage.toast.fileOrLinkRequired")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      return;
    }

    if (hasYoutubeLink) {
      const youtubeRegex =
        /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)[^&\n?#]+/;
      if (!youtubeRegex.test(data.youtubeURL!)) {
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("uploadContentPage.toast.invalidYoutube")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
        return;
      }
    }

    setSubmitting(true);

    try {
      let documentUpload: string | undefined;
      let documentFilename: string | undefined;
      let fileSize: number | undefined;
      let fileType: string | undefined;
      let youtubeTitle = "YouTube Video";

      if (hasFile) {
        const file = data.file![0];
        documentUpload = await fileToBase64(file);
        documentFilename = file.name;
        fileSize = file.size;
        fileType = file.type;
      }

      let thumbnailUpload: string | undefined;
      let thumbnailFilename: string | undefined;
      if (hasYoutubeLink || fileNeedsThumbnail(data.file)) {
        if (hasYoutubeLink) youtubeTitle = await fetchYouTubeTitle(data.youtubeURL!);
        if (data.thumbnail && data.thumbnail.length > 0) {
          const thumbFile = data.thumbnail[0];
          thumbnailUpload = await fileToBase64(thumbFile);
          thumbnailFilename = thumbFile.name;
        }
      }

      const response = await createContent({
        contentTypeId: parseInt(data.contentType),
        documentUpload,
        documentFilename,
        fileSize,
        fileType,
        youtubeURL: data.youtubeURL,
        thumbnail_upload: thumbnailUpload,
        thumbnail_filename: thumbnailFilename
      });

      if (response) {
        setCurrentPage(0);
        await loadContents();
        toast.custom((tItem) => (
          <Toast
            type="success"
            message={
              hasFile ? t("uploadContentPage.toast.uploadSuccessFile") : t("uploadContentPage.toast.uploadSuccessLink")
            }
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
        reset();
      }
    } catch (error) {
      console.error("Upload failed:", error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (e: React.MouseEvent, item: UploadedItem): void => {
    e.stopPropagation();
    setSelectedDeleteIds([Number(item.id)]);
    setDeleteModalOpen(true);
  };

  const handleBulkDelete = (e: React.MouseEvent): void => {
    e.stopPropagation();
    if (selectedIds.length > 0) {
      setSelectedDeleteIds(selectedIds.map(Number));
      setDeleteModalOpen(true);
    }
  };

  const handleGenerate = (e: React.MouseEvent, item: UploadedItem): void => {
    e.stopPropagation();
    setSelectedGenerateIds([Number(item.id)]);
    setGenerateUrlModalOpen(true);
  };

  const handleBulkGenerate = (e: React.MouseEvent): void => {
    e.stopPropagation();
    if (selectedIds.length > 0) {
      setSelectedGenerateIds(selectedIds.map(Number));
      setGenerateUrlModalOpen(true);
    }
  };
  const upload_file_size = Number(localStorage.getItem("fileSize"));
  const fileSize = (upload_file_size / 1073741824).toFixed(2);

  const handleDownload = async (item: any) => {
    const fileName =
      item.attachment_filename || item.video_file_filename || item.thumbnail_filename || `postal_dispatch_${item.id}`;
    const downloadUrl = item.attachment_url || item.video_file_url || item.thumbnail_url;

    if (!downloadUrl) {
      toast.custom((tItem) => (
        <Toast
          type="info"
          message={t("uploadContentPage.toast.noAttachment")}
          subText={fileName || "No direct link provided"}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      return;
    }

    try {
      const apiUrl = `/api/complaints/download?url=${encodeURIComponent(
        downloadUrl
      )}&filename=${encodeURIComponent(fileName)}`;

      const res = await fetch(apiUrl);
      if (!res.ok) throw new Error("Failed to fetch file");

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
        <Toast
          type="success"
          message={t("uploadContentPage.toast.downloadSuccess")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } catch (err: any) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("uploadContentPage.toast.downloadError")}
          subText={err?.message || "Could not download the file"}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    }
  };

  const confirmDelete = async (): Promise<void> => {
    if (selectedDeleteIds.length === 0) return;
    try {
      await deleteContent(selectedDeleteIds);
      const selectedItems = uploadedItems.filter((item) => selectedDeleteIds.includes(Number(item.id)));
      const itemName =
        selectedDeleteIds.length === 1 ? selectedItems[0]?.name || "Item" : `${selectedDeleteIds.length} items`;
      setUploadedItems((prev) => prev.filter((item) => !selectedDeleteIds.includes(Number(item.id))));
      setTotalCount((prev) => prev - selectedDeleteIds.length);
      setSelectedIds((prev) => prev.filter((id) => !selectedDeleteIds.includes(Number(id))));
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("uploadContentPage.toast.deleteSuccess")}
          subText={itemName}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } catch (error) {
      console.error("Delete failed:", error);
    } finally {
      setDeleteModalOpen(false);
      setSelectedDeleteIds([]);
    }
  };

  const handlePageChange = (page: number) => {
    if (page >= 0 && page < totalPages) {
      setCurrentPage(page);
    }
  };

  const getShareFileName = () => {
    if (selectedShareIds.length === 0) return "Unknown File";
    const selectedItems = uploadedItems.filter((item) => selectedShareIds.includes(Number(item.id)));
    if (selectedShareIds.length === 1) {
      return selectedItems[0]?.attachment_filename || selectedItems[0]?.name || "Unknown File";
    }
    return `Multiple Files (${selectedShareIds.length})`;
  };

  const {
    register: registerGenerate,
    handleSubmit: handleGenerateSubmit,
    formState: { errors: generateErrors },
    reset: resetGenerate
  } = useForm<GenerateUrlFormData>({
    resolver: yupResolver(generateUrlSchema)
  });

  const onGenerateSubmit: SubmitHandler<GenerateUrlFormData> = async (data) => {
    const selectedItems = uploadedItems.filter((item) => selectedGenerateIds.includes(Number(item.id)));

    try {
      const response = await generateUrl({
        title: data.title,
        shareDate: data.shareDate,
        validUpto: data.validUpto,
        contentIds: selectedGenerateIds
      });
      const baseUrl = window.location.origin;
      const token = encodeURIComponent(response.share_token);
      const customUrl = `${baseUrl}/share/${token}`;
      setGeneratedUrl(customUrl);
      setUrlGenerated(true);
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("uploadContentPage.toast.urlGenerated")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } catch (error) {
      console.error("Generate URL failed:", error);
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("uploadContentPage.toast.urlGenerateError")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    }
  };

  const handleGenerateModalClose = (): void => {
    setGenerateUrlModalOpen(false);
    setSelectedGenerateIds([]);
    setUrlGenerated(false);
    resetGenerate();
  };

  const handleCopyUrl = () => {
    if (generatedUrl) {
      navigator.clipboard.writeText(generatedUrl).then(() => {
        toast.custom((tItem) => (
          <Toast
            type="success"
            message={t("uploadContentPage.toast.urlCopied")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      });
    }
  };

  const handleViewContent = (e: React.MouseEvent, item: UploadedItem) => {
    e.stopPropagation();
    setSelectedContent(item);
    setViewContentModalOpen(true);
  };

  const handleCloseViewContent = () => {
    setViewContentModalOpen(false);
    setSelectedContent(null);
  };

  const renderContent = (item: UploadedItem) => {
    const url = item.attachment_url || item.thumbnail_url || item.video_file_url || item.url;
    if (!url) return <div className="text-gray-500">{t("uploadContentPage.emptyState")}</div>;

    if (item.type === "link" && item.url) {
      const videoId = extractYouTubeVideoId(item.url);
      return (
        <iframe
          width="100%"
          height="400"
          src={`https://www.youtube.com/embed/${videoId}`}
          title={item.name}
          frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="rounded-md"
        />
      );
    } else if (item.extension === "pdf") {
      return <iframe src={url} width="100%" height="600" title={item.name} className="rounded-md" />;
    } else if (["png", "jpeg", "jpg"].includes(item.extension || "")) {
      return <Image src={url} alt={item.name} width={600} height={400} className="object-contain rounded-md" />;
    }
    return <Image src={url} alt={item.name} width={600} height={400} className="object-contain rounded-md" />;
  };

  return (
    <Stack gap={4}>
      <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-[#4E99AD]/10 text-[#4E99AD] w-14 h-14 flex items-center justify-center">
            <RiContactsBookUploadLine size={30} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {t("uploadContentPage.uploadSection.title")}
            </h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
              {t("uploadContentPage.uploadSection.subtitle")}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="max-w-screen-2xl w-full flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-[200px]">
            <FormField label={t("uploadContentPage.uploadSection.form.contentTypeLabel")} required>
              <FormInput
                type="select"
                name="contentType"
                value={getValues("contentType") ?? ""}
                onChange={(val) => setValue("contentType", String(val))}
                placeholder={t("uploadContentPage.uploadSection.form.contentTypePlaceholder")}
                options={contentTypes.map((ct) => ({ value: ct.id.toString(), label: ct.name }))}
                disabled={loadingContentTypes}
                loading={loadingContentTypes}
              />
            </FormField>

            <div className="h-0">
              {errors.contentType && <p className="text-red-500 text-xs">{errors.contentType.message}</p>}
            </div>
          </div>

          {(!hasYoutubeLink || (hasFile && isAllowedType(watchedFile![0]))) && (
            <div className="flex-1 min-w-[200px] relative">
              <FormField label={t("uploadContentPage.uploadSection.form.fileLabel")}>
                <Input
                  type="file"
                  {...register("file")}
                  disabled={hasYoutubeLink}
                  className={hasYoutubeLink ? "opacity-50 cursor-not-allowed" : ""}
                />
              </FormField>
              {hasFile && (
                <button
                  type="button"
                  onClick={() => removeFile("file")}
                  className="absolute top-7 right-1 text-red-500 font-bold"
                  title={t("uploadContentPage.itemActions.delete")}
                >
                  ×
                </button>
              )}
              {errors.file && <p className="text-red-500 text-xs mt-1">{errors.file.message as string}</p>}
            </div>
          )}
          {!showThumbnailField && (
            <div className="flex justify-center items-center text-gray-400 mb-4">
              <span className="flex items-center gap-2 text-sm font-medium">
                <MdOutlineHorizontalRule size={28} />
                {t("uploadContentPage.uploadSection.form.or")}
                <MdOutlineHorizontalRule size={28} />
              </span>
            </div>
          )}

          {showYoutubeField && (
            <div className="flex-1 min-w-[200px] relative">
              <FormField label={t("uploadContentPage.uploadSection.form.youtubeLabel")}>
                <Input
                  type="text"
                  placeholder={t("uploadContentPage.uploadSection.form.youtubePlaceholder")}
                  {...register("youtubeURL")}
                  disabled={hasFile && isAllowedType(watchedFile![0])}
                  className={hasFile && !isAllowedType(watchedFile![0]) ? "opacity-50 cursor-not-allowed" : ""}
                />
              </FormField>
              {errors.youtubeURL && <p className="text-red-500 text-xs mt-1">{errors.youtubeURL.message}</p>}
            </div>
          )}

          {showThumbnailField && (
            <div className="flex-1 min-w-[200px] relative">
              <FormField label={t("uploadContentPage.uploadSection.form.thumbnailLabel")} required>
                <Input type="file" accept="image/*" {...register("thumbnail")} />
              </FormField>
              {watchedThumbnail && watchedThumbnail.length > 0 && (
                <button
                  type="button"
                  onClick={() => removeFile("thumbnail")}
                  className="absolute top-7 right-1 text-red-500 font-bold"
                  title={t("uploadContentPage.itemActions.delete")}
                >
                  ×
                </button>
              )}
              {errors.thumbnail && <p className="text-red-500 text-xs mt-1">{errors.thumbnail.message as string}</p>}
            </div>
          )}

          <div className="flex-none" style={{ paddingBottom: "8px" }}>
            <button
              type="submit"
              disabled={submitting || loadingContentTypes}
              className="px-7 py-1.5 rounded-md bg-[#4E99AD] text-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting
                ? t("uploadContentPage.uploadSection.form.savingButton")
                : t("uploadContentPage.uploadSection.form.saveButton")}
            </button>
          </div>
        </form>
      </section>

      <section className="mx-auto rounded-lg shadow p-4 max-w-screen-2xl w-full bg-white text-black">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 bg-gray bg-opacity-80 px-4 py-0 rounded-md">
            <h3 className="text-6xl font-bold mr-4 bg-gradient-to-r from-gray-200 to-gray-500 bg-opacity-20 text-[#4E99AD] bg-clip-text">
              {totalCount}
            </h3>
            <div className="flex flex-col">
              <p className="text-l">Documents</p>
              <p className="text-m">{fileSize} GB</p>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleBulkShare}
              disabled={selectedIds.length === 0}
              className={`flex items-center gap-1 px-3 py-1 text-sm rounded-md bg-white bg-opacity-20 hover:bg-opacity-30 transition duration-200 border border-gray-200 ${selectedIds.length === 0 ? "opacity-50 cursor-not-allowed" : ""}`}
              title={t("uploadContentPage.bulkActions.share")}
            >
              <span className="text-lg text-[#4E99AD]">
                <MdShare />
              </span>
            </button>
            <button
              onClick={handleBulkGenerate}
              disabled={selectedIds.length === 0}
              className={`flex items-center gap-1 px-3 py-1 text-sm rounded-md bg-white bg-opacity-20 hover:bg-opacity-30 transition duration-200 border border-gray-200 ${selectedIds.length === 0 ? "opacity-50 cursor-not-allowed" : ""}`}
              title={t("uploadContentPage.bulkActions.generate")}
            >
              <span className="text-lg text-[#4E99AD]">
                <RiEarthLine />
              </span>
            </button>
            <button
              onClick={handleBulkDelete}
              disabled={selectedIds.length === 0}
              className={`flex items-center gap-1 px-3 py-1 text-sm rounded-md bg-white bg-opacity-20 hover:bg-opacity-30 transition duration-200 border border-gray-200 ${selectedIds.length === 0 ? "opacity-50 cursor-not-allowed" : ""}`}
              title={t("uploadContentPage.bulkActions.delete")}
            >
              <span className="text-lg text-[#4E99AD]">
                <RiDeleteBin6Line />
              </span>
            </button>
          </div>
        </div>
      </section>

      <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-[#4E99AD]/10 text-[#4E99AD] w-14 h-14 flex items-center justify-center">
            <RiContactsBookUploadFill size={30} />
          </div>

          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {t("uploadContentPage.listSection.title")}
            </h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
              {t("uploadContentPage.listSection.subtitle")}
            </div>
          </div>

          <FormField className="w-64 ml-auto">
            <Input
              placeholder={t("uploadContentPage.listSection.searchPlaceholder")}
              value={search}
              onChange={handleSearchChange}
              className="w-full h-10   placeholder:text-gray-400/60 placeholder:font-normal"
            />
          </FormField>
        </div>

        {loadingContents ? (
          <div className="flex justify-center items-center p-8">
            <div className="text-gray-500">{t("uploadContentPage.loading")}</div>
          </div>
        ) : filteredItems.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
              {filteredItems.map((item: UploadedItem) => (
                <div key={item.id} className="relative">
                  <input
                    type="checkbox"
                    className="absolute top-4 right-2 w-4 h-4 z-10"
                    checked={selectedIds.includes(item.id)}
                    onChange={(e) => handleCheckboxChange(e, item.id)}
                  />
                  <div className="bg-[#4E99AD]/6 gap-4 rounded border-gray-400 max-w-xl hover:bg-gray-100 shadow p-2 cursor-pointer">
                    <div className="flex gap-3">
                      <div className="p-2" onClick={(e) => handleViewContent(e, item)}>
                        {item.type === "file" ? (
                          <div className="flex flex-col items-center justify-center bg-red-600/75 text-white rounded-l w-[50px] h-[50px]">
                            <FaFilePdf size={50} />
                          </div>
                        ) : (
                          <div className="w-[50px] h-[50px] overflow-hidden rounded-l">
                            <Image
                              width={50}
                              height={50}
                              src={item.thumbnail_url || ""}
                              alt="Video thumbnail"
                              className="object-cover w-full h-full"
                            />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0 p-2">
                        <h3 className="text-sm font-medium text-gray-900 truncate mr-4">{item.name}</h3>
                        <p className="text-xs text-gray-500 mt-1">{item.uploadedBy}</p>
                        <p className="text-xs text-gray-400 mt-1">{item.uploadedDate}</p>
                      </div>
                    </div>
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => handleDownload(item)}
                        className="p-1 text-gray-400 hover:text-gray-600"
                        title={t("uploadContentPage.itemActions.download")}
                      >
                        <CgSoftwareDownload />
                      </button>
                      <button
                        onClick={(e) => handleShare(e, item)}
                        className="p-1 text-gray-400 hover:text-[#4E99AD]"
                        title={t("uploadContentPage.itemActions.share")}
                      >
                        <MdShare />
                      </button>
                      <button
                        onClick={(e) => handleGenerate(e, item)}
                        className="p-1 text-gray-400 hover:text-[#4E99AD]"
                        title={t("uploadContentPage.itemActions.generate")}
                      >
                        <RiEarthLine />
                      </button>
                      <button
                        onClick={(e) => handleDelete(e, item)}
                        className="p-1 text-gray-400 hover:text-red-600"
                        title={t("uploadContentPage.itemActions.delete")}
                      >
                        <RiDeleteBin6Line />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between mt-6">
              <span className="text-gray-500 text-sm">
                {t("uploadContentPage.pagination.showing", {
                  start: currentPage * ITEMS_PER_PAGE + 1,
                  end: Math.min((currentPage + 1) * ITEMS_PER_PAGE, totalCount),
                  total: totalCount
                })}
              </span>
              {totalPages > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 0}
                    className="px-3 py-1 rounded-md text-white bg-[#4E99AD] disabled:bg-gray-300 disabled:text-gray-500"
                  >
                    Prev
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => (
                    <button
                      key={i}
                      onClick={() => handlePageChange(i)}
                      className={`px-3 py-1 rounded-md ${currentPage === i ? "bg-[#4E99AD] text-white" : "bg-gray-300 text-gray-700"}`}
                    >
                      {i + 1}
                    </button>
                  ))}
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages - 1}
                    className="px-3 py-1 rounded-md text-white bg-[#4E99AD] disabled:bg-gray-300 disabled:text-gray-500"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex justify-center items-center p-8">
            <div className="text-gray-500">{t("uploadContentPage.emptyState")}</div>
          </div>
        )}
      </section>

      <ShareModal
        isOpen={shareModalOpen}
        onClose={handleShareModalClose}
        onShare={handleShareSubmit}
        contentIds={selectedShareIds}
        fileName={getShareFileName()}
      />
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("uploadContentPage.deleteModal.title")}
        message={
          selectedDeleteIds.length === 1
            ? t("uploadContentPage.deleteModal.messageSingle")
            : t("uploadContentPage.deleteModal.messageMultiple")
        }
        confirmLabel={t("uploadContentPage.deleteModal.confirm")}
        cancelLabel={t("uploadContentPage.deleteModal.cancel")}
      />

      {generateUrlModalOpen && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/60 z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg w-[40rem] max-w-lg relative">
            <button
              type="button"
              onClick={handleGenerateModalClose}
              className="absolute top-2 right-2 text-gray-500 hover:text-gray-700 text-2xl font-bold"
            >
              <X size={24} />
            </button>

            {urlGenerated ? (
              <>
                <h2 className="text-xl font-bold mb-4">{t("uploadContentPage.generateUrlModal.generatedTitle")}</h2>
                <div className="mb-4">
                  <p className="break-all text-sm text-gray-600">{generatedUrl}</p>
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={handleCopyUrl} className="px-4 py-2 rounded-md bg-[#4E99AD] text-white">
                    {t("uploadContentPage.generateUrlModal.copy")}
                  </button>
                  <button
                    type="button"
                    onClick={handleGenerateModalClose}
                    className="px-4 py-2 rounded-md bg-gray-200 text-gray-800"
                  >
                    {t("uploadContentPage.generateUrlModal.close")}
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-xl font-bold mb-4">{t("uploadContentPage.generateUrlModal.title")}</h2>
                <form onSubmit={handleGenerateSubmit(onGenerateSubmit)}>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700">
                      {t("uploadContentPage.generateUrlModal.titleLabel")}
                      <span className="text-red-500">*</span>
                    </label>
                    <Input type="text" {...registerGenerate("title")} className="mt-1" />
                    {generateErrors.title && (
                      <p className="text-red-500 text-xs mt-1">{generateErrors.title.message}</p>
                    )}
                  </div>

                  <div className="mb-4 flex gap-4">
                    <div className="flex-1">
                      <label className="block text-sm font-medium text-gray-700">
                        {t("uploadContentPage.generateUrlModal.shareDateLabel")}
                        <span className="text-red-500">*</span>
                      </label>
                      <Input type="date" {...registerGenerate("shareDate")} className="mt-1" />
                      {generateErrors.shareDate && (
                        <p className="text-red-500 text-xs mt-1">{generateErrors.shareDate.message}</p>
                      )}
                    </div>
                    <div className="flex-1">
                      <label className="block text-sm font-medium text-gray-700">
                        {t("uploadContentPage.generateUrlModal.validUptoLabel")}
                        <span className="text-red-500">*</span>
                      </label>
                      <Input type="date" {...registerGenerate("validUpto")} className="mt-1" />
                      {generateErrors.validUpto && (
                        <p className="text-red-500 text-xs mt-1">{generateErrors.validUpto.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="mb-4 bg-gray-100 border border-gray-300 rounded-md p-3">
                    <label className="block text-sm font-medium text-gray-700">
                      {t("uploadContentPage.generateUrlModal.selectedLabel")}
                    </label>
                    {selectedGenerateIds.length > 0 ? (
                      <ul className="list-disc pl-5 mt-1 text-sm text-gray-600">
                        {uploadedItems
                          .filter((item) => selectedGenerateIds.includes(Number(item.id)))
                          .map((item) => (
                            <li key={item.id}>{item.name}</li>
                          ))}
                      </ul>
                    ) : (
                      <ul className="list-disc pl-5 mt-1 text-sm text-gray-600">
                        {uploadedItems
                          .filter((item) => selectedGenerateIds.includes(Number(item.id)))
                          .map((item) => (
                            <li key={item.id}>{item.name}</li>
                          ))}
                      </ul>
                    )}
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={handleGenerateModalClose}
                      className="px-4 py-2 rounded-md bg-gray-200 text-gray-800"
                    >
                      {t("uploadContentPage.generateUrlModal.cancel")}
                    </button>
                    <button type="submit" className="px-4 py-2 rounded-md bg-[#4E99AD] text-white">
                      {t("uploadContentPage.generateUrlModal.generate")}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {viewContentModalOpen && selectedContent && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/60 z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg w-full max-w-4xl relative">
            <button
              type="button"
              onClick={handleCloseViewContent}
              className="absolute top-2 right-2 text-gray-500 hover:text-gray-700 text-2xl font-bold"
            >
              <X size={24} />
            </button>
            <h2 className="text-xl font-bold mb-4">{selectedContent.name}</h2>
            <div className="overflow-auto max-h-[80vh]">{renderContent(selectedContent)}</div>
          </div>
        </div>
      )}
    </Stack>
  );
};

export default UploadForm;
