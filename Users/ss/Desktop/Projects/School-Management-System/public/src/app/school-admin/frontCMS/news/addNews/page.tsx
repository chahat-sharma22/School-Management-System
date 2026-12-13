"use client";

import React, { useState, useEffect } from "react";
import PresentationEditor from "@/components/ui/Editor";
import Stack from "@/components/ui/Stack";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { FormField } from "@/components/forms/FormField";
import toast from "react-hot-toast";
import { useRouter, useSearchParams } from "next/navigation";
import { File, Trash2, Plus, Minus, Image as ImageIcon } from "lucide-react";
import MediaManagerDialog from "@/shared/components/school-admin/front-cms/mediaManagerDialog/page";
import { fetchNewsById, createNews, updateNews } from "@/shared/services/frontCMS/News/page";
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

const NewsForm: React.FC = () => {
  const { t } = useTranslation();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [description, setDescription] = useState("");
  const [existingFeatured, setExistingFeatured] = useState<SelectedImage | null>(null);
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
  const [newsMediaImages, setNewsMediaImages] = useState<SelectedImage[]>([]);
  const [isEdit, setIsEdit] = useState(false);
  const [currentId, setCurrentId] = useState<number | null>(null);
  const [originalData, setOriginalData] = useState<any>(null);

  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const newsId = searchParams.get('id');
    if (newsId) {
      const fetchData = async () => {
        try {
          setLoading(true);
          const news = await fetchNewsById(Number(newsId));
          if (news) {
            setTitle(news.title);
            setDate(news.date);
            setDescription(news.description);
            setSidebarEnabled(news.sidebar || false);
            setMetaTitle(news.meta_title || '');
            setMetaKeyword(news.meta_keyword || '');
            setMetaDescription(news.meta_description || '');
            setIsEdit(true);
            setCurrentId(Number(newsId));

            if (news.feature_image) {
              const featuredUrl = news.feature_image.file_upload_url || '';
              const filename = featuredUrl ? decodeURIComponent(new URL(featuredUrl).pathname.split('/').pop() || 'featured.jpg') : 'featured.jpg';
              setExistingFeatured({
                id: news.feature_image.id!,
                url: featuredUrl,
                filename
              });
              setImagePreview(featuredUrl);
            }

            let originalNewsMediaIds: number[] = [];
            if (news.news_media && news.description) {
              const parser = new DOMParser();
              const doc = parser.parseFromString(news.description, 'text/html');
              const presentUrls = Array.from(doc.querySelectorAll('img')).map((img: Element) => (img as HTMLImageElement).src).filter(Boolean);
              const presentNewsMedia = news.news_media.filter((img: any) => 
                presentUrls.some(pUrl => urlsMatch(pUrl, img.file_upload_url || ''))
              );
              setNewsMediaImages(presentNewsMedia.map((img: any) => {
                const imgUrl = img.file_upload_url || '';
                const filename = imgUrl ? decodeURIComponent(new URL(imgUrl).pathname.split('/').pop() || `news_media-${img.id}.jpg`) : `news_media-${img.id}.jpg`;
                return {
                  id: img.id,
                  url: imgUrl,
                  filename
                };
              }));
              originalNewsMediaIds = presentNewsMedia.map((img: any) => img.id);
            } else {
              setNewsMediaImages([]);
            }

            setOriginalData({
              title: news.title,
              date: news.date,
              description: news.description,
              sidebar: news.sidebar || false,
              meta_title: news.meta_title || '',
              meta_keyword: news.meta_keyword || '',
              meta_description: news.meta_description || '',
              feature_image: news.feature_image?.id || null,
              news_media: originalNewsMediaIds,
            });
          }
        } catch (error) {
          console.error('Failed to fetch news:', error);
          toast.error(t("newsForm.toast.loadError"));
        } finally {
          setLoading(false);
        }
      };
      fetchData();
    } else {
      setLoading(false);
    }
  }, [searchParams, t]);

  useEffect(() => {
    if (description) {
      const parser = new DOMParser();
      const doc = parser.parseFromString(description, 'text/html');
      const presentUrls = Array.from(doc.querySelectorAll('img')).map((img: Element) => (img as HTMLImageElement).src).filter(Boolean);
      setNewsMediaImages((prev) => 
        prev.filter((img) => presentUrls.some((pUrl) => urlsMatch(pUrl, img.url)))
      );
    } else {
      setNewsMediaImages([]);
    }
  }, [description]);

  const handleImageSelect = (selectedImage: SelectedImage) => {
    if (mediaDialogFor === "featured") {
      setExistingFeatured(selectedImage);
      setImagePreview(selectedImage.url);
    } else if (mediaDialogFor === "editor") {
      handleNewsMediaInsert(selectedImage);
    }
    setIsMediaDialogOpen(false);
    setMediaDialogFor(null);
  };

  const handleRemoveFeaturedImage = () => {
    setExistingFeatured(null);
    setImagePreview(null);
  };

  const handleNewsMediaInsert = (selectedImage: SelectedImage) => {
    const imageTag = `<img src="${selectedImage.url}" alt="${selectedImage.filename}" style="max-width: 200px; height: auto;" />`;
    setDescription((prev) => prev + imageTag);
    setNewsMediaImages((prev) => [...prev, selectedImage]);
  };

  const handleSubmit = async () => {
    if (!title || !description || !date) {
      toast.error(t("newsForm.toast.required"));
      return;
    }

    setLoading(true);
    try {
      let usedNewsMedia: number[] = [];
      if (description) {
        const parser = new DOMParser();
        const doc = parser.parseFromString(description, 'text/html');
        const presentUrls = Array.from(doc.querySelectorAll('img')).map((img: Element) => (img as HTMLImageElement).src).filter(Boolean);
        usedNewsMedia = newsMediaImages.filter((img: SelectedImage) => 
          presentUrls.some(pUrl => urlsMatch(pUrl, img.url))
        ).map(img => img.id);
      }

      let data: any = {
        title,
        description,
        date,
        sidebar: sidebarEnabled,
        meta_title: metaTitle,
        meta_keyword: metaKeyword,
        meta_description: metaDescription,
      };

      const currentFeatureId = existingFeatured?.id || null;
      data.feature_image = currentFeatureId;
      data.news_media = usedNewsMedia;

      if (isEdit && originalData) {
        const changedData: any = {};

        if (title !== originalData.title) changedData.title = title;
        if (date !== originalData.date) changedData.date = date;
        if (description !== originalData.description) changedData.description = description;
        if (sidebarEnabled !== originalData.sidebar) changedData.sidebar = sidebarEnabled;
        if (metaTitle !== originalData.meta_title) changedData.meta_title = metaTitle;
        if (metaKeyword !== originalData.meta_keyword) changedData.meta_keyword = metaKeyword;
        if (metaDescription !== originalData.meta_description) changedData.meta_description = metaDescription;

        if (currentFeatureId !== originalData.feature_image) {
          changedData.feature_image = currentFeatureId;
        }

        const sortedCurrentNewsMedia = [...usedNewsMedia].sort((a, b) => a - b);
        const sortedOriginalNewsMedia = [...originalData.news_media].sort((a, b) => a - b);
        if (JSON.stringify(sortedCurrentNewsMedia) !== JSON.stringify(sortedOriginalNewsMedia)) {
          changedData.news_media = usedNewsMedia;
        }

        data = changedData;

        if (Object.keys(data).length === 0) {
          toast.success(t("newsForm.toast.noChanges"));
          return;
        }
      }

      if (isEdit && currentId) {
        await updateNews(currentId, data);
        toast.success(t("newsForm.toast.updateSuccess"));
      } else {
        await createNews(data);
        toast.success(t("newsForm.toast.createSuccess"));
      }
      router.push("/school-admin/frontCMS/news");
    } catch (err: any) {
      const action = isEdit ? t("newsForm.buttons.update").toLowerCase() : t("newsForm.buttons.save").toLowerCase();
      toast.error(t("newsForm.toast.saveError", { action, msg: err?.message || "" }));
    } finally {
      setLoading(false);
    }
  };

  const currentImageName = existingFeatured?.filename || null;

  const formTitle = isEdit ? t("newsForm.title.edit") : t("newsForm.title.add");

  return (
    <Stack gap={4} className="bg-white border border-gray-100 rounded-sm shadow-sm mx-auto py-2 px-2 sm:px-4 relative">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-xl font-semibold text-gray-900">{formTitle}</h2>
      </div>
      {loading && <div className="flex flex-col items-center justify-center gap-3">
          <div className="w-8 h-8 border-3 border-blue-800 border-t-transparent rounded-full animate-spin"></div>
        </div>}
      {!loading && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
          className="space-y-4"
        >
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 space-y-4">
              <FormField label={t("newsForm.fields.title")} required>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t("newsForm.fields.title")}
                  required
                  className="w-full"
                  disabled={loading}
                />
              </FormField>
              <FormField label={t("newsForm.fields.date")} required>
                <Input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  placeholder={t("newsForm.fields.date")}
                  required
                  className="w-full"
                  disabled={loading}
                />
              </FormField>
              <FormField required>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-700 mt-2">{t("newsForm.fields.description")} <span className="text-red-500">*</span></label>
                  <Button
                    type="button"
                    onClick={() => {
                      setMediaDialogFor("editor");
                      setIsMediaDialogOpen(true);
                    }}
                    className="px-2 py-1 text-xs bg-blue-800 hover:bg-blue-900 text-white rounded mt-2"
                    disabled={loading}
                    title={t("newsForm.fields.addMedia")}
                  >
                    {t("newsForm.fields.addMedia")}
                  </Button>
                </div>
                <PresentationEditor
                  value={description}
                  onChange={setDescription}
                  placeholder={t("newsForm.fields.description")}
                  height={200}
                  disabled={loading}
                />
              </FormField>
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 mt-4">
                  <h3 className="text-sm font-medium">{t("newsForm.fields.seoDetail")}</h3>
                  <button
                    type="button"
                    onClick={() => setIsSeoOpen(!isSeoOpen)}
                    className="text-gray-600 hover:text-gray-800"
                    disabled={loading}
                  >
                    {isSeoOpen ? (
                      <Minus className="w-5 h-5" />
                    ) : (
                      <Plus className="w-5 h-5" />
                    )}
                  </button>
                </div>
                {isSeoOpen && (
                  <div className="space-y-4">
                    <FormField label={t("newsForm.fields.metaTitle")}>
                      <Input
                        value={metaTitle}
                        onChange={(e) => setMetaTitle(e.target.value)}
                        placeholder={t("newsForm.fields.metaTitle")}
                        className="w-full"
                        disabled={loading}
                      />
                    </FormField>
                    <FormField label={t("newsForm.fields.metaKeyword")}>
                      <Input
                        value={metaKeyword}
                        onChange={(e) => setMetaKeyword(e.target.value)}
                        placeholder={t("newsForm.fields.metaKeyword")}
                        className="w-full"
                        disabled={loading}
                      />
                    </FormField>
                    <FormField label={t("newsForm.fields.metaDescription")}>
                      <Input
                        value={metaDescription}
                        onChange={(e) => setMetaDescription(e.target.value)}
                        placeholder={t("newsForm.fields.metaDescription")}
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
                  <h3 className="text-sm font-medium">{t("newsForm.fields.sidebarSetting")}</h3>
                  <button
                    type="button"
                    onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                    className="text-gray-600 hover:text-gray-800"
                    disabled={loading}
                  >
                    {isSidebarOpen ? (
                      <Minus className="w-5 h-5" />
                    ) : (
                      <Plus className="w-5 h-5" />
                    )}
                  </button>
                </div>
                {isSidebarOpen && (
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-sm text-gray-700">{t("newsForm.fields.sidebar")}</span>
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
                  <h3 className="text-sm font-medium">{t("newsForm.fields.featuredImage")}</h3>
                  <button
                    type="button"
                    onClick={() => setIsFeaturedImageOpen(!isFeaturedImageOpen)}
                    className="text-gray-600 hover:text-gray-800"
                    disabled={loading}
                  >
                    {isFeaturedImageOpen ? (
                      <Minus className="w-5 h-5" />
                    ) : (
                      <Plus className="w-5 h-5" />
                    )}
                  </button>
                </div>
                {isFeaturedImageOpen && (
                  <FormField label={t("newsForm.fields.featuredImage")}>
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
                            {currentImageName || t("newsForm.fields.selectImage")}
                          </span>
                          <File className="w-4 h-4 text-blue-800" />
                        </button>
                      </div>
                      {imagePreview && (
                        <div className="mt-2 p-2 border border-gray-300 rounded bg-gray-50 shadow-sm">
                          <img
                            src={imagePreview}
                            alt={currentImageName || t("newsForm.fields.featuredImage")}
                            className="w-full h-auto max-h-48 object-contain rounded"
                          />
                          <div className="flex items-center justify-end mt-2">
                            <button
                              type="button"
                              onClick={handleRemoveFeaturedImage}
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
                  {isEdit ? t("newsForm.buttons.update") : t("newsForm.buttons.save")}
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

export default NewsForm;