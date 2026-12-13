// EventForm.tsx
"use client";

import React, { useState, useRef, useEffect } from "react";
import PresentationEditor from "@/components/ui/Editor";
import Stack from "@/components/ui/Stack";
import { Input } from "@/components/ui/Input";
import { Checkbox } from "@mui/material"; 
import Button from "@/components/ui/Button";
import { FormField } from "@/components/forms/FormField";
import toast from "react-hot-toast";
import { useRouter, useSearchParams } from "next/navigation";
import { File, Trash2, Plus, Minus, Image as ImageIcon } from "lucide-react";
import MediaManagerDialog from "@/shared/components/school-admin/front-cms/mediaManagerDialog/page";
import { createEvent, updateEvent, fetchEventById, type CreateEventData, type EventData } from "@/shared/services/frontCMS/Event/page";
import { useTranslation } from "react-i18next";

interface SelectedImage {
  id: number;
  url: string;
  filename: string;
}

const normalizeUrlPath = (url: string): string => {
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
};

const urlsMatch = (url1: string, url2: string): boolean => {
  return normalizeUrlPath(url1) === normalizeUrlPath(url2);
};

const EventForm: React.FC = () => {
  const { t } = useTranslation();
  const [title, setTitle] = useState("");
  const [venue, setVenue] = useState("");
  const [eventStart, setEventStart] = useState("");
  const [eventEnd, setEventEnd] = useState("");
  const [description, setDescription] = useState("");
  const [featuredImageId, setFeaturedImageId] = useState<number | null>(null);
  const [mediaItems, setMediaItems] = useState<SelectedImage[]>([]);
  const [existingImage, setExistingImage] = useState<{
    attachment_url: string | null;
    attachment_filename: string | null;
  }>({ attachment_url: null, attachment_filename: null });
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [metaTitle, setMetaTitle] = useState("");
  const [metaKeyword, setMetaKeyword] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [sidebarEnabled, setSidebarEnabled] = useState(false);
  const [isFeaturedImageOpen, setIsFeaturedImageOpen] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isSeoOpen, setIsSeoOpen] = useState(false);
  const [isMediaDialogOpen, setIsMediaDialogOpen] = useState(false);
  const [mediaDialogFor, setMediaDialogFor] = useState<"featured" | "editor" | null>(null);
  const [event, setEvent] = useState<EventData | null>(null);
  const [originalData, setOriginalData] = useState<any>(null);

  const router = useRouter();
  const searchParams = useSearchParams();

  const idParam = searchParams.get('id');
  const id = idParam ? Number(idParam) : null;
  const isEdit = !!id;

  useEffect(() => {
    if (id) {
      const loadEvent = async () => {
        setLoading(true);
        try {
          const loadedEvent = await fetchEventById(id);
          if (loadedEvent) {
            setEvent(loadedEvent);
            setTitle(loadedEvent.title);
            setVenue(loadedEvent.venue);
            setEventStart(loadedEvent.event_start_date);
            setEventEnd(loadedEvent.event_end_date);
            setDescription(loadedEvent.description || "");
            setMetaTitle(loadedEvent.meta_title || "");
            setMetaKeyword(loadedEvent.meta_keyword || "");
            setMetaDescription(loadedEvent.meta_description || "");
            setSidebarEnabled(loadedEvent.sidebar || false);

            let originalMediaIds: number[] = [];
            if (loadedEvent.media && loadedEvent.description) {
              const parser = new DOMParser();
              const doc = parser.parseFromString(loadedEvent.description, 'text/html');
              const presentUrls = Array.from(doc.querySelectorAll('img')).map((img: Element) => (img as HTMLImageElement).src).filter(Boolean);
              const presentMedia = loadedEvent.media.filter((img: any) => 
                presentUrls.some(pUrl => urlsMatch(pUrl, img.file_upload_url || ''))
              );
              setMediaItems(presentMedia.map((img: any) => {
                const imgUrl = img.file_upload_url || '';
                const filename = imgUrl ? decodeURIComponent(new URL(imgUrl).pathname.split('/').pop() || `media-${img.id}.jpg`) : `media-${img.id}.jpg`;
                return {
                  id: img.id,
                  url: imgUrl,
                  filename
                };
              }));
              originalMediaIds = presentMedia.map((img: any) => img.id);
            } else {
              setMediaItems([]);
            }

            if (loadedEvent.featured_image) {
              const featuredUrl = loadedEvent.featured_image.file_upload_url || '';
              const filename = featuredUrl ? decodeURIComponent(new URL(featuredUrl).pathname.split('/').pop() || 'featured.jpg') : 'featured.jpg';
              setFeaturedImageId(loadedEvent.featured_image.id!);
              setExistingImage({
                attachment_url: featuredUrl,
                attachment_filename: filename
              });
              setImagePreview(featuredUrl);
            }

            setOriginalData({
              title: loadedEvent.title,
              venue: loadedEvent.venue || '',
              event_start_date: loadedEvent.event_start_date,
              event_end_date: loadedEvent.event_end_date,
              description: loadedEvent.description || '',
              featured_image: loadedEvent.featured_image?.id || null,
              media: originalMediaIds,
              meta_title: loadedEvent.meta_title || '',
              meta_keyword: loadedEvent.meta_keyword || '',
              meta_description: loadedEvent.meta_description || '',
              sidebar: loadedEvent.sidebar || false,
            });
          } else {
            toast.error(t("eventForm.toast.notFound"));
            router.push("/school-admin/frontCMS/event");
          }
        } catch (err: any) {
          toast.error(t("eventForm.toast.loadError", { msg: err?.message || "" }));
        } finally {
          setLoading(false);
        }
      };
      loadEvent();
    }
  }, [id, router, t]);

  useEffect(() => {
    if (description) {
      const parser = new DOMParser();
      const doc = parser.parseFromString(description, 'text/html');
      const presentUrls = Array.from(doc.querySelectorAll('img')).map((img: Element) => (img as HTMLImageElement).src).filter(Boolean);
      setMediaItems((prev) => 
        prev.filter((img) => presentUrls.some((pUrl) => urlsMatch(pUrl, img.url)))
      );
    } else {
      setMediaItems([]);
    }
  }, [description]);

  useEffect(() => {
    if (existingImage.attachment_url) {
      setImagePreview(existingImage.attachment_url);
    } else {
      setImagePreview(null);
    }
  }, [existingImage]);

  const handleImageSelect = (selectedImage: SelectedImage) => {
    if (mediaDialogFor === "featured") {
      setFeaturedImageId(selectedImage.id);
      setExistingImage({ attachment_url: selectedImage.url, attachment_filename: selectedImage.filename });
    } else if (mediaDialogFor === "editor") {
      const newItem = {
        id: selectedImage.id,
        url: selectedImage.url,
        filename: selectedImage.filename,
      };
      setMediaItems((prev) => [...prev, newItem]);
      handleMediaInsert(selectedImage);
    }
    setIsMediaDialogOpen(false);
    setMediaDialogFor(null);
  };

  const handleRemoveImage = () => {
    setFeaturedImageId(null);
    setExistingImage({ attachment_url: null, attachment_filename: null });
    setImagePreview(null);
  };

  const handleMediaInsert = (selectedImage: SelectedImage) => {
    const imageTag = `<img src="${selectedImage.url}" alt="${selectedImage.filename}" style="max-width: 200px; height: auto;" />`;
    setDescription((prev) => prev + imageTag);
  };

  const handleSubmit = async () => {
    if (!title || !description || !eventStart || !eventEnd) {
      toast.error(t("eventForm.toast.required"));
      return;
    }

    setLoading(true);
    try {
      let usedMedia: number[] = [];
      if (description) {
        const parser = new DOMParser();
        const doc = parser.parseFromString(description, 'text/html');
        const presentUrls = Array.from(doc.querySelectorAll('img')).map((img: Element) => (img as HTMLImageElement).src).filter(Boolean);
        usedMedia = mediaItems.filter((img: SelectedImage) => 
          presentUrls.some(pUrl => urlsMatch(pUrl, img.url))
        ).map(img => img.id);
      }

      const currentFeatureId = featuredImageId;

      let data: Partial<CreateEventData> = {
        title,
        venue,
        event_start_date: eventStart,
        event_end_date: eventEnd,
        description,
        featured_image: currentFeatureId,
        media: usedMedia,
        meta_title: metaTitle,
        meta_keyword: metaKeyword,
        meta_description: metaDescription,
        sidebar: sidebarEnabled,
      };

      if (isEdit && originalData) {
        const changedData: Partial<CreateEventData> = {};

        if (title !== originalData.title) changedData.title = title;
        if (venue !== originalData.venue) changedData.venue = venue;
        if (eventStart !== originalData.event_start_date) changedData.event_start_date = eventStart;
        if (eventEnd !== originalData.event_end_date) changedData.event_end_date = eventEnd;
        if (description !== originalData.description) changedData.description = description;
        if (sidebarEnabled !== originalData.sidebar) changedData.sidebar = sidebarEnabled;
        if (metaTitle !== originalData.meta_title) changedData.meta_title = metaTitle;
        if (metaKeyword !== originalData.meta_keyword) changedData.meta_keyword = metaKeyword;
        if (metaDescription !== originalData.meta_description) changedData.meta_description = metaDescription;

        if (currentFeatureId !== originalData.featured_image) {
          changedData.featured_image = currentFeatureId;
        }

        const sortedCurrentMedia = [...usedMedia].sort((a, b) => a - b);
        const sortedOriginalMedia = [...originalData.media].sort((a, b) => a - b);
        if (JSON.stringify(sortedCurrentMedia) !== JSON.stringify(sortedOriginalMedia)) {
          changedData.media = usedMedia;
        }

        data = changedData;

        if (Object.keys(data).length === 0) {
          toast.success(t("eventForm.toast.noChanges"));
          return;
        }
      }

      if (isEdit && id) {
        await updateEvent(id, data);
        toast.success(t("eventForm.toast.updateSuccess"));
      } else {
        await createEvent(data as CreateEventData);
        toast.success(t("eventForm.toast.createSuccess"));
      }
      router.push("/school-admin/frontCMS/event");
    } catch (err: any) {
      const action = isEdit ? t("eventForm.buttons.update").toLowerCase() : t("eventForm.buttons.save").toLowerCase();
      toast.error(t("eventForm.toast.saveError", { action, msg: err?.message || "" }));
    } finally {
      setLoading(false);
    }
  };

  const currentImageName = existingImage.attachment_filename || null;

  if (loading && isEdit) {
    return (
      <Stack gap={4} className="bg-white border border-gray-100 rounded-sm shadow-sm mx-auto py-2 px-2 sm:px-4 relative">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-xl font-semibold text-gray-900">{t("eventForm.title.edit")}</h2>
        </div>
        <div className="flex flex-col items-center justify-center gap-3">
          <div className="w-8 h-8 border-3 border-blue-800 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </Stack>
    );
  }

  return (
    <Stack gap={4} className="bg-white border border-gray-100 rounded-sm shadow-sm mx-auto py-2 px-2 sm:px-4 relative">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-xl font-semibold text-gray-900">{isEdit ? t("eventForm.title.edit") : t("eventForm.title.add")}</h2>
      </div>
      {(!isEdit || !loading) && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
          className="space-y-4"
        >
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 space-y-4">
              <FormField label={t("eventForm.fields.title")} required>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t("eventForm.fields.title")}
                  required
                  className="w-full"
                  disabled={loading}
                />
              </FormField>
              <FormField label={t("eventForm.fields.venue")}>
                <Input
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder={t("eventForm.fields.venue")}
                  className="w-full"
                  disabled={loading}
                />
              </FormField>
              <div className="flex flex-col sm:flex-row gap-4">
                <FormField label={t("eventForm.fields.eventStart")} required className="flex-1">
                  <Input
                    type="date"
                    value={eventStart}
                    onChange={(e) => setEventStart(e.target.value)}
                    required
                    className="w-full"
                    disabled={loading}
                  />
                </FormField>
                <FormField label={t("eventForm.fields.eventEnd")} required className="flex-1">
                  <Input
                    type="date"
                    value={eventEnd}
                    onChange={(e) => setEventEnd(e.target.value)}
                    required
                    className="w-full"
                    disabled={loading}
                  />
                </FormField>
              </div>
              <FormField required>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-700">{t("eventForm.fields.description")} <span className="text-red-500">*</span></label>
                  <Button
                    type="button"
                    onClick={() => {
                      setMediaDialogFor("editor");
                      setIsMediaDialogOpen(true);
                    }}
                    className="px-2 py-1 text-xs bg-blue-800 hover:bg-blue-900 text-white rounded"
                    disabled={loading}
                    title={t("eventForm.fields.addMedia")}
                  >
                    {t("eventForm.fields.addMedia")}
                  </Button>
                </div>
                <PresentationEditor
                  value={description}
                  onChange={setDescription}
                  placeholder={t("eventForm.fields.description")}
                  height={200}
                  disabled={loading}
                />
              </FormField>
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 mt-4">
                  <h3 className="text-sm font-medium">{t("eventForm.fields.seoDetail")}</h3>
                  <button
                    type="button"
                    onClick={() => setIsSeoOpen(!isSeoOpen)}
                    className="text-gray-600 hover:text-gray-800"
                    disabled={loading}
                  >
                    {isSeoOpen ? (
                      <Minus className="w-5 h-5 cursor-pointer" />
                    ) : (
                      <Plus className="w-5 h-5 cursor-pointer" />
                    )}
                  </button>
                </div>
                {isSeoOpen && (
                  <div className="space-y-4">
                    <FormField label={t("eventForm.fields.metaTitle")}>
                      <Input
                        value={metaTitle}
                        onChange={(e) => setMetaTitle(e.target.value)}
                        placeholder={t("eventForm.fields.metaTitle")}
                        className="w-full"
                        disabled={loading}
                      />
                    </FormField>
                    <FormField label={t("eventForm.fields.metaKeyword")}>
                      <Input
                        value={metaKeyword}
                        onChange={(e) => setMetaKeyword(e.target.value)}
                        placeholder={t("eventForm.fields.metaKeyword")}
                        className="w-full"
                        disabled={loading}
                      />
                    </FormField>
                    <FormField label={t("eventForm.fields.metaDescription")}>
                      <Input
                        value={metaDescription}
                        onChange={(e) => setMetaDescription(e.target.value)}
                        placeholder={t("eventForm.fields.metaDescription")}
                        className="w-full"
                        disabled={loading}
                      />
                    </FormField>
                  </div>
                )}
              </div>
            </div>
            <div className="w-full lg:w-80 space-y-6">
              <div className="space-y-4 bg-gray-100 rounded-sm shadow-sm p-2 sm:p-4">
                <div className="flex items-center justify-between pb-2">
                  <h3 className="text-sm font-medium">{t("eventForm.fields.sidebarSetting")}</h3>
                  <button
                    type="button"
                    onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                    className="text-gray-600 hover:text-gray-800"
                    disabled={loading}
                  >
                    {isSidebarOpen ? (
                      <Minus className="w-5 h-5 cursor-pointer" />
                    ) : (
                      <Plus className="w-5 h-5 cursor-pointer" />
                    )}
                  </button>
                </div>
                {isSidebarOpen && (
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-sm text-gray-700">{t("eventForm.fields.sidebar")}</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sidebarEnabled}
                        onChange={(e) => setSidebarEnabled(e.target.checked)}
                        className="sr-only peer"
                        disabled={loading}
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                )}
              </div>
              <div className="space-y-4 bg-gray-100 rounded-sm shadow-sm p-2 sm:p-4">
                <div className="flex items-center justify-between pb-2">
                  <h3 className="text-sm font-medium">{t("eventForm.fields.featuredImage")}</h3>
                  <button
                    type="button"
                    onClick={() => setIsFeaturedImageOpen(!isFeaturedImageOpen)}
                    className="text-gray-600 hover:text-gray-800"
                    disabled={loading}
                  >
                    {isFeaturedImageOpen ? (
                      <Minus className="w-5 h-5 cursor-pointer" />
                    ) : (
                      <Plus className="w-5 h-5 cursor-pointer" />
                    )}
                  </button>
                </div>
                {isFeaturedImageOpen && (
                  <FormField label={t("eventForm.fields.featuredImage")}>
                    <div className="w-full">
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => {
                            setMediaDialogFor("featured");
                            setIsMediaDialogOpen(true);
                          }}
                          className="flex items-center border border-gray-300 rounded p-2 bg-white w-full"
                          disabled={loading}
                        >
                          <span className="text-sm text-gray-500 flex-1 truncate">
                            {currentImageName || t("eventForm.fields.selectImage")}
                          </span>
                          <File className="w-4 h-4 text-blue-800" />
                        </button>
                      </div>
                      {imagePreview && (
                        <div className="mt-2 p-2 border border-gray-300 rounded bg-gray-50 shadow-sm">
                          <img
                            src={imagePreview}
                            alt={currentImageName || t("eventForm.fields.featuredImage")}
                            className="w-full h-auto max-h-48 object-contain rounded"
                          />
                          <div className="flex items-center justify-end mt-2">
                            <button
                              type="button"
                              onClick={handleRemoveImage}
                              className="text-red-500 hover:text-red-700"
                              disabled={loading}
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </FormField>
                )}
              </div>
              <div className="pt-2">
                <Button
                  type="submit"
                  className="w-full px-4 py-2 text-sm bg-blue-800 hover:bg-blue-900 cursor-pointer"
                  disabled={loading}
                >
                  {loading ? t("eventForm.buttons.saving") : (isEdit ? t("eventForm.buttons.update") : t("eventForm.buttons.save"))}
                </Button>
              </div>
            </div>
          </div>
        </form>
      )}
      <MediaManagerDialog
        isOpen={isMediaDialogOpen}
        onClose={() => {
          setIsMediaDialogOpen(false);
          setMediaDialogFor(null);
        }}
        onSelect={handleImageSelect}
      />
    </Stack>
  );
};

export default EventForm;