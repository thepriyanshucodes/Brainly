import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { VideoIcon, TwitterIcon, WebsiteIcon, DustbinIcon, LockIcon, GlobeIcon, InstagramIcon } from './../../src/assets/icon.tsx'; 
import { TweetSkeleton } from 'react-tweet';
import { TweetErrorBoundary } from './../TweetErrorBoundary.tsx'; 
import { getYouTubeId, getTweetId } from "./../util.tsx";

const LazyTweet = lazy(() =>
  import('react-tweet').then((mod) => ({ default: mod.Tweet }))
);

interface CardProps {
  id: string | number;
  title: string;
  link: string;
  type: 'youtube' | 'twitter' | 'document' | 'instagram';
  tags?: string[];
  is_public: boolean;
  onDelete?: (id: string | number) => void;
  onToggleVisibility?: (id: string | number, nextPublicState: boolean) => void;
}

export const CardSkeleton: React.FC = () => {
  return (
    <div className="group relative w-full max-w-sm border border-slate-200 bg-white rounded-2xl shadow-sm overflow-hidden flex flex-col h-70 animate-pulse">
      <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50/50">
        <div className="flex items-center gap-2 w-2/3">
          <div className="w-5 h-5 bg-slate-200 rounded-full shrink-0" />
          <div className="h-4 bg-slate-200 rounded w-full" />
        </div>
        <div className="flex items-center gap-2">
          <div className="w-14 h-5 bg-slate-200 rounded-full" />
          <div className="w-6 h-6 bg-slate-200 rounded-lg" />
        </div>
      </div>
      <div className="p-3 w-full flex-1 flex items-center justify-center">
        <div className="w-full h-full bg-slate-100 rounded-lg" />
      </div>
    </div>
  );
};

