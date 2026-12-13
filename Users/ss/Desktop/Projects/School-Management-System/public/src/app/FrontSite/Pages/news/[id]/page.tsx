"use client";

import React, { useEffect, useState } from 'react';
import { fetchNewsById } from '@/shared/services/frontCMS/News/page';
import type { NewsData } from '@/shared/services/frontCMS/News/page';
import Image from 'next/image';
import { useParams } from 'next/navigation';

function formatDate(dateStr: string | undefined): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [yearStr, monthStr, dayStr] = parts;
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const monthName = months[month - 1] || monthStr;
  return `${day} ${monthName} ${year}`;
}

export default function NewsDetail() {
  const params = useParams<{ id: string }>();
  const idParam = params?.id;
  const [news, setNews] = useState<NewsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!idParam) return;
      try {
        const data = await fetchNewsById(Number(idParam));
        if (!data) {
          setError('News not found');
          return;
        }
        setNews(data);
      } catch (e) {
        setError('Failed to load news');
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [idParam]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-purple-900 via-red-900 to-purple-900 p-8 md:p-12 flex items-center justify-center">
        <p className="text-pink-300 animate-pulse">Loading…</p>
      </div>
    );
  }

  if (error || !news) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-purple-900 via-red-900 to-purple-900 p-8 md:p-12 flex items-center justify-center">
        <p className="text-red-400">{error || 'News not found'}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-900 via-red-900 to-purple-900 p-8 md:p-12">
      <article className="prose prose-invert max-w-3xl mx-auto">
        {news.feature_image && (
          <div className="relative w-full h-64 md:h-80 mb-6 rounded-lg overflow-hidden shadow-md">
            <Image
              src={news.feature_image.file_upload_url}
              alt={news.title}
              fill
              className="object-cover"
              priority
            />
          </div>
        )}

        <h1 className="text-2xl md:text-3xl font-bold text-pink-200 mb-2">{news.title}</h1>
        <p className="text-xs text-pink-400 mb-6">{formatDate(news.date)}</p>

        <div dangerouslySetInnerHTML={{ __html: news.description }} />
      </article>
    </div>
  );
}


