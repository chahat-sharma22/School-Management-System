"use client";

import React, { useState, useEffect } from "react";
import Stack from "@/components/ui/Stack";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { FormField } from "@/components/forms/FormField";
import { Trash2, File, FileText, FileArchive, FileSpreadsheet } from "lucide-react";
import toast from "react-hot-toast";
import {
  MediaItem,
  fetchMediaItems,
  uploadMedia,
  deleteMedia,
  uploadYouTubeMedia
} from "@/shared/services/frontCMS/page";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { includes } from "lodash";

const MediaManager: React.FC = () => {
  const { t } = useTranslation();
  const [searchKeyword, setSearchKeyword] = useState("");
  const [fileTypeFilter, setFileTypeFilter] = useState("Select");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewType, setPreviewType] = useState<"image" | "video" | "pdf" | "text" | "other">("other");
  const [previewContent, setPreviewContent] = useState<string>("");
  const [urlInput, setUrlInput] = useState("");
  const [thumbnailName, setThumbnailName] = useState("");
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMedia, setSelectedMedia] = useState<MediaItem | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<number | null>(null);
  const [documentContent, setDocumentContent] = useState<string>("");
  const actions = getModuleActions("Front CMS", "Media Manager")

  const fetchMedia = async () => {
    setIsLoading(true);
    try {
      const result = await fetchMediaItems();
      setMediaItems(result);
    } catch (error: any) {
      setMediaItems([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMedia();
  }, [t]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
      if (thumbnailPreviewUrl) {
        URL.revokeObjectURL(thumbnailPreviewUrl);
      }
    };
  }, [previewUrl, thumbnailPreviewUrl, t]);

  useEffect(() => {
    if (selectedMedia && getFileType(selectedMedia) === "text") {
      const url = getMediaUrl(selectedMedia);
      if (url) {
        fetch(url)
          .then((res) => res.text())
          .then(setDocumentContent)
          .catch(() => setDocumentContent(t("mediaManager.preview.openVideo")));
      }
    } else {
      setDocumentContent("");
    }
  }, [selectedMedia, t]);

  const extractYouTubeId = (url: string): string | null => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11 ? match[2] : null;
  };

  const getFileType = (item: MediaItem): string => {
    if (item.upload_video_link_url) return "video";
    const filename = item.file_name || "";
    const ext = filename.split(".").pop()?.toLowerCase() || "";
    const imageExts = ["jpg", "jpeg", "png", "gif", "bmp", "svg", "webp"];
    const videoExts = ["mp4", "avi", "mov", "wmv", "flv", "webm"];
    const textExts = ["txt", "md"];
    const zipExts = ["zip"];
    const rarExts = ["rar"];
    const pdfExts = ["pdf"];
    const wordExts = ["doc", "docx"];
    const excelExts = ["xls", "xlsx"];

    if (imageExts.includes(ext)) return "image";
    if (videoExts.includes(ext)) return "video";
    if (textExts.includes(ext)) return "text";
    if (zipExts.includes(ext)) return "zip";
    if (rarExts.includes(ext)) return "rar";
    if (pdfExts.includes(ext)) return "pdf";
    if (wordExts.includes(ext)) return "word";
    if (excelExts.includes(ext)) return "excel";
    return "other";
  };

  const getUploadPreviewType = (file: File): "image" | "video" | "pdf" | "text" | "other" => {
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    const textExts = ["txt", "md"];
    if (file.type.startsWith("image/")) return "image";
    if (file.type.startsWith("video/")) return "video";
    if (ext === "pdf" || file.type === "application/pdf") return "pdf";
    if (textExts.includes(ext) || file.type.startsWith("text/")) return "text";
    return "other";
  };

  const getIconForType = (type: string) => {
    switch (type) {
      case "pdf":
        return FileText;
      case "text":
      case "word":
        return FileText;
      case "excel":
        return FileSpreadsheet;
      case "zip":
      case "rar":
        return FileArchive;
      default:
        return File;
    }
  };

  const filteredMedia = mediaItems.filter((item) => {
    const displayName = item.file_name || "";
    const matchesSearch = searchKeyword === "" || displayName.toLowerCase().includes(searchKeyword.toLowerCase());
    const fileType = getFileType(item);
    const matchesType = fileTypeFilter === "Select" || fileTypeFilter === fileType;
    return matchesSearch && matchesType;
  });

  const getMediaType = (item: MediaItem) => {
    if (item.upload_video_link_url) {
      return "youtube";
    }
    const fileName = item.file_name || "";
    const ext = fileName.split(".").pop()?.toLowerCase();
    if (item.video_upload_url || ext === "mp4" || ext === "avi" || ext === "mov") {
      return "video/mp4";
    }
    if (ext === "jpg" || ext === "jpeg") {
      return "image/jpeg";
    }
    if (ext === "png") {
      return "image/png";
    }
    return "unknown";
  };

  const getMediaSrc = (item: MediaItem) => {
    return item.thumbnail_image_url || item.file_upload_url || item.video_upload_url || "/App-logo2.png";
  };

  const getMediaUrl = (item: MediaItem) => {
    if (item.upload_video_link_url) {
      return item.upload_video_link_url;
    }
    return item.file_upload_url || item.video_upload_url || "";
  };

  const getGridPreview = (item: MediaItem) => {
    const fileType = getFileType(item);
    const thumbnailUrl = item.thumbnail_image_url;
    const videoUrl = item.video_upload_url || item.file_upload_url || "";
    const Icon = getIconForType(fileType);

    if (item.upload_video_link_url) {
      return (
        <div className="w-full h-32 bg-gray-100 rounded flex items-center justify-center gap-2">
          {thumbnailUrl && <img src={thumbnailUrl} alt="Thumbnail" className="w-16 h-16 object-cover rounded mr-2" />}
          <span className="text-sm font-medium text-blue-600">{t("mediaManager.preview.youtube")}</span>
        </div>
      );
    } else if (fileType === "video") {
      return (
        <video src={videoUrl} poster={thumbnailUrl || undefined} className="w-full h-32 object-contain rounded" muted />
      );
    } else if (fileType === "image") {
      return (
        <img
          src={getMediaSrc(item)}
          alt={item.file_name || "Media item"}
          className="w-full h-32 object-contain rounded"
        />
      );
    } else {
      return (
        <div className="w-full h-32 bg-gray-100 rounded flex flex-col items-center justify-center gap-1">
          <Icon className="w-8 h-8 text-gray-500" />
          <span className="text-xs text-gray-500 capitalize">{fileType}</span>
        </div>
      );
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
      setUploadedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setPreviewType(getUploadPreviewType(file));
      setPreviewContent("");

      if (getUploadPreviewType(file) === "text") {
        const reader = new FileReader();
        reader.onload = (e) => {
          setPreviewContent(e.target?.result as string);
        };
        reader.readAsText(file);
      }
    }
  };

  const handleThumbnailFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      if (thumbnailPreviewUrl) {
        URL.revokeObjectURL(thumbnailPreviewUrl);
      }
      setThumbnailFile(file);
      const url = URL.createObjectURL(file);
      setThumbnailPreviewUrl(url);
    }
  };

  const handleRemoveFile = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setUploadedFile(null);
    setPreviewUrl(null);
    setPreviewType("other");
    setPreviewContent("");
  };

  const handleRemoveThumbnail = () => {
    if (thumbnailPreviewUrl) {
      URL.revokeObjectURL(thumbnailPreviewUrl);
    }
    setThumbnailFile(null);
    setThumbnailPreviewUrl(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUploading(true);

    if (uploadedFile) {
      try {
        await uploadMedia(uploadedFile);
        toast.success(t("mediaManager.toast.uploadSuccess"));
        handleRemoveFile();
        fetchMedia();
      } catch (error: any) {
        console.error(`Failed to upload file: ${error?.message || ""}`);
      } finally {
        setIsUploading(false);
      }
    } else if (urlInput && thumbnailName && thumbnailFile) {
      try {
        await uploadYouTubeMedia(urlInput, thumbnailName, thumbnailFile);
        toast.success(t("mediaManager.toast.youtubeSuccess"));
        setUrlInput("");
        setThumbnailName("");
        handleRemoveThumbnail();
        fetchMedia();
      } catch (error: any) {
      } finally {
        setIsUploading(false);
      }
    } else {
      toast.error(t("mediaManager.toast.missingYouTube"));
      setIsUploading(false);
    }
  };

  const handleDelete = (id: number) => {
    setItemToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (itemToDelete) {
      try {
        await deleteMedia(itemToDelete);
        toast.success(t("mediaManager.toast.deleteSuccess"));
        fetchMedia();
      } catch (error: any) {}
      setIsDeleteModalOpen(false);
      setItemToDelete(null);
    }
  };

  const closeDialog = () => {
    setSelectedMedia(null);
  };

  if (isLoading) {
    return (
      <Stack
        gap={4}
        className="bg-white border border-gray-100 rounded-sm shadow-sm mx-auto py-2 px-2 sm:px-4 relative"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-xl font-semibold text-gray-900">{t("mediaManager.title")}</h2>
        </div>
        <div className="flex flex-col items-center justify-center gap-3">
          <div className="w-8 h-8 border-3 border-blue-800 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </Stack>
    );
  }

  return (
    <>
    {actions?.includes("VIEW") && (
    <Stack gap={4} className="bg-white border border-gray-100 rounded-sm shadow-sm mx-auto py-2 px-2 sm:px-4 relative">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-xl font-semibold text-gray-900">{t("mediaManager.title")}</h2>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
      {actions?.includes("ADD") && (
        <div className="space-y-4 sm:space-y-0 sm:items-start">
          <div className="flex flex-col sm:flex-col sm:items-center sm:flex-1 gap-1 sm:gap-2 w-full">
            <div className="w-full sm:flex-1">
              <FormField label={t("mediaManager.upload.fileLabel")}>
                <div className="relative flex items-center">
                  {previewUrl ? (
                    <div className="relative w-full">
                      {(() => {
                        const Icon = getIconForType(previewType);
                        if (previewType === "image") {
                          return (
                            <img
                              src={previewUrl}
                              alt="Uploaded Preview"
                              className="w-full h-32 object-contain border border-gray-300 rounded"
                            />
                          );
                        } else if (previewType === "video") {
                          return (
                            <video
                              src={previewUrl}
                              controls
                              className="w-full h-32 object-contain border border-gray-300 rounded"
                            />
                          );
                        } else if (previewType === "pdf") {
                          return <iframe src={previewUrl} className="w-full h-32 border border-gray-300 rounded" />;
                        } else if (previewType === "text") {
                          return (
                            <pre className="w-full h-32 overflow-auto border border-gray-300 rounded p-2 text-xs bg-gray-50">
                              {previewContent}
                            </pre>
                          );
                        } else {
                          return (
                            <div className="w-full h-32 border border-gray-300 rounded flex flex-col items-center justify-center gap-1 bg-gray-100">
                              <Icon className="w-8 h-8 text-gray-500" />
                              <span className="text-xs text-gray-500 capitalize">{previewType}</span>
                            </div>
                          );
                        }
                      })()}
                      <div className="absolute inset-0 bg-black/40 bg-opacity-0 hover:bg-opacity-50 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity duration-300">
                        <button
                          type="button"
                          onClick={handleRemoveFile}
                          className="text-white bg-red-600 p-2 rounded-full"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <input
                        type="file"
                        onChange={handleFileChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        accept="image/*,video/*,application/pdf,text/*,.txt,.md,.doc,.docx,.xls,.xlsx,.zip,.rar"
                        disabled={isUploading}
                      />
                      <div className="flex items-center w-full border border-gray-300 rounded p-2 bg-white">
                        <span className="text-sm text-gray-500 flex-1 truncate">
                          {t("mediaManager.upload.placeholder")}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </FormField>
            </div>
            <span className="hidden sm:inline-block text-sm text-gray-500 px-2">or</span>
            <div className="w-full sm:flex-1 space-y-2">
              <FormField label={t("mediaManager.upload.youtubeUrlLabel")}>
                <Input
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder={t("mediaManager.upload.youtubeUrlPlaceholder")}
                  className="w-full"
                  disabled={isUploading}
                />
              </FormField>
              <FormField label={t("mediaManager.upload.thumbnailNameLabel")}>
                <Input
                  value={thumbnailName}
                  onChange={(e) => setThumbnailName(e.target.value)}
                  placeholder={t("mediaManager.upload.thumbnailNamePlaceholder")}
                  className="w-full"
                  disabled={isUploading}
                />
              </FormField>
              <FormField label={t("mediaManager.upload.thumbnailImageLabel")}>
                <div className="relative flex items-center">
                  {thumbnailPreviewUrl ? (
                    <div className="relative w-full">
                      <img
                        src={thumbnailPreviewUrl}
                        alt="Thumbnail Preview"
                        className="w-full h-20 object-contain border border-gray-300 rounded"
                      />
                      <div className="absolute inset-0 bg-black/40 bg-opacity-0 hover:bg-opacity-50 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity duration-300">
                        <button
                          type="button"
                          onClick={handleRemoveThumbnail}
                          className="text-white bg-red-600 p-1 rounded-full"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <input
                        type="file"
                        onChange={handleThumbnailFileChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        accept="image/*"
                        disabled={isUploading}
                      />
                      <div className="flex items-center w-full border border-gray-300 rounded p-2 bg-white">
                        <span className="text-sm text-gray-500 flex-1 truncate">
                          {t("mediaManager.upload.thumbnailImagePlaceholder")}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </FormField>
            </div>
          </div>
          <div className="w-full sm:w-auto item-end">
            <Button
              type="submit"
              disabled={isUploading}
              className="w-full sm:w-auto px-4 py-2 text-sm bg-blue-800 hover:bg-blue-900 text-white rounded disabled:opacity-50 mt-2"
            >
              {isUploading ? t("mediaManager.upload.uploading") : t("mediaManager.upload.submit")}
            </Button>
          </div>
        </div>
      )}
        <div className="flex flex-col sm:flex-row gap-4">
          <FormField label={t("mediaManager.search.label")} className="flex-1">
            <Input
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder={t("mediaManager.search.placeholder")}
              className="w-full"
            />
          </FormField>
          <FormField label={t("mediaManager.filter.label")} className="flex-1">
            <select
              value={fileTypeFilter}
              onChange={(e) => setFileTypeFilter(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded"
            >
              <option value="Select">{t("mediaManager.filter.select")}</option>
              <option value="image">{t("mediaManager.filter.image")}</option>
              <option value="video">{t("mediaManager.filter.video")}</option>
              <option value="text">{t("mediaManager.filter.text")}</option>
              <option value="zip">{t("mediaManager.filter.zip")}</option>
              <option value="rar">{t("mediaManager.filter.rar")}</option>
              <option value="pdf">{t("mediaManager.filter.pdf")}</option>
              <option value="word">{t("mediaManager.filter.word")}</option>
              <option value="excel">{t("mediaManager.filter.excel")}</option>
              <option value="other">{t("mediaManager.filter.other")}</option>
            </select>
          </FormField>
        </div>
      </form>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        {filteredMedia.map((item) => (
          <div key={item.id} className="relative border border-gray-200 rounded p-2 bg-gray-50 shadow-sm">
            <div className="relative">
              {getGridPreview(item)}
              <div className="absolute inset-0 bg-black/40 bg-opacity-0 hover:bg-opacity-50 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity duration-300">
                <div className="flex space-x-2">
                  <button onClick={() => setSelectedMedia(item)} className="text-white bg-gray-800 p-1 rounded-full">
                    <span role="img" aria-label="drag">
                      drag handle
                    </span>
                  </button>
                  { actions?.includes("DELETE") && (
                  <button onClick={() => handleDelete(item.id)} className="text-white bg-red-600 p-1 rounded-full">
                    <Trash2 size={12} />
                  </button>
                  )}
                </div>
              </div>
            </div>
            <p className="text-sm text-gray-700 text-center mt-2 flex justify-center items-center gap-1">
              <span className="overflow-hidden text-ellipsis whitespace-nowrap max-w-[120px]">
                {item.file_name?.includes('.')
                  ? item.file_name!.slice(0, item.file_name!.lastIndexOf('.'))
                  : item.file_name}
              </span>
              {item.file_name?.includes('.') && (
                <span className="flex-shrink-0 text-gray-500">
                  .{item.file_name!.split('.').pop()}
                </span>
              )}
            </p>          </div>
        ))}
      </div>

      {selectedMedia && (
        <div className="fixed inset-0 bg-black/40 flex items-start justify-center z-50 pt-16 p-4" onClick={closeDialog}>
          <div
            className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={closeDialog}
              className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 text-2xl font-bold z-10"
            >
              ×
            </button>
            <div className="flex flex-col lg:flex-row">
              <div className="flex-1 p-4 border-b lg:border-b-0 lg:border-r">
                {(() => {
                  const fileType = getFileType(selectedMedia);
                  const mediaUrl = getMediaUrl(selectedMedia);
                  if (selectedMedia.upload_video_link_url) {
                    const videoId = extractYouTubeId(selectedMedia.upload_video_link_url);
                    if (videoId) {
                      return (
                        <iframe
                          width="100%"
                          height="315"
                          src={`https://www.youtube.com/embed/${videoId}`}
                          title="YouTube video player"
                          frameBorder="0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                          className="w-full h-96"
                        ></iframe>
                      );
                    }
                    return (
                      <div className="w-full h-96 flex items-center justify-center bg-gray-100 rounded">
                        <a
                          href={selectedMedia.upload_video_link_url || ""}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-500 hover:underline"
                        >
                          {t("mediaManager.preview.openVideo")}
                        </a>
                      </div>
                    );
                  } else if (fileType === "video") {
                    return <video src={mediaUrl} controls className="w-full h-auto max-h-96 object-contain mx-auto" />;
                  } else if (fileType === "image") {
                    return (
                      <img
                        src={getMediaSrc(selectedMedia)}
                        alt={selectedMedia.file_name || "Media item"}
                        className="w-full h-auto max-h-96 object-contain mx-auto"
                      />
                    );
                  } else if (fileType === "pdf") {
                    return <iframe src={mediaUrl} className="w-full h-96" title="PDF Preview" />;
                  } else if (fileType === "text" && documentContent) {
                    return <pre className="w-full h-96 overflow-auto p-4 bg-gray-50 text-sm">{documentContent}</pre>;
                  } else {
                    const Icon = getIconForType(fileType);
                    return (
                      <div className="w-full h-96 flex items-center justify-center bg-gray-100 gap-4 p-4">
                        <Icon className="w-16 h-16 text-gray-400" />
                        <div className="text-center">
                          <p className="text-lg font-medium mb-2">{selectedMedia.file_name}</p>
                          <a
                            href={mediaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-500 hover:underline"
                          >
                            {t("mediaManager.details.download")}
                          </a>
                        </div>
                      </div>
                    );
                  }
                })()}
              </div>
              <div className="w-full lg:w-80 p-4 bg-gray-100">
                <h3 className="text-lg font-semibold mb-4">{t("mediaManager.details.title")}</h3>
                <div className="space-y-4 text-sm">
                  <div>
                    <strong>{t("mediaManager.details.name")}</strong>
                    <p className="mt-1 break-words">{selectedMedia.file_name}</p>
                  </div>
                  <div>
                    <strong>{t("mediaManager.details.type")}</strong>
                    <p className="mt-1">{getFileType(selectedMedia)}</p>
                  </div>
                  <div>
                    <strong>{t("mediaManager.details.url")}</strong>
                    <p className="mt-1">
                      <a
                        href={getMediaUrl(selectedMedia)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-500 hover:underline break-all"
                      >
                        {getMediaUrl(selectedMedia)}
                      </a>
                    </p>
                  </div>
                  {selectedMedia.upload_video_link_url && (
                    <div>
                      <strong>{t("mediaManager.details.youtubeUrl")}</strong>
                      <p className="mt-1">
                        <a
                          href={selectedMedia.upload_video_link_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-500 hover:underline break-all"
                        >
                          {selectedMedia.upload_video_link_url}
                        </a>
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black/40 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg max-w-sm w-full">
            <h2 className="text-lg font-semibold text-slate-800">{t("mediaManager.modal.deleteTitle")}</h2>
            <p className="mt-2 text-sm text-slate-600">{t("mediaManager.modal.deleteMessage")}</p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors"
              >
                {t("mediaManager.modal.cancel")}
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 transition-colors"
              >
                {t("mediaManager.modal.confirm")}
              </button>
            </div>
          </div>
        </div>
      )}
    </Stack>
    )}
    </>
  );
};

export default MediaManager;
