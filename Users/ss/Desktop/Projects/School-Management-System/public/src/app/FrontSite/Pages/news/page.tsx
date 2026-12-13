'use client';

import React, { useEffect, useState } from 'react';
import { fetchNews } from '@/shared/services/frontCMS/News/page';
import type { NewsData } from '@/shared/services/frontCMS/News/page';
import Link from 'next/link';
import Image from 'next/image';

const stripHtml = (html: string): string => {
  if (typeof document !== 'undefined') {
    const div = document.createElement('div');
    div.innerHTML = html;
    return div.textContent?.trim() || '';
  }
  return html.replace(/<[^>]*>/g, '').trim();
};

const formatDate = (dateStr: string | undefined): string => {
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
};

type NewsItemProps = {
  news: NewsData;
};

const NewsItem: React.FC<NewsItemProps> = ({ news }) => {
  const img =
    news.feature_image?.file_upload_url ||
    news.news_media?.[0]?.file_upload_url ||
    null;

  const plainDesc = stripHtml(news.description || 'No description available.');

  return (
    <div className="flex gap-6 mb-10 group">
      {img && (
        <Link href={`/FrontSite/Pages/news/${news.id}`} className="flex-shrink-0">
          <div className="w-28 h-28 md:w-36 md:h-36 relative overflow-hidden rounded-lg shadow-md">
            <Image
              src={img}
              alt={news.title}
              fill
              className="object-cover transition-transform group-hover:scale-105"
            />
          </div>
        </Link>
      )}

      <div className="flex-1">
        <Link href={`/FrontSite/Pages/news/${news.id}`} className="block">
          <h3 className="text-lg md:text-xl font-semibold text-pink-300 mb-1 group-hover:text-pink-100 transition-colors">
            {news.title}
          </h3>
        </Link>

        <p className="text-xs text-pink-400 mb-2">{formatDate(news.date)}</p>

        <p className="text-pink-200 text-sm leading-relaxed line-clamp-3">
          {plainDesc}
        </p>
      </div>
    </div>
  );
};

export default function SchoolNewsUI() {
  const [newsList, setNewsList] = useState<NewsData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadNews = async () => {
      try {
        const data = await fetchNews(); // <-- returns NewsData[]
        setNewsList(data);
      } catch (err) {
        setError('Failed to load news. Please try again later.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadNews();
  }, []);
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-purple-900 via-red-900 to-purple-900 p-8 md:p-12 flex items-center justify-center">
        <p className="text-pink-300 animate-pulse">Loading news…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-purple-900 via-red-900 to-purple-900 p-8 md:p-12 flex items-center justify-center">
        <p className="text-red-400">{error}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-900 via-red-900 to-purple-900 p-8 md:p-12">
      <div className="max-w-4xl mx-auto">
        <div className="space-y-1 mb-12">
          <div className="h-1 w-12 bg-pink-400"></div>
          <h2 className="text-2xl md:text-3xl font-bold text-pink-300 mt-2">
            School News
          </h2>
        </div>
        <div className="space-y-12">
          {newsList.length === 0 ? (
            <p className="text-pink-200">No news available at the moment.</p>
          ) : (
            newsList.map((item) => <NewsItem key={item.id} news={item} />)
          )}
        </div>
        <div className="mt-16 pt-8 border-t border-pink-300 border-opacity-30">
          <p className="text-pink-200 text-xs opacity-70">
            School News Bulletin – Updated regularly with important announcements
          </p>
        </div>
      </div>
    </div>
  );
}