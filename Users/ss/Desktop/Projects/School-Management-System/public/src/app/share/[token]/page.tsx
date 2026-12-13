"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import { FaFilePdf } from "react-icons/fa";
import { fetchSharedContentForURL } from "@/lib/api/download-center/upload-share-content";

const SharePage: React.FC = (): React.ReactElement => {
  const params = useParams();
  const tokenParam = Array.isArray(params.token) ? params.token[0] : params.token;
  const shareToken = tokenParam ? decodeURIComponent(tokenParam) : undefined;

  const [sharedContent, setSharedContent] = useState<any>(null);
  const [isExpired, setIsExpired] = useState<boolean>(false);
  const [youtubeTitles, setYoutubeTitles] = useState<{ [key: string]: string }>({});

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

  useEffect(() => {
    const loadSharedContent = async () => {
      if (!shareToken) return;

      try {
        const response = await fetchSharedContentForURL({ shareToken });
        setSharedContent(response);

        const today = new Date();
        const [day, month, year] = response.shareInfo.valid_upto.split("/");
        const validUpto = new Date(Number(year), Number(month) - 1, Number(day));
        setIsExpired(validUpto < today);

        // Fetch YouTube titles
        const titles: { [key: string]: string } = {};
        for (const content of response.contents) {
          if (content.video_url) {
            titles[content.id] = await fetchYouTubeTitle(content.video_url);
          }
        }
        setYoutubeTitles(titles);
      } catch (error) {
        setIsExpired(true);
        setSharedContent(null);
      }
    };

    loadSharedContent();
  }, [shareToken]);

  if (!shareToken || isExpired) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="max-w-md w-full space-y-6 p-8 bg-white rounded-xl shadow-lg text-center">
          <Image
            src="/App-logo2.png"
            alt="School Logo"
            width={60}
            height={60}
            className="mx-auto object-contain"
            priority
          />
          <h1 className="mt-6 text-2xl font-extrabold text-gray-900">Link Invalid or Expired</h1>
          <p className="text-gray-600">Sorry, this link is invalid or expired. Please contact the school admin.</p>
        </div>
      </div>
    );
  }

  if (!sharedContent) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-500 text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="max-w-2xl w-full space-y-6 p-8 bg-white rounded-xl shadow-lg">
        {/* Logo */}
        <div className="flex items-center">
          <Image src="/App-logo2.png" alt="App Logo" width={36} height={36} className="object-contain" priority /><span className="ml-4 text-xl font-bold">School</span>
        </div>

        {/* Title */}
        <h1 className="mt-2 text-xl font-extrabold text-gray-600">{sharedContent.shareInfo.title}</h1>

        {/* Upload Date | Valid Upto | Shared By */}
        <div className="flex flex-wrap gap-6 text-sm text-gray-600">
          <p>
            <span className="font-semibold text-black">Upload Date :</span> {sharedContent.shareInfo.share_date}
          </p>
          <p>
            <span className="font-semibold text-black">Valid Upto :</span> {sharedContent.shareInfo.valid_upto}
          </p>
          <p>
            <span className="font-semibold text-black">Shared By :</span> {sharedContent.shareInfo.shared_by}
          </p>
        </div>

        {/* Documents */}
        <div className="p-4 border border-gray-200 rounded-lg shadow-sm bg-white">
          <ul className="space-y-2">
            {sharedContent.contents.map((content: any) => (
              <li key={content.id} className="flex items-center justify-between border-b border-gray-300 pb-2 last:border-b-0">
                {content.attachment_filename ? (
                  <p className="flex items-center space-x-2">
                    <span className="text-red-400 mr-2">
                      <FaFilePdf size={30} />
                    </span>
                    <a href={content.attachment_url} target="_blank" rel="noopener noreferrer" className="text-blue-800 hover:text-blue-800">
                      {content.attachment_filename}
                    </a>
                  </p>
                ) : (
                  <p className="flex items-center space-x-2">
                    {content.thumbnail_url && (
                      <img src={content.thumbnail_url} alt={content.thumbnail_filename} className="w-6 h-6 object-cover rounded" />
                    )}
                    {content.video_url ?(<a href={content.video_url} target="_blank" rel="noopener noreferrer" className="text-blue-800 hover:text-blue-800">
                      {youtubeTitles[content.id] || "Loading..."}
                    </a>) : (<a href={content.video_file_url} target="_blank" rel="noopener noreferrer" className="text-blue-800 hover:text-blue-800">
                      {content.video_file_filename || "Loading..."}
                    </a>)}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default SharePage;