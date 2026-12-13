"use client";
import React from "react";
import { Modal } from "@/components/ui/Modal";
import { HiPlay } from "react-icons/hi";

interface VideoViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  video: any;
  className?: string;
  sectionNames?: string[];
}

const VideoViewModal: React.FC<VideoViewModalProps> = ({
  isOpen,
  onClose,
  video,
  className,
  sectionNames = [],
}) => {
  if (!video) return null;


  // Extract YouTube video ID for embedding
  const getYouTubeVideoId = (url: string) => {
    const match = url.match(
      /(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
    );
    return match ? match[1] : null;
  };

  const videoId = getYouTubeVideoId(video.video_url);
  const embedUrl = videoId ? `https://www.youtube.com/embed/${videoId}` : null;

  const openInYouTube = () => {
    window.open(video.video_url, "_blank");
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="" size="xl" modalClasses={{content:"!p-0 border-none", header: "!p-0 !m-0"}}>
      <div className="flex h-full">
        {/* Video Player Section */}
        <div className="flex-1">
          <div className="relative min-w-2xl w-full h-full bg-black overflow-hidden">
            {embedUrl ? (
              <iframe
                src={embedUrl}
                title={video.title}
                className="w-full h-full"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <div className="flex items-center justify-center h-full bg-gray-800 text-white">
                <div className="text-center">
                  <HiPlay size={48} className="mx-auto mb-4" />
                  <p>Video not available</p>
                  <button
                    onClick={() => window.open("https://www.youtube.com", "_blank")}
                    className="mt-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                  >
                    Open YouTube
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Video Details Section */}
        <div className="w-full border-l border-gray-300 shadow p-4">
          <div className="space-y-4">
            {/* Class */}
            <div>
              <p className="text-gray-900 font-bold">Class </p>
              <p className="text-gray-700">{className || "N/A"}</p>
            </div>

            {/* Sections */}
            <div>
              <p className="text-gray-900 font-bold">Sections </p>
              <p className="text-gray-700">
              {sectionNames.length ? sectionNames.join(", ") : "Loading..."}
              </p>
            </div>

            {/* Title */}
            <div>
              <p className="text-gray-900 font-bold">Title </p>
              <p className="text-gray-700">{video.title}</p>
            </div>

            {/* Description */}
            <div>
              <p className="text-gray-900 font-bold">Description </p>
              <p className="text-gray-600 text-sm leading-relaxed">
                {video.description || "N/A"}
              </p>
            </div>

            {/* Subject */}
            {video.subject && (
              <div>
                <p className="text-gray-900 font-bold">Subject </p>
                <p className="text-gray-700">{video.subject}</p>
              </div>
            )}

            {/* Topic */}
            {video.topic && (
              <div>
                <p className="text-gray-900 font-bold">Topic </p>
                <p className="text-gray-700">{video.topic}</p>
              </div>
            )}

            {/* Created By */}
            <div>
              <p className="text-gray-900 font-bold">Created By </p>
              <p className="text-gray-700">
                {video.created_by || video["tenant."]?.name || "System"}
              </p>
            </div>

            {/* Actions */}
            <div className="pt-12">

            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default VideoViewModal;