export const Card: React.FC<CardProps> = ({
  id,
  title,
  link,
  type,
  tags,
  is_public = true,
  onDelete,
  onToggleVisibility,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [playYoutube, setPlayYoutube] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  // Lazy load card when it approaches viewport (200px margin)
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px' }
    );

    if (cardRef.current) {
      observer.observe(cardRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const getInstagramShortcode = (urlStr: string) => {
    const match = urlStr.match(/\/p\/([^/?#&]+)/);
    return match ? match[1] : null;
  };

  const instagramShortcode = type === 'instagram' ? getInstagramShortcode(link) : null;

  // Load Instagram script only after element is visible in viewport
  useEffect(() => {
    if (!isVisible || type !== 'instagram' || !instagramShortcode) return;

    if (!document.getElementById('instagram-embed-script')) {
      const script = document.createElement('script');
      script.id = 'instagram-embed-script';
      script.src = 'https://www.instagram.com/embed.js';
      script.async = true;
      document.body.appendChild(script);
      script.onload = () => {
        if (window.instgrm) window.instgrm.Embeds.process();
      };
    } else if (window.instgrm) {
      window.instgrm.Embeds.process();
    }
  }, [isVisible, link, type, instagramShortcode]);

  const youtubeId = type === 'youtube' ? getYouTubeId(link) : null;

  return (
    <div
      ref={cardRef}
      className="group relative w-full max-w-sm border border-slate-200 bg-white rounded-2xl shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden flex flex-col h-70"
    >
      {/* Header Section */}
      <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50/50 shrink-0">
        <div className="flex items-center gap-2 min-w-0 pr-2">
          {type === 'youtube' && <VideoIcon className="w-5 h-5 text-red-500 shrink-0" />}
          {type === 'twitter' && <TwitterIcon className="w-5 h-5 text-sky-500 shrink-0" />}
          {type === 'document' && <WebsiteIcon className="w-5 h-5 text-indigo-500 shrink-0" />}
          {type === 'instagram' && <InstagramIcon filled={false} className="w-5 h-5 text-pink-500 shrink-0" />}

          <h3 className="text-sm font-semibold text-slate-800 truncate" title={title}>
            {title}
          </h3>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => onToggleVisibility && onToggleVisibility(id, !is_public)}
            type="button"
            className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full transition-colors ${
              is_public
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200'
            }`}
          >
            {is_public ? <GlobeIcon className="w-3.5 h-3.5 text-emerald-600" /> : <LockIcon className="w-3.5 h-3.5 text-slate-500" />}
            <span>{is_public ? 'Public' : 'Private'}</span>
          </button>

          <button
            onClick={() => onDelete && onDelete(id)}
            type="button"
            className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
          >
            <DustbinIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Standardized Content Container */}
      <div className="p-3 w-full flex-1 overflow-y-auto no-scrollbar flex items-center justify-center">
        {!isVisible ? (
          <div className="w-full h-full bg-slate-100 rounded-lg animate-pulse" />
        ) : (
          <>
            {/* YOUTUBE: Facade pattern with thumbnail */}
            {type === 'youtube' && (
              <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-slate-900 group/yt">
                {playYoutube ? (
                  <iframe
                    className="absolute top-0 left-0 w-full h-full border-0"
                    src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1`}
                    title={title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <button
                    onClick={() => setPlayYoutube(true)}
                    className="w-full h-full relative flex items-center justify-center cursor-pointer border-0 p-0 focus:outline-none"
                    aria-label={`Play ${title}`}
                  >
                    <img
                      src={`https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`}
                      alt={title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                    
                    {/* Dark overlay on hover */}
                    <div className="absolute inset-0 bg-black/10 group-hover/yt:bg-black/30 transition-colors flex items-center justify-center">
                      {/* YouTube Native Play Badge */}
                      <svg
                        className="w-16 h-11 transition-transform duration-200 group-hover/yt:scale-110 drop-shadow-md"
                        viewBox="0 0 68 48"
                      >
                        {/* Dark semi-transparent background that turns YouTube Red (#FF0000) on hover */}
                        <path
                          className="fill-[#212121]/80 group-hover/yt:fill-[#FF0000] transition-colors duration-200"
                          d="M66.52,7.74c-0.78-2.93-2.49-5.41-5.42-6.19C55.79,.13,34,0,34,0S12.21,.13,6.9,1.55 C3.97,2.33,2.27,4.81,1.48,7.74C0.06,13.05,0,24,0,24s0.06,10.95,1.48,16.26c0.78,2.93,2.49,5.41,5.42,6.19 C12.21,47.87,34,48,34,48s21.79-0.13,27.1-1.55c2.93-0.78,4.64-3.26,5.42-6.19C67.94,34.95,68,24,68,24S67.94,13.05,66.52,7.74z"
                        />
                        {/* White play triangle */}
                        <path fill="#FFFFFF" d="M45,24L27,14v20L45,24z" />
                      </svg>
                    </div>
                  </button>
                )}
              </div>
            )}

            {/* TWITTER: Reserved Height with Tweet Skeleton */}
            {type === 'twitter' && (
              <div className="w-full max-w-full overflow-hidden flex justify-center min-h-45 [&_.react-tweet-theme]:m-0! [&_.react-tweet-theme]:p-0!">
                <div className="w-full min-w-0">
                  <TweetErrorBoundary>
                    <Suspense fallback={<TweetSkeleton />}>

                      <LazyTweet id={getTweetId(link)} fallback={<TweetSkeleton />} />
                    </Suspense>
                  </TweetErrorBoundary>
                </div>
              </div>
            )}

            {/* INSTAGRAM: Reserved Height Container */}
            {type === 'instagram' && (
              instagramShortcode ? (
                <div className="w-full max-w-full flex justify-center overflow-hidden min-h-45 [&_iframe]:w-full! [&_iframe]:min-w-0!">
                  <blockquote
                    className="instagram-media w-full"
                    data-instgrm-permalink={`https://www.instagram.com/p/${instagramShortcode}/`}
                    data-instgrm-version="14"
                  >
                    <div className="p-4 text-xs text-slate-400 text-center animate-pulse">
                      Loading Instagram...
                    </div>
                  </blockquote>
                </div>
              ) : (
                <div className="p-4 text-xs text-red-500 bg-red-50 rounded-lg text-center w-full">
                  Invalid Instagram URL
                </div>
              )
            )}

            {/* DOCUMENT */}
            {type === 'document' && (
              <div className="p-4 bg-slate-50 rounded-lg border border-slate-100 w-full">
                <a
                  href={link}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-indigo-600 hover:underline break-all font-mono"
                >
                  {link}
                </a>
              </div>
            )}
          </>
        )}
      </div>

      {/* Hover Tags */}
      {tags && tags.length > 0 && (
        <div className="absolute bottom-0 left-0 right-0 p-2.5 bg-linear-to-t from-white/90 via-white/70 to-transparent backdrop-blur-[2px] opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity duration-200 flex flex-wrap gap-1.5 items-center">
          {tags.map((tag, idx) => (
            <span
              key={idx}
              className="text-[11px] font-medium text-slate-600 border border-slate-300/80 rounded-md px-1.5 py-0.5"
            >
              #{tag.replace(/^#/, '')}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};