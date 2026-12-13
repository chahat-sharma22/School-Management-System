"use client";

import React from "react";

import { HiPencil, HiEye, HiTrash } from "react-icons/hi";

interface VideoCardProps {
  title: string;
  videoUrl: string;
  thumbnail_url: string;
  onEdit: () => void;
  onView: () => void;
  onDelete: () => void;
}

const getYouTubeThumbnail = (url: string) => {
  const videoIdMatch = url.match(
    /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/
  );
  return videoIdMatch
    ? `https://img.youtube.com/vi/${videoIdMatch[1]}/0.jpg`
    : "https://via.placeholder.com/320x180?text=No+Thumbnail";
};

const VideoCard: React.FC<VideoCardProps> = ({ title, videoUrl, thumbnail_url, onEdit, onView, onDelete }) => {
  const url = getYouTubeThumbnail(videoUrl);
  const thumbnail =
    url === "https://via.placeholder.com/320x180?text=No+Thumbnail"
      ? thumbnail_url
      : url;
  


  const actions = [
    {
      title: "Edit",
      onClick: onEdit,
      icon: HiPencil,
      hoverColor: "group-hover:text-green-500"
    },
    {
      title: "View",
      onClick: onView,
      icon: HiEye,
      hoverColor: "group-hover:text-blue-500"
    },
    {
      title: "Delete",
      onClick: onDelete,
      icon: HiTrash,
      hoverColor: "group-hover:text-red-500"
    }
  ];

  return (
    <div className="w-64 rounded-lg overflow-hidden shadow-md relative group">
      <img src={thumbnail || url} alt={title} className="w-full h-40 object-cover" />
      <div
        className="absolute inset-0 bg-black/60 flex items-center justify-center gap-5 
        opacity-0 group-hover:opacity-100 transition-opacity"
      >
        {actions.map(({ title, onClick, icon: Icon, hoverColor }) => (
          <button
            key={title}
            onClick={onClick}
            title={title}
            className={`cursor-pointer bg-white p-2 rounded-full text-gray-600 hover:${hoverColor}`}
          >
            <Icon size={20} />
          </button>
        ))}
      </div>
      <div className="p-2">
        <p className="text-sm font-medium text-center truncate">{title}</p>
      </div>
    </div>
  );
};

export default VideoCard;
