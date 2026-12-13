"use client";

import React, { useState, useRef, useEffect } from "react";
import { Trash2 } from "lucide-react";
import MediaManagerDialog from "@/shared/components/school-admin/front-cms/mediaManagerDialog/page";
import { fetchBanners, updateBanner, MediaItem } from "@/shared/services/frontCMS/Banner/page";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

const BannerManager = () => {
  const { t } = useTranslation();
  const [banners, setBanners] = useState<
    {
      id: number;
      name: string;
      isVideo: boolean;
      thumbnail?: string | null;
      imageUrl?: string | null;
      videoUrl?: string | null;
    }[]
  >([]);
  const [isMediaDialogOpen, setIsMediaDialogOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const actions = getModuleActions("Front CMS", "Banner Images")

  const getFileType = (filename: string): string => {
    const ext = filename.split(".").pop()?.toLowerCase() || "";
    const videoExts = ["mp4", "avi", "mov", "wmv", "flv", "webm"];
    if (videoExts.includes(ext)) return "video";
    return "image";
  };

  const loadBanners = async () => {
    try {
      setLoading(true);
      const mediaItems: MediaItem[] = await fetchBanners();
      const mappedBanners = mediaItems.map((item) => {
        const fileType = getFileType(item.file_name);
        const isVideo = !!item.video_upload_url || fileType === "video";
        return {
          id: item.id,
          name: item.file_name,
          isVideo,
          thumbnail: item.thumbnail_image_url,
          imageUrl: !isVideo ? item.file_upload_url || item.thumbnail_image_url : null,
          videoUrl: isVideo ? item.video_upload_url || item.file_upload_url : null
        };
      });
      setBanners(mappedBanners);
    } catch (error) {
      console.error("Failed to fetch banners:", error);
      setBanners([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBanners();
  }, [t]);

  const handleDelete = (id: number) => {
    setItemToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (itemToDelete) {
      try {
        await updateBanner(itemToDelete, false);
        await loadBanners();
      } catch (error) {
        console.error("Failed to update banner:", error);
      }
      setIsDeleteModalOpen(false);
      setItemToDelete(null);
    }
  };

  const handleImageSelect = async (selectedItem: { id: number; url: string; filename: string }) => {
    try {
      await updateBanner(selectedItem.id, true);
      await loadBanners();
      setIsMediaDialogOpen(false);
    } catch (error) {
      console.error("Failed to update banner:", error);
    }
  };

  const handleOpenMediaDialog = () => {
    setIsMediaDialogOpen(true);
  };

  if (loading) {
    return (
      <div className="bg-white p-4 shadow-sm rounded-sm">
        <div className="flex justify-between items-center mb-4 p-4">
          <h2 className="text-lg font-semibold">{t("bannerManager.title")}</h2>
          <button
            onClick={handleOpenMediaDialog}
            className="bg-blue-800 hover:bg-blue-900 text-white px-2 py-1 rounded"
            disabled
          >
            {t("bannerManager.addButton")}
          </button>
        </div>
        <div className="flex flex-col items-center justify-center gap-3">
          <div className="w-8 h-8 border-3 border-blue-800 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white p-4 shadow-sm rounded-sm">
      <div className="flex justify-between items-center mb-4 p-4">
        <h2 className="text-lg font-semibold">{t("bannerManager.title")}</h2>
        {actions?.includes("ADD") &&(<button onClick={handleOpenMediaDialog} className="bg-blue-800 hover:bg-blue-900 text-white px-2 py-1 rounded">
          {t("bannerManager.addButton")}
        </button>)}
      </div>
      {banners.length === 0 ? (
        <div className="p-4 text-center text-gray-500">{t("bannerManager.empty")}</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4 p-4">
          {banners.map((banner) => (
            <div
              key={banner.id}
              className="relative border border-gray-200 rounded-lg p-3 bg-gray-50 shadow-sm group overflow-hidden"
            >
              <div className="relative w-full h-32 rounded-lg overflow-hidden bg-gray-100">
                {banner.isVideo ? (
                  <video
                    src={banner.videoUrl || undefined}
                    poster={banner.thumbnail || undefined}
                    className="w-full h-full object-contain"
                    muted
                  />
                ) : (
                  <img
                    src={banner.imageUrl || banner.thumbnail || "/App-logo2.png"}
                    alt={banner.name}
                    className="w-full h-full object-contain"
                  />
                )}
              </div>
              <p className="text-center text-sm mt-3 truncate">{banner.name}</p>
              <div className="absolute -inset-1 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                {actions?.includes("DELETE") && (<button
                  onClick={() => handleDelete(banner.id)}
                  className="text-white bg-red-600 hover:bg-red-700 p-2 rounded-full transition-colors"
                >
                  <Trash2 className="w-5 h-5" />
                </button>)}
              </div>
            </div>
          ))}
        </div>
      )}
      <MediaManagerDialog
        isOpen={isMediaDialogOpen}
        onClose={() => setIsMediaDialogOpen(false)}
        onSelect={handleImageSelect}
      />
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black/40 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg max-w-sm w-full">
            <h2 className="text-lg font-semibold text-slate-800">{t("bannerManager.modal.deleteTitle")}</h2>
            <p className="mt-2 text-sm text-slate-600">{t("bannerManager.modal.deleteMessage")}</p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors"
              >
                {t("bannerManager.modal.cancel")}
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 transition-colors"
              >
                {t("bannerManager.modal.confirm")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BannerManager;
