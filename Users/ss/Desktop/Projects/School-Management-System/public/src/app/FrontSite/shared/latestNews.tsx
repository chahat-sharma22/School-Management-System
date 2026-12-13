'use client';
import { useState, useEffect, useRef } from 'react';
import { fetchNews, NewsData } from '@/shared/services/frontCMS/News/page';

interface NewsItem {
  id: string;
  date: string;
  title: string;
  color?: string;
  url: string;
}

interface SlidingNewsBarProps {
  speed?: number;
  backgroundColor?: string;
}

/* --------------------------------------------------------------- */
/* Helper – build FrontSite URL                                    */
/* --------------------------------------------------------------- */
const FRONTSITE_BASE = '/FrontSite/Pages/'; // adjust if FrontSite is on another domain
const buildFrontSiteUrl = (id: string) => `${FRONTSITE_BASE}news/${id}`;

export const SlidingNewsBar = ({
  speed = 30,
  backgroundColor = '#202C45',
}: SlidingNewsBarProps) => {
  const [newsItems, setNewsItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [offset, setOffset] = useState(0);
  const [totalWidth, setTotalWidth] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  /* ------------------------------------------------------------------ */
  /* 1. Load news */
  /* ------------------------------------------------------------------ */
  useEffect(() => {
    const loadNews = async () => {
      try {
        const newsData: NewsData[] = await fetchNews();
        const mappedItems: NewsItem[] = newsData
          .map((news: NewsData) => ({
            id: news.id.toString(),
            title: news.title,
            date: new Date(news.date).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
            }),
            color: '#d32f2f',
            url: news.url,
          }))
          .filter((item) => item.title && item.date);

        setNewsItems(mappedItems.slice(0, 6));
      } catch (error) {
        console.error('Failed to fetch news:', error);
        setNewsItems([]);
      } finally {
        setLoading(false);
      }
    };
    loadNews();
  }, []);

  /* ------------------------------------------------------------------ */
  /* 2. Measure duplicated content width */
  /* ------------------------------------------------------------------ */
  useEffect(() => {
    if (contentRef.current) {
      setTotalWidth(contentRef.current.scrollWidth / 2);
    }
  }, [newsItems]);

  /* ------------------------------------------------------------------ */
  /* 3. Animation loop */
  /* ------------------------------------------------------------------ */
  useEffect(() => {
    if (!totalWidth || isPaused) return;

    const interval = setInterval(() => {
      setOffset((prev) => {
        const next = prev + 1;
        return next >= totalWidth ? 0 : next;
      });
    }, speed);

    return () => clearInterval(interval);
  }, [totalWidth, speed, isPaused]);

  /* ------------------------------------------------------------------ */
  /* Render */
  /* ------------------------------------------------------------------ */
  if (loading) {
    return (
      <div className="w-full overflow-hidden" style={{ backgroundColor }}>
        <div className="flex items-center h-10 px-2 sm:px-4">
          <div className="flex-shrink-0 bg-red-600 px-3 sm:px-4 h-full flex items-center">
            <span className="text-white font-bold text-xs sm:text-sm whitespace-nowrap">
              Latest News
            </span>
          </div>
          <div className="flex-1 flex items-center justify-center">
            <span className="text-white text-xs sm:text-sm">Loading...</span>
          </div>
        </div>
      </div>
    );
  }

  if (newsItems.length === 0) return null;

  return (
    <div
      className="w-full overflow-hidden"
      style={{ backgroundColor }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="flex items-center h-10 px-2 sm:px-4">
        {/* Fixed label */}
        <div className="flex-shrink-0 bg-red-600 px-3 sm:px-4 h-full flex items-center">
          <span className="text-white font-bold text-xs sm:text-sm whitespace-nowrap">
            Latest News
          </span>
        </div>

        {/* Scrolling container */}
        <div ref={containerRef} className="flex-1 overflow-hidden relative">
          <div
            ref={contentRef}
            className="flex gap-4 sm:gap-6 md:gap-8 whitespace-nowrap"
            style={{
              transform: `translateX(-${offset}px)`,
              transition: 'transform 0.05s linear',
            }}
          >
            {/* Duplicate list for seamless loop */}
            {[...newsItems, ...newsItems].map((item, idx) => (
              <div
                key={`${item.id}-${idx}`}
                className="flex items-center gap-2 sm:gap-3 px-2 sm:px-3 flex-shrink-0 cursor-pointer"
                // ---- NEW CLICK HANDLER ----
                onClick={() => {
                  window.location.href = buildFrontSiteUrl(item.id);
                }}
              >
                {/* Date badge */}
                <span
                  className="text-white font-semibold text-[10px] sm:text-xs px-1.5 py-0.5 sm:px-2 sm:py-1 rounded"
                  style={{ backgroundColor: item.color ?? '#d32f2f' }}
                >
                  {item.date}
                </span>

                {/* Title */}
                <span className="text-white text-xs sm:text-sm line-clamp-1">
                  {item.title}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};