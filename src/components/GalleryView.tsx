import React from "react";
import { motion } from "motion/react";
import { Sparkles, Image as ImageIcon, Camera, Link, Facebook, Twitter, MessageCircle, Check, Share2, Video, Play, ChevronDown } from "lucide-react";
import { GalleryItem } from "../types";

interface GalleryViewProps {
  gallery: GalleryItem[];
  isDark: boolean;
  theme: any;
}

export default function GalleryView({ gallery = [], isDark, theme }: GalleryViewProps) {
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [activeMediaTabs, setActiveMediaTabs] = React.useState<Record<string, "image" | "video">>({});
  const [visibleCount, setVisibleCount] = React.useState<number>(10);
  const [expandedDescriptions, setExpandedDescriptions] = React.useState<Record<string, boolean>>({});
  const lastScrolledIdRef = React.useRef<string | null>(null);

  const getYouTubeId = (url?: string): string | null => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  // Sort items by order or keep natural list
  const sortedGallery = React.useMemo(() => {
    return [...gallery].sort((a, b) => (a.order || 0) - (b.order || 0));
  }, [gallery]);

  React.useEffect(() => {
    const handleScrollToTarget = () => {
      const hash = window.location.hash;
      if (hash.includes("gallery?")) {
        const queryStr = hash.split("?")[1];
        if (queryStr) {
          const params = new URLSearchParams(queryStr);
          const targetId = params.get("id");
          if (targetId && lastScrolledIdRef.current !== targetId) {
            const targetIndex = sortedGallery.findIndex(item => (item.id || "") === targetId);
            if (targetIndex !== -1) {
              lastScrolledIdRef.current = targetId;
              if (targetIndex >= visibleCount) {
                setVisibleCount(targetIndex + 1);
              }
              setTimeout(() => {
                const element = document.getElementById(`gallery-item-${targetId}`);
                if (element) {
                  element.scrollIntoView({ behavior: "smooth", block: "center" });
                  // Gentle visual pulse highlight
                  element.classList.add("ring-4", "ring-[#e31e24]/40", "ring-offset-4", "dark:ring-offset-slate-900", "transition-all", "duration-1000");
                  setTimeout(() => {
                    element.classList.remove("ring-4", "ring-[#e31e24]/40", "ring-offset-4", "dark:ring-offset-slate-900");
                  }, 4000);
                }
              }, 300);
            }
          }
        }
      }
    };

    handleScrollToTarget();
    window.addEventListener("hashchange", handleScrollToTarget);
    return () => {
      window.removeEventListener("hashchange", handleScrollToTarget);
    };
  }, [sortedGallery, visibleCount]);

  const visibleGallery = React.useMemo(() => {
    return sortedGallery.slice(0, visibleCount);
  }, [sortedGallery, visibleCount]);

  const handleCopyLink = (itemId: string) => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#/gallery?id=${itemId}`;
    let successful = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(shareUrl);
        successful = true;
      }
    } catch (e) {
      console.warn("Clipboard API failed, using fallback:", e);
    }

    if (!successful) {
      try {
        const textArea = document.createElement("textarea");
        textArea.value = shareUrl;
        textArea.style.position = "fixed";
        textArea.style.top = "0";
        textArea.style.left = "0";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
        successful = true;
      } catch (err) {
        console.log("Fallback copy failed:", err);
      }
    }

    setCopiedId(itemId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div id="gallery-hub-page" className="space-y-16 w-full py-4 font-sans px-4 sm:px-8 xl:px-24">
      {/* 1. Header Section */}
      <div className="text-center space-y-4 max-w-5xl mx-auto px-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
          <Sparkles className="w-3 h-3 text-[#e31e24]" />
          <span>Visual Chronicles</span>
        </div>
        <h1 className={`text-3xl xl:text-5xl font-extrabold tracking-tight leading-tight ${isDark ? "text-white" : "text-slate-900"}`}>
          Corporate Gallery & <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#e31e24] to-cyan-400">Success Stories</span>
        </h1>
        <p className={`text-sm xl:text-base leading-relaxed ${isDark ? "text-slate-400" : "text-slate-600"}`}>
          Journey through the operational milestones, recruitment campaigns, and foreign-deployment preparation seminars that define Asia Link Services.
        </p>
      </div>

      {/* 2. Alternating Row Story Layout */}
      {sortedGallery.length > 0 ? (
        <div className="space-y-16 xl:space-y-28 w-full max-w-none mx-auto">
          {visibleGallery.map((item, index) => {
            const isEven = index % 2 === 0;
            const currentId = item.id || String(index);
            const shareUrl = `${window.location.origin}${window.location.pathname}#/gallery?id=${currentId}`;
            
            return (
              <motion.div
                key={currentId}
                id={`gallery-item-${currentId}`}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.6, delay: Math.min(index * 0.1, 0.3) }}
                className="grid grid-cols-1 xl:grid-cols-12 gap-8 xl:gap-12 items-center"
              >
                {/* Image Column */}
                <div
                  className={`col-span-1 xl:col-span-6 overflow-hidden rounded-2xl group border ${
                    isDark ? "bg-slate-900/60 border-slate-800" : "bg-white border-slate-200"
                  } shadow-lg transition-transform duration-300 hover:scale-[1.01] ${
                    isEven ? "xl:order-1" : "xl:order-2"
                  }`}
                >
                  <div className="relative w-full">
                    {(() => {
                      const ytId = getYouTubeId(item.youtubeUrl);
                      const hasBoth = !!item.imageUrl && !!ytId;
                      // Strictly prioritize video first when both photo and video are present
                      const activeMedia = activeMediaTabs[currentId] || (hasBoth ? "video" : (ytId ? "video" : "image"));

                      if (activeMedia === "video" && ytId) {
                        return (
                          <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-950 flex items-center justify-center">
                            <iframe
                              className="w-full h-full absolute inset-0"
                              src={`https://www.youtube.com/embed/${ytId}?autoplay=0&rel=0`}
                              title={item.title}
                              frameBorder="0"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                              allowFullScreen
                            />
                            {hasBoth && (
                              <div className="absolute top-4 right-4 z-10 flex bg-slate-900/80 backdrop-blur-md border border-white/10 p-0.5 rounded-xl text-[10px] font-bold shadow-md">
                                <button
                                  type="button"
                                  onClick={() => setActiveMediaTabs(prev => ({ ...prev, [currentId]: "image" }))}
                                  className="px-2.5 py-1 rounded-lg text-slate-300 hover:text-white transition-colors cursor-pointer font-sans"
                                >
                                  Photo
                                </button>
                                <button
                                  type="button"
                                  className="px-2.5 py-1 rounded-lg bg-[#e31e24] text-white shadow-sm transition-colors font-sans"
                                >
                                  Video
                                </button>
                              </div>
                            )}
                            <div className="absolute top-4 left-4 p-2 rounded-xl bg-slate-900/90 backdrop-blur-md border border-white/10 text-cyan-400">
                              <Video className="w-4 h-4" />
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div className="relative w-full overflow-hidden flex items-center justify-center">
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            className="w-full h-auto block transition-transform duration-500 group-hover:scale-102"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-transparent opacity-65 group-hover:opacity-40 transition-opacity duration-300 pointer-events-none z-10" />
                          
                          {hasBoth && (
                            <div className="absolute top-4 right-4 z-20 flex bg-slate-900/80 backdrop-blur-md border border-white/10 p-0.5 rounded-xl text-[10px] font-bold shadow-md">
                              <button
                                type="button"
                                className="px-2.5 py-1 rounded-lg bg-[#e31e24] text-white shadow-sm transition-colors font-sans"
                              >
                                Photo
                              </button>
                              <button
                                type="button"
                                onClick={() => setActiveMediaTabs(prev => ({ ...prev, [currentId]: "video" }))}
                                className="px-2.5 py-1 rounded-lg text-slate-300 hover:text-white transition-colors cursor-pointer font-sans"
                              >
                                Video
                              </button>
                            </div>
                          )}

                          {/* Floating Accent Badge */}
                          <div className="absolute top-4 left-4 p-2 rounded-xl bg-slate-900/90 backdrop-blur-md border border-white/10 text-amber-500 z-20">
                            {ytId ? <Play className="w-4 h-4 text-red-500 fill-red-500 animate-pulse" /> : <Camera className="w-4 h-4" />}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Story/Text Column */}
                <div
                  className={`col-span-1 xl:col-span-6 space-y-5 px-2 ${
                    isEven ? "xl:order-2 xl:pl-6" : "xl:order-1 xl:pr-6"
                  }`}
                >
                  <h3 className={`text-xl xl:text-3xl font-extrabold tracking-tight leading-snug ${isDark ? "text-white" : "text-slate-900"}`}>
                    {item.title}
                  </h3>
                  
                  <div className={`h-1 w-16 bg-gradient-to-r from-[#e31e24] to-cyan-400 rounded-full`} />

                  {(() => {
                    const desc = item.description || "";
                    const maxLength = 750;
                    const isTooLong = desc.length > maxLength;
                    const isExpanded = !!expandedDescriptions[currentId];
                    const displayedText = isTooLong && !isExpanded ? `${desc.slice(0, maxLength)}...` : desc;

                    return (
                      <div className="space-y-2">
                        <p className={`text-sm xl:text-base leading-relaxed font-sans ${isDark ? "text-slate-300" : "text-slate-650"}`}>
                          {displayedText}
                        </p>
                        {isTooLong && (
                          <button
                            type="button"
                            onClick={() => setExpandedDescriptions(prev => ({ ...prev, [currentId]: !isExpanded }))}
                            className="text-xs font-bold text-[#e31e24] hover:text-[#e31e24]/80 transition-colors focus:outline-none flex items-center gap-1 cursor-pointer mt-1"
                          >
                            <span>{isExpanded ? "See Less" : "See More"}</span>
                          </button>
                        )}
                      </div>
                    );
                  })()}

                  {/* Share Suite */}
                  <div className="pt-4 flex flex-col sm:flex-row sm:items-center gap-3">
                    <span className={`text-xs font-bold tracking-wider uppercase flex items-center gap-1.5 ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                      <Share2 className="w-3.5 h-3.5 text-cyan-500" />
                      <span>Share Story:</span>
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Copy Link Button */}
                      <button
                        onClick={() => handleCopyLink(currentId)}
                        className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer ${
                          copiedId === currentId
                            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                            : isDark
                              ? "bg-slate-900/60 border-slate-800 hover:bg-slate-800 text-slate-300"
                              : "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700"
                        }`}
                        title="Copy Link to Clipboard"
                      >
                        {copiedId === currentId ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Link className="w-3.5 h-3.5" />
                            <span>Copy Link</span>
                          </>
                        )}
                      </button>

                      {/* Facebook Button */}
                      <a
                        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`p-2 rounded-xl border transition-all active:scale-95 flex items-center justify-center ${
                          isDark
                            ? "bg-slate-900/60 border-slate-800 hover:bg-slate-800 hover:text-blue-400 text-slate-300"
                            : "bg-slate-50 border-slate-200 hover:bg-slate-100 hover:text-blue-600 text-slate-700"
                        }`}
                        title="Share on Facebook"
                      >
                        <Facebook className="w-3.5 h-3.5" />
                      </a>

                      {/* Twitter Button */}
                      <a
                        href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(`Check out: ${item.title}`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`p-2 rounded-xl border transition-all active:scale-95 flex items-center justify-center ${
                          isDark
                            ? "bg-slate-900/60 border-slate-800 hover:bg-slate-800 hover:text-sky-400 text-slate-300"
                            : "bg-slate-50 border-slate-200 hover:bg-slate-100 hover:text-sky-500 text-slate-700"
                        }`}
                        title="Share on Twitter"
                      >
                        <Twitter className="w-3.5 h-3.5" />
                      </a>

                      {/* WhatsApp Button */}
                      <a
                        href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`${item.title} - ${shareUrl}`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`p-2 rounded-xl border transition-all active:scale-95 flex items-center justify-center ${
                          isDark
                            ? "bg-slate-900/60 border-slate-800 hover:bg-slate-800 hover:text-emerald-400 text-slate-300"
                            : "bg-slate-50 border-slate-200 hover:bg-slate-100 hover:text-emerald-600 text-slate-700"
                        }`}
                        title="Share on WhatsApp"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}

          {sortedGallery.length > visibleCount && (
            <div className="flex justify-center pt-10">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 10)}
                className={`px-8 py-3.5 rounded-2xl border text-sm font-extrabold flex items-center gap-2.5 transition-all active:scale-95 shadow-md hover:shadow-xl cursor-pointer ${
                  isDark
                    ? "bg-slate-900/80 border-slate-800 hover:bg-slate-800 text-cyan-400 hover:border-cyan-500/30"
                    : "bg-white border-slate-200 hover:bg-slate-50 text-slate-900 hover:border-slate-300"
                }`}
              >
                <span>See More Stories</span>
                <ChevronDown className="w-4 h-4 animate-bounce text-[#e31e24]" />
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Empty State */
        <div className={`p-12 rounded-2xl border text-center max-w-md mx-auto ${
          isDark ? "bg-slate-900/30 border-slate-800" : "bg-white border-slate-200"
        }`}>
          <ImageIcon className="w-12 h-12 mx-auto text-slate-500 mb-4" />
          <h3 className={`text-lg font-bold mb-2 ${isDark ? "text-white" : "text-slate-900"}`}>No Gallery Items Available</h3>
          <p className={`text-xs leading-relaxed ${isDark ? "text-slate-400" : "text-slate-600"}`}>
            There are currently no records inside our visual hub. Log into the Administration Panel to upload beautiful milestones and operational stories.
          </p>
        </div>
      )}
    </div>
  );
}
