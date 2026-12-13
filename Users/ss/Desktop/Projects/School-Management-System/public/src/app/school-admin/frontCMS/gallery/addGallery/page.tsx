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
import { fetchGalleryById, createGallery, updateGallery } from "@/shared/services/frontCMS/Gallery/page";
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

const GalleryForm: React.FC = () => {
  const { t } = useTranslation();
  const [title, setTitle] = useState("");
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
  const [mediaDialogFor, setMediaDialogFor] = useState<"featured" | "gallery" | "editor" | null>(null);
  const [mediaImages, setMediaImages] = useState<SelectedImage[]>([]);
  const [galleryImages, setGalleryImages] = useState<SelectedImage[]>([]);
  const [isEdit, setIsEdit] = useState(false);
  const [currentId, setCurrentId] = useState<number | null>(null);
  const [originalData, setOriginalData] = useState<any>(null);

  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const galleryId = searchParams.get('id');
    if (galleryId) {
      const fetchData = async () => {
        try {
          setLoading(true);
          const gallery = await fetchGalleryById(Number(galleryId));
          if (gallery) {
            setTitle(gallery.title);
            setDescription(gallery.description);
            setSidebarEnabled(gallery.sidebar || false);
            setMetaTitle(gallery.meta_title || '');
            setMetaKeyword(gallery.meta_keyword || '');
            setMetaDescription(gallery.meta_description || '');
            setIsEdit(true);
            setCurrentId(Number(galleryId));

            if (gallery.featured_image) {
              const featuredUrl = gallery.featured_image.file_upload_url || '';
              const filename = featuredUrl ? decodeURIComponent(new URL(featuredUrl).pathname.split('/').pop() || 'featured.jpg') : 'featured.jpg';
              setExistingFeatured({
                id: gallery.featured_image.id!,
                url: featuredUrl,
                filename
              });
              setImagePreview(featuredUrl);
            }

            let originalMediaIds: number[] = [];
            if (gallery.media && gallery.description) {
              const parser = new DOMParser();
              const doc = parser.parseFromString(gallery.description, 'text/html');
              const presentUrls = Array.from(doc.querySelectorAll('img')).map((img: Element) => (img as HTMLImageElement).src).filter(Boolean);
              const presentMedia = gallery.media.filter((img: any) => 
                presentUrls.some(pUrl => urlsMatch(pUrl, img.file_upload_url || ''))
              );
              setMediaImages(presentMedia.map((img: any) => {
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
              setMediaImages([]);
            }

            let originalGalleryImagesIds: number[] = [];
            if (gallery.gallery_images) {
              setGalleryImages(gallery.gallery_images.map((img: any) => {
                const imgUrl = img.file_upload_url || '';
                const filename = imgUrl ? decodeURIComponent(new URL(imgUrl).pathname.split('/').pop() || `image-${img.id}.jpg`) : `image-${img.id}.jpg`;
                return {
                  id: img.id,
                  url: imgUrl,
                  filename
                };
              }));
              originalGalleryImagesIds = gallery.gallery_images.map((img: any) => img.id);
            }

            setOriginalData({
              title: gallery.title,
              description: gallery.description,
              sidebar: gallery.sidebar || false,
              meta_title: gallery.meta_title || '',
              meta_keyword: gallery.meta_keyword || '',
              meta_description: gallery.meta_description || '',
              featured_image: gallery.featured_image?.id || null,
              media: originalMediaIds,
              gallery_images: originalGalleryImagesIds,
            });
          }
        } catch (error) {
          console.error('Failed to fetch gallery:', error);
          toast.error(t("galleryForm.toast.loadError"));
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
      setMediaImages((prev) => 
        prev.filter((img) => presentUrls.some((pUrl) => urlsMatch(pUrl, img.url)))
      );
    } else {
      setMediaImages([]);
    }
  }, [description]);

  const handleImageSelect = (selectedImage: SelectedImage) => {
    if (mediaDialogFor === "featured") {
      setExistingFeatured(selectedImage);
      setImagePreview(selectedImage.url);
    } else if (mediaDialogFor === "gallery") {
      setGalleryImages((prev) => [...prev, selectedImage]);
    } else if (mediaDialogFor === "editor") {
      handleMediaInsert(selectedImage);
    }
    setIsMediaDialogOpen(false);
    setMediaDialogFor(null);
  };

  const handleRemoveFeaturedImage = () => {
    setExistingFeatured(null);
    setImagePreview(null);
  };

  const handleRemoveGalleryImage = (index: number) => {
    setGalleryImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMediaInsert = (selectedImage: SelectedImage) => {
    const imageTag = `<img src="${selectedImage.url}" alt="${selectedImage.filename}" style="max-width: 200px; height: auto;" />`;
    setDescription((prev) => prev + imageTag);
    setMediaImages((prev) => [...prev, selectedImage]);
  };

  const handleSubmit = async () => {
    if (!title || !description) {
      toast.error(t("galleryForm.toast.required"));
      return;
    }

    setLoading(true);
    try {
      let usedMedia: number[] = [];
      if (description) {
        const parser = new DOMParser();
        const doc = parser.parseFromString(description, 'text/html');
        const presentUrls = Array.from(doc.querySelectorAll('img')).map((img: Element) => (img as HTMLImageElement).src).filter(Boolean);
        usedMedia = mediaImages.filter((img: SelectedImage) => 
          presentUrls.some(pUrl => urlsMatch(pUrl, img.url))
        ).map(img => img.id);
      }

      const currentFeatureId = existingFeatured?.id || null;
      const currentGalleryIds = galleryImages.map(img => img.id);

      let data: any = {
        title,
        description,
        sidebar: sidebarEnabled,
        meta_title: metaTitle,
        meta_keyword: metaKeyword,
        meta_description: metaDescription,
      };

      data.featured_image = currentFeatureId;
      data.media = usedMedia;
      data.gallery_images = currentGalleryIds;

      if (isEdit && originalData) {
        const changedData: any = {};

        if (title !== originalData.title) changedData.title = title;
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

        const sortedCurrentGallery = [...currentGalleryIds].sort((a, b) => a - b);
        const sortedOriginalGallery = [...originalData.gallery_images].sort((a, b) => a - b);
        if (JSON.stringify(sortedCurrentGallery) !== JSON.stringify(sortedOriginalGallery)) {
          changedData.gallery_images = currentGalleryIds;
        }

        data = changedData;

        if (Object.keys(data).length === 0) {
          toast.success(t("galleryForm.toast.noChanges"));
          return;
        }
      }

      if (isEdit && currentId) {
        await updateGallery(currentId, data);
        toast.success(t("galleryForm.toast.updateSuccess"));
      } else {
        await createGallery(data);
        toast.success(t("galleryForm.toast.createSuccess"));
      }
      router.push("/school-admin/frontCMS/gallery");
    } catch (err: any) {
      const action = isEdit ? t("galleryForm.buttons.update").toLowerCase() : t("galleryForm.buttons.save").toLowerCase();
      toast.error(t("galleryForm.toast.saveError", { action, msg: err?.message || "" }));
    } finally {
      setLoading(false);
    }
  };

  const currentImageName = existingFeatured?.filename || null;

  const formTitle = isEdit ? t("galleryForm.title.edit") : t("galleryForm.title.add");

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
              <FormField label={t("galleryForm.fields.title")} required>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t("galleryForm.fields.title")}
                  required
                  className="w-full"
                  disabled={loading}
                />
              </FormField>
              <FormField required>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-700 mt-2">{t("galleryForm.fields.description")} <span className="text-red-500">*</span></label>
                  <Button
                    type="button"
                    onClick={() => {
                      setMediaDialogFor("editor");
                      setIsMediaDialogOpen(true);
                    }}
                    className="px-2 py-1 text-xs bg-blue-800 hover:bg-blue-900 text-white rounded mt-2"
                    disabled={loading}
                    title={t("galleryForm.fields.addMedia")}
                  >
                    {t("galleryForm.fields.addMedia")}
                  </Button>
                </div>
                <PresentationEditor
                  value={description}
                  onChange={setDescription}
                  placeholder={t("galleryForm.fields.description")}
                  height={200}
                  disabled={loading}
                />
              </FormField>
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 mt-4">
                  <h3 className="text-sm font-medium">{t("galleryForm.fields.galleryImages")}</h3>
                  <Button
                    type="button"
                    onClick={() => {
                      setMediaDialogFor("gallery");
                      setIsMediaDialogOpen(true);
                    }}
                    className="px-2 py-1 text-xs bg-blue-800 hover:bg-blue-900 text-white rounded"
                    disabled={loading}
                  >
                    {t("galleryForm.fields.addImages")}
                  </Button>
                </div>
                {galleryImages.length > 0 && (
                  <div className="flex flex-wrap gap-3">
                    {galleryImages.map((image, index) => (
                      <div key={index} className="relative w-32 h-32 bg-gray-50 border border-gray-300 rounded group cursor-pointer overflow-hidden">
                        <img 
                          src={image.url} 
                          alt={image.filename} 
                          className="w-full h-full object-cover rounded" 
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => handleRemoveGalleryImage(index)}
                            className="text-white hover:text-white p-2 rounded-full bg-black/20"
                            disabled={loading}
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                        <div className="absolute bottom-0 left-0 right-0 bg-white bg-opacity-50 text-black text-xs p-1 truncate">
                          {image.filename}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 mt-4">
                  <h3 className="text-sm font-medium">{t("galleryForm.fields.seoDetail")}</h3>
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
                    <FormField label={t("galleryForm.fields.metaTitle")}>
                      <Input
                        value={metaTitle}
                        onChange={(e) => setMetaTitle(e.target.value)}
                        placeholder={t("galleryForm.fields.metaTitle")}
                        className="w-full"
                        disabled={loading}
                      />
                    </FormField>
                    <FormField label={t("galleryForm.fields.metaKeyword")}>
                      <Input
                        value={metaKeyword}
                        onChange={(e) => setMetaKeyword(e.target.value)}
                        placeholder={t("galleryForm.fields.metaKeyword")}
                        className="w-full"
                        disabled={loading}
                      />
                    </FormField>
                    <FormField label={t("galleryForm.fields.metaDescription")}>
                      <Input
                        value={metaDescription}
                        onChange={(e) => setMetaDescription(e.target.value)}
                        placeholder={t("galleryForm.fields.metaDescription")}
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
                  <h3 className="text-sm font-medium">{t("galleryForm.fields.sidebarSetting")}</h3>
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
                    <span className="text-sm text-gray-700">{t("galleryForm.fields.sidebar")}</span>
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
                  <h3 className="text-sm font-medium">{t("galleryForm.fields.featuredImage")}</h3>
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
                  <FormField label={t("galleryForm.fields.featuredImage")}>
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
                            {currentImageName || t("galleryForm.fields.selectImage")}
                          </span>
                          <File className="w-4 h-4 text-blue-800" />
                        </button>
                      </div>
                      {imagePreview && (
                        <div className="mt-2 p-2 border border-gray-300 rounded bg-gray-50 shadow-sm">
                          <img
                            src={imagePreview}
                            alt={currentImageName || t("galleryForm.fields.featuredImage")}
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
                  {isEdit ? t("galleryForm.buttons.update") : t("galleryForm.buttons.save")}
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

export default GalleryForm;