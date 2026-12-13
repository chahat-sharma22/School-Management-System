"use client";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FaPhotoVideo } from "react-icons/fa";
import { MdOutlineSlowMotionVideo } from "react-icons/md";

import { FormField } from "@/components/forms/FormField";
import AddVideoTutorialForm from "@/components/forms/VideoTutorialForm";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { Modal } from "@/components/ui/Modal";
import Toast from "@/components/ui/Toast";
import VideoCard from "@/components/ui/VideoCard";
import VideoViewModal from "@/components/ui/ViewVideoModal";
import { fetchClasses, fetchSectionIdsForClass, readClassSectionsByIds } from "@/lib/api/academics/classes";
import { listVideoTutorials, deleteVideoTutorial, readVideoTutorial } from "@/lib/api/download-center/video-tutorial";
import FormInput from "@/shared/core/FormInput";
import { useTranslation } from "react-i18next";

const PER_PAGE = 12;

const VideoList: React.FC = () => {
  const { t } = useTranslation();

  const [videos, setVideos] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState(0);

  const [selectedClassId, setSelectedClassId] = useState<number | null>(null);
  const [selectedSectionId, setSelectedSectionId] = useState<number | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>("");

  const [classOptions, setClassOptions] = useState<any[]>([]);
  const [sectionOptions, setSectionOptions] = useState<any[]>([]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editVideo, setEditVideo] = useState<any>(null);

  const [currentPage, setCurrentPage] = useState(1);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteItem, setDeleteItem] = useState<any>(null);

  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewItem, setViewItem] = useState<any>(null);
  const [viewSections, setViewSections] = useState<string[]>([]);

  useEffect(() => {
    const loadClasses = async () => {
      try {
        const response = await fetchClasses();
        const classes = Array.isArray(response) ? response : response?.result || [];
        setClassOptions(classes);
      } catch (error) {
        console.error("Error loading classes:", error);
      }
    };
    loadClasses();
  }, []);

  useEffect(() => {
    const loadSectionsForClass = async () => {
      if (!selectedClassId) {
        setSectionOptions([]);
        setSelectedSectionId(null);
        return;
      }

      try {
        const sectionIdsResponse = await fetchSectionIdsForClass(selectedClassId);
        const sectionIds = Array.isArray(sectionIdsResponse) ? sectionIdsResponse : sectionIdsResponse?.result || [];

        if (sectionIds.length === 0) {
          setSectionOptions([]);
          setSelectedSectionId(null);
          return;
        }

        const sectionsResponse = await readClassSectionsByIds(sectionIds);
        const sections = Array.isArray(sectionsResponse) ? sectionsResponse : sectionsResponse?.result || [];

        const formattedSections = sections.map((section: any) => ({
          id: section.section,
          name: section["section."].name
        }));

        setSectionOptions(formattedSections);
      } catch (error) {
        console.error("Error loading sections for class:", error);
        setSectionOptions([]);
        setSelectedSectionId(null);
      }
    };

    loadSectionsForClass();
  }, [selectedClassId]);

  const fetchVideos = async (page = 1) => {
    try {
      const offset = (page - 1) * PER_PAGE;

      const { result, count } = await listVideoTutorials({
        classId: selectedClassId ?? null,
        sectionId: selectedSectionId ?? null,
        searchQuery: searchQuery.trim() || null,
        offset,
        limit: PER_PAGE
      });

      setVideos(result);
      setTotalCount(count);
      setCurrentPage(page);
    } catch (e) {
      console.error("Error fetching videos:", e);
    }
  };

  useEffect(() => {
    fetchVideos(1);
  }, []);

  const handleSearch = () => {
    fetchVideos(1);
  };

  const handleVideoAdded = () => {
    setIsModalOpen(false);
    fetchVideos(1);
    toast.custom((tItem) => (
      <Toast type="info" message={t("videoList.toast.created")} onClose={() => toast.dismiss(tItem.id)} />
    ));
  };

  const handleVideoUpdated = () => {
    setEditModalOpen(false);
    fetchVideos(currentPage);
    toast.custom((tItem) => (
      <Toast type="info" message={t("videoList.toast.updated")} onClose={() => toast.dismiss(tItem.id)} />
    ));
  };

  const handleDelete = (video: any) => {
    setDeleteItem(video);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteItem) return;
    try {
      await deleteVideoTutorial(deleteItem.id);
      setDeleteModalOpen(false);
      setDeleteItem(null);
      fetchVideos(currentPage);
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("videoList.toast.deleted")}
          subText={`${t("videoList.toast.deletedSub")}`}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } catch (error) {
      console.error("Error deleting video:", error);
    }
  };

  const handleEdit = async (video: any) => {
    try {
      const response = await readVideoTutorial(video.id);
      const result = Array.isArray(response) ? response : response?.result || [];

      const fullVideo = result.map((item: any) => ({
        ...item,
        class: item["class_."]?.name || "Unknown"
      }));

      if (fullVideo.length > 0) {
        setEditVideo(fullVideo[0]);
        setEditModalOpen(true);
      }
    } catch (error) {
      console.error("Error fetching video details for edit:", error);
      toast.custom((tItem) => (
        <Toast type="error" message={t("videoList.toast.loadError")} onClose={() => toast.dismiss(tItem.id)} />
      ));
    }
  };

  const handleView = async (video: any) => {
    try {
      setViewItem(video);
      setViewSections([]);

      if (video.class_ && Array.isArray(video.sections) && video.sections.length > 0) {
        const sectionIdsResponse = await fetchSectionIdsForClass(video.class_);
        const sectionIds = Array.isArray(sectionIdsResponse) ? sectionIdsResponse : sectionIdsResponse?.result || [];

        if (sectionIds.length > 0) {
          const sectionsResponse = await readClassSectionsByIds(sectionIds);
          const sections = Array.isArray(sectionsResponse) ? sectionsResponse : sectionsResponse?.result || [];

          const matchedSections = sections
            .filter((sec: any) => video.sections.includes(sec.section))
            .map((sec: any) => sec["section."].name);

          setViewSections(matchedSections);
        }
      }

      setViewModalOpen(true);
    } catch (error) {
      console.error("Error loading video sections:", error);
      setViewSections([]);
      setViewModalOpen(true);
    }
  };

  const totalPages = Math.ceil(totalCount / PER_PAGE);
  const startItem = (currentPage - 1) * PER_PAGE + 1;
  const endItem = Math.min(currentPage * PER_PAGE, totalCount);

  return (
    <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-[#4E99AD]/10 text-[#4E99AD] w-14 h-14 flex items-center justify-center">
            <FaPhotoVideo size={30} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {t("videoList.title")}
            </h2>
            <div className="text-sm font-normal tracking-wide text-gray-400 mt-1.5">{t("videoList.subtitle")}</div>
          </div>
        </div>
        <button
          className="bg-[#4E99AD] text-white px-6 py-1.5 rounded shadow hover:bg-[#4E99AD]/80 transition-all"
          onClick={() => setIsModalOpen(true)}
        >
          {t("videoList.addButton")}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <FormField label={t("videoList.filters.classLabel")}>
          <FormInput
            type="select"
            value={selectedClassId !== null ? selectedClassId.toString() : ""}
            onChange={(val) => setSelectedClassId(val ? parseInt(val as string) : null)}
            placeholder={t("videoList.filters.classPlaceholder")}
            options={classOptions.map((cls) => ({
              value: cls.id.toString(),
              label: cls.name
            }))}
          />
        </FormField>

        <FormField label={t("videoList.filters.sectionLabel")}>
          <FormInput
            type="select"
            value={selectedSectionId !== null ? selectedSectionId.toString() : ""}
            onChange={(val) => setSelectedSectionId(val ? parseInt(val as string) : null)}
            placeholder={t("videoList.filters.sectionPlaceholder")}
            options={sectionOptions.map((section) => ({
              value: section.id.toString(),
              label: section.name
            }))}
            disabled={!selectedClassId}
          />
        </FormField>

        <FormField label={t("videoList.filters.searchLabel")}>
          <input
            type="text"
            placeholder={t("videoList.filters.searchPlaceholder")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm"
          />
        </FormField>

        <div className="col-span-1 md:col-span-3 flex justify-end">
          <button
            onClick={handleSearch}
            className="bg-[#4E99AD] text-white px-4 py-1.5 rounded shadow hover:bg-[#4E99AD]/80 transition-all w-auto mb-2"
          >
            {t("videoList.filters.searchButton")}
          </button>
        </div>
      </div>

      {videos.length === 0 ? (
        <p className="text-center text-gray-500 mt-6">{t("videoList.noVideos")}</p>
      ) : (
        <>
          <div className="flex flex-row gap-8 mt-4 flex-wrap justify-start">
            {videos.map((video) => (
              <VideoCard
                key={video.id}
                title={video.title}
                videoUrl={video.video_url}
                thumbnail_url={video.thumbnail_url}
                onView={() => handleView(video)}
                onEdit={() => handleEdit(video)}
                onDelete={() => handleDelete(video)}
              />
            ))}
          </div>
        </>
      )}

      {totalPages > 0 && (
        <div className="flex justify-between items-center mt-6">
          <div className="text-sm text-gray-500">
            {t("videoList.pagination.showing")} {startItem}-{endItem} {t("videoList.pagination.of")} {totalCount}
          </div>
          <div className="flex gap-2">
            <button
              disabled={currentPage === 1}
              onClick={() => fetchVideos(currentPage - 1)}
              className="px-3 py-1 rounded-md text-white bg-[#4E99AD] disabled:bg-gray-300 disabled:text-gray-500"
            >
              {t("videoList.pagination.prev")}
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => fetchVideos(page)}
                className={`px-3 py-1 rounded-md ${
                  currentPage === page ? "bg-[#4E99AD] text-white" : "bg-gray-300 text-gray-700"
                }`}
              >
                {page}
              </button>
            ))}
            <button
              disabled={currentPage === totalPages}
              onClick={() => fetchVideos(currentPage + 1)}
              className="px-3 py-1 rounded-md text-white bg-[#4E99AD] disabled:bg-gray-300 disabled:text-gray-500"
            >
              {t("videoList.pagination.next")}
            </button>
          </div>
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={t("videoList.modals.add.title")}
        subTitle={t("videoList.modals.add.subtitle")}
        size="xl"
        icon={<MdOutlineSlowMotionVideo size={28} />}
      >
        <AddVideoTutorialForm onSuccess={handleVideoAdded} />
      </Modal>

      <Modal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title={t("videoList.modals.edit.title")}
        subTitle={t("videoList.modals.edit.subtitle")}
        size="xl"
        icon={<MdOutlineSlowMotionVideo size={28} />}
      >
        <AddVideoTutorialForm video={editVideo} onSuccess={handleVideoUpdated} />
      </Modal>

      <VideoViewModal
        isOpen={viewModalOpen}
        onClose={() => setViewModalOpen(false)}
        video={viewItem}
        className={classOptions.find((cls) => cls.id === viewItem?.class_)?.name || "N/A"}
        sectionNames={viewSections}
      />

      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("videoList.modals.delete.title")}
        message={t("videoList.modals.delete.message", { title: deleteItem?.title || "" })}
        confirmLabel={t("videoList.modals.delete.confirm")}
        cancelLabel={t("videoList.modals.delete.cancel")}
        type="delete"
      />
    </section>
  );
};

export default VideoList;
