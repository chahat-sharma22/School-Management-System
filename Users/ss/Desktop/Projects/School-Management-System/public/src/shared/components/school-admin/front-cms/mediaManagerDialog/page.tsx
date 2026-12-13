"use client";

import React, { useState, useEffect } from "react";
import Stack from "@/components/ui/Stack";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/forms/FormField";
import { Dialog, DialogTitle, DialogContent, Button } from "@mui/material";
import { Plus, Minus, X } from "lucide-react";
import toast from "react-hot-toast";
import { MediaItem, fetchMediaItems } from "@/shared/services/frontCMS/page";

const MediaManagerDialog: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSelect: (image: { id: number; url: string; filename: string }) => void;
}> = ({ isOpen, onClose, onSelect }) => {
  const [searchKeyword, setSearchKeyword] = useState("");
  const [fileTypeFilter, setFileTypeFilter] = useState("Select");
  const [isMediaOpen, setIsMediaOpen] = useState(true);
  const [selectedImage, setSelectedImage] = useState<{ id: number; url: string; filename: string } | null>(null);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchMedia = async () => {
    setIsLoading(true);
    try {
      const result = await fetchMediaItems();
      setMediaItems(result);
    } catch (error: any) {
      toast.error(`Failed to fetch media: ${error?.message || ""}`);
      setMediaItems([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchMedia();
    }
  }, [isOpen]);

  const getFileType = (filename: string | null): string => {
    if (!filename) return 'other';
    const ext = filename.split('.').pop()?.toLowerCase() || '';
    const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp'];
    const videoExts = ['mp4', 'avi', 'mov', 'wmv', 'flv', 'webm'];

    if (imageExts.includes(ext)) return 'image';
    if (videoExts.includes(ext)) return 'video';
    return 'other';
  };

  const getMediaSrc = (item: MediaItem) => {
    return item.thumbnail_image_url || item.file_upload_url || item.video_upload_url || '/App-logo2.png';
  };

  const getPlayableUrl = (item: MediaItem) => {
    if (item.video_upload_url) return item.video_upload_url;
    return item.file_upload_url || item.thumbnail_image_url || '';
  };

  const isVideoItem = (item: MediaItem) => {
    return getFileType(item.file_name) === 'video' || !!item.video_upload_url;
  };

  const transformedMedia = mediaItems.map((item) => ({
    id: item.id,
    url: isVideoItem(item) ? getPlayableUrl(item) : getMediaSrc(item),
    filename: item.file_name || '',
    isVideo: isVideoItem(item),
    thumbnail: item.thumbnail_image_url,
  }));

  const filteredMedia = transformedMedia.filter((item) => {
    const matchesSearch = searchKeyword === "" || item.filename.toLowerCase().includes(searchKeyword.toLowerCase());
    const fileType = item.isVideo ? "video" : "image";
    const matchesType = fileTypeFilter === "Select" || fileTypeFilter === fileType;
    return matchesSearch && matchesType;
  });

  const handleImageClick = (image: { id: number; url: string; filename: string; isVideo: boolean; thumbnail?: string | null }) => {
    setSelectedImage(image);
  };

  const handleAdd = () => {
    if (selectedImage) {
      onSelect(selectedImage);
    }
    onClose();
  };

  const handleCancel = () => {
    setSelectedImage(null);
    onClose();
  };

  return (
    <Dialog open={isOpen} onClose={handleCancel} maxWidth="lg" fullWidth>
      <DialogTitle>
        <div className="flex justify-between items-center">
          <span>Media Manager</span>
          <span
            onClick={handleCancel}
            className="p-1 text-gray-600 hover:text-gray-800 bg-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </span>
        </div>
      </DialogTitle>
      <DialogContent>
        <Stack gap={4} className="bg-white border border-gray-100 rounded-sm shadow-sm mx-auto py-2 px-2 sm:px-4 relative">
          <div className="space-y-4">
            {isMediaOpen && (
              <>
                <div className="flex flex-col sm:flex-row gap-4">
                  <FormField label="Search By File Name" className="flex-1">
                    <Input
                      value={searchKeyword}
                      onChange={(e) => setSearchKeyword(e.target.value)}
                      placeholder="Enter keyword..."
                      className="w-full"
                    />
                  </FormField>
                  <FormField label="Filter By File Type" className="flex-1">
                    <select
                      value={fileTypeFilter}
                      onChange={(e) => setFileTypeFilter(e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded"
                    >
                      <option value="Select">Select</option>
                      <option value="image">Image</option>
                      <option value="video">Video</option>
                    </select>
                  </FormField>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 max-h-96 overflow-y-auto">
                  {isLoading ? (
                    <div className="col-span-full text-center py-8 text-gray-500">Loading media...</div>
                  ) : (
                    filteredMedia.map((item) => (
                      <div
                        key={item.id}
                        className={`relative border rounded p-2 bg-gray-50 shadow-sm cursor-pointer transition-all duration-200 hover:shadow-md hover:border-gray-400 ${
                          selectedImage?.id === item.id
                            ? "border-2 border-blue-800 shadow-lg"
                            : "border-gray-200"
                        }`}
                        onClick={() => handleImageClick(item)}
                      >
                        {item.isVideo ? (
                          <video
                            src={getPlayableUrl(mediaItems.find((m) => m.id === item.id)!)}
                            poster={item.thumbnail || undefined}
                            className="w-full h-32 object-contain rounded"
                            muted
                          />
                        ) : (
                          <img
                            src={item.url}
                            alt={item.filename || 'Media item'}
                            className="w-full h-32 object-contain rounded"
                          />
                        )}
                        <p className="text-sm text-gray-700 text-center mt-2 truncate">
                          {item.filename}
                        </p>
                      </div>
                    ))
                  )}
                </div>
                {selectedImage && (
                  <div className="flex justify-end gap-2 pt-4 border-t border-gray-200">
                    <Button
                      onClick={handleAdd}
                      variant="contained"
                      color="primary"
                      size="small"
                    >
                      Add
                    </Button>
                    <Button
                      onClick={handleCancel}
                      variant="outlined"
                      color="primary"
                      size="small"
                    >
                      Cancel
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </Stack>
      </DialogContent>
    </Dialog>
  );
};

export default MediaManagerDialog;