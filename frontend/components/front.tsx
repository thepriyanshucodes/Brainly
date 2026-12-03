import { useMemo, useState } from "react"
import { BrainIcon, TwitterIcon, VideoIcon, WebsiteIcon, TagIcon, ShareIcon, AddIcon, HomeIcon, InstagramIcon, AICoachIcon} from "../src/assets/icon"
import { Card, CardSkeleton } from "./ui/card"
import { AddContentModal } from "./ui/addcontent"
import { AICoach } from "./ui/aicoach"
import { useOutletContext } from "react-router-dom"

export type Content = {
    id: string | number;
    title: string;
    link: string;
    type: 'youtube' | 'twitter' | 'document' | 'instagram';
    description : string;
    tags?: string[];
    is_public: boolean;
}

export interface DashboardContext {
  user: { id: number; username: string };
  initialContent: Omit<Content, "description">[];
}

type NavBarType =
  | "Home"
  | "Youtube"
  | "Twitter"
  | "Instagram"
  | "Websites"
  | "Tags"
  | "AI Coach"

type ModalState =
  | { type: 'delete'; item: Omit<Content , 'description'> }
  | { type: 'visibility'; item: Omit<Content , 'description'>; nextState: boolean }
  | null;

const NavRelation : Record<
  Exclude<NavBarType , "Home" | "Tags" | "AI Coach">,
  Content["type"]
> = {
  "Youtube" : "youtube",
  "Twitter" : "twitter",
  "Websites" : "document",
  "Instagram" : "instagram"
}

const groupAndSortTags = (
  contentList: Omit<Content, 'description'>[]
): Record<string, string[]> => {
  const tagSet = new Set<string>();

  contentList.forEach((item) => {
    item.tags?.forEach((tag) => {
      const cleanTag = tag.trim().replace(/^#/, '').toLowerCase();
      if (cleanTag) tagSet.add(cleanTag);
    });
  });

  const sortedTags = Array.from(tagSet).sort((a, b) => a.localeCompare(b));

  const grouped: Record<string, string[]> = {};

  sortedTags.forEach((tag) => {
    const firstChar = tag.charAt(0).toUpperCase();
    const key = /[A-Z]/.test(firstChar) ? firstChar : '#';

    if (!grouped[key]) {
      grouped[key] = [];
    }
    grouped[key].push(tag);
  });

  return grouped;
};

export interface FrontProps {
  content: Omit<Content, 'description'>[];
  isGuest?: boolean;
  isLoading?: boolean;
  ownerUsername?: string;
  onAddContent?: (content: Omit<Content, 'id'>) => void | Promise<void>;
  onDeleteContent?: (id: string | number) => void | Promise<void>;
  onToggleVisibility?: (id: string | number, nextPublicState: boolean) => void | Promise<void>;
  onLogout?: () => void | Promise<void>;
}

export function Front({
    content,
    isGuest = false,
    isLoading = false,
    ownerUsername,
    onAddContent,
    onDeleteContent,
    onToggleVisibility,
    onLogout,
}: FrontProps) {
    const [navBar, setNavBar] = useState<NavBarType>("Home")
    
    const [open, setOpen] = useState(true)
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);

    const outletCtx = useOutletContext<DashboardContext>()
    const loggedInUser = outletCtx?.user;
    const headerName = isGuest ? ownerUsername : loggedInUser?.username;
    const userInitial = headerName?.charAt(0).toUpperCase() || "U"

    const [selectedCategory, setSelectedCategory] = useState<string>("all");
    const [searchTerm, setSearchTerm] = useState("");

    const [searchResults, setSearchResults] = useState<Omit<Content , 'description'>[] | null>();
    const [isSearching, setIsSearching] = useState(false);
    const [searchError, setSearchError] = useState<string | null>(null);

    const [isCopied, setIsCopied] = useState(false)
    const [shareToken, setShareToken] = useState("")
    const [currentTag, setCurrentTag] = useState<string | null>(null);
    const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);

    const [modalState, setModalState] = useState<ModalState>(null);

    const handleLogout = () => {
        onLogout?.();
    };

    const currentContent = useMemo(() => {
      if (currentTag) {
          return content.filter((item) =>
            item.tags?.some(
              (t) => t.trim().replace(/^#/, '').toLowerCase() === currentTag.toLowerCase()
            )
          );
      }

      if (navBar in NavRelation) {
        const NavConvertion = NavRelation[navBar as keyof typeof NavRelation];
        return content.filter((item) => item.type === NavConvertion);
      }
      return content;
    },[content, navBar, currentTag])

    const groupedTags = useMemo(() => {
      return groupAndSortTags(content);
    }, [content]);

    const handleDeleteTrigger = (id: string | number) => {
        const item = content.find((c) => c.id === id);
        if (item) {
        setModalState({ type: 'delete', item });
        }
    };

    const handleToggleVisibilityTrigger = (id: string | number, nextPublicState: boolean) => {
        const item = content.find((c) => c.id === id);
        if (item) {
        setModalState({ type: 'visibility', item, nextState: nextPublicState });
        }
    };

    const confirmDelete = async () => {
        if (!modalState || modalState.type !== 'delete') return;
        await onDeleteContent?.(modalState.item.id);

        if (searchResults) {
          setSearchResults((prev) => 
            prev ? prev.filter((item) => String(item.id) !== String(modalState.item.id)) : []
          );
        }

        setModalState(null);
    };

    const confirmToggleVisibility = async () => {
        if (!modalState || modalState.type !== 'visibility') return;
        const { item, nextState } = modalState;

        await onToggleVisibility?.(item.id, nextState);

        if (searchResults) {
          setSearchResults((prev) =>
            prev
              ? prev.map((c) => (String(c.id) === String(item.id) ? { ...c, is_public: nextState } : c))
              : []
          );
        }
        setModalState(null);
    };

    const handleAddContentSubmit = async (newContent: Omit<Content, 'id'>) => {
      await onAddContent?.(newContent);
    };

    const handleSearch = async () => {
      const trimmedQuery = searchTerm.trim();
      if (!trimmedQuery) {
        setSearchResults([]);
        return;
      }

      setIsMobileSearchOpen(false);
      setSearchError(null);

      if (isGuest) {
        const lowerQuery = trimmedQuery.toLowerCase();
        const filtered = content.filter((item) => {
          const matchesCategory = selectedCategory === "all" || item.type === selectedCategory;
          const matchesQuery =
            item.title.toLowerCase().includes(lowerQuery) ||
            item.tags?.some((t) => t.toLowerCase().includes(lowerQuery));
          return matchesCategory && matchesQuery;
        });
        setSearchResults(filtered);
        return;
      }

      setIsSearching(true);

      try {
        const params = new URLSearchParams({ q: trimmedQuery });

        if (selectedCategory && selectedCategory !== "all") {
          params.append("category", selectedCategory);
        }
        params.append("threshold" , '0.55')

        const response = await fetch(`/api/v1/content/search?${params.toString()}`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Search failed");
        }

        setSearchResults(data.results || []);
      } catch (err : unknown) {
        console.error("Search error:", err);
        const errorMessage = err instanceof Error ? err.message : "Failed to execute search"
        setSearchError(errorMessage);
      } finally {
        setIsSearching(false);
      }
    };

    const copy = async (textToCopy : string) => {
      try { 
        setIsCopied(true)
        const shareUrl = `${window.location.origin}/share/${textToCopy}`
        await navigator.clipboard.writeText(shareUrl)
        setTimeout(() => setIsCopied(false), 2000)
      }catch{
        console.log("error while copying");
      }
    }

    const shareBrain = async (share: boolean) => {
      if(share && shareToken) return
      try {
        const response = await fetch('/api/v1/brain/share', {
          method: 'POST',
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({ share })
        });

        if (response.ok) {
          const data = await response.json(); 
          if (share && data.hash) {
            return setShareToken(data.hash)
          }

          if (!share) {
            setShareToken("")
            console.log(data.message);
            return
          }
        }

        console.log("Share link not available");
      } catch (err) {
        console.error("Share error:", err);
      }
    };

    const selectNav = (nav : NavBarType) => {
        setNavBar(nav)
        setCurrentTag(null);
        setSearchError(null)
        setSearchResults(null)
    }

    const cardActionProps = isGuest
      ? {}
      : { onDelete: handleDeleteTrigger, onToggleVisibility: handleToggleVisibilityTrigger };

    const showLoading = isLoading || isSearching;

    return (
        <div className="h-screen bg-[#f9fbfc] overflow-hidden flex flex-col">
            <header className="fixed top-0 left-0 right-0 h-16 z-50 bg-white border-b border-slate-100 px-3 sm:px-4 flex items-center justify-between gap-2">
              {/* Brand Logo & Toggle */}
              <div className="flex items-center gap-2 sm:gap-3 cursor-pointer shrink-0">
                <BrainIcon className="w-7 h-7 sm:w-8 sm:h-8 text-blue-800" onClick={() => setOpen(open => !open)}/>
                <p className="text-lg sm:text-xl font-bold hidden sm:block">Brainly</p>
              </div>

              {/* Center Group: Search & Filter (Fluid Flex Layout) */}
              <div className="flex items-center gap-1.5 sm:gap-2 flex-1 justify-center max-w-xl mx-auto">
                  {/* Mobile Search Button */}
                  <button
                    type="button"
                    onClick={() => setIsMobileSearchOpen(true)}
                    className="md:hidden w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-indigo-600 transition-all active:scale-95 cursor-pointer shrink-0"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5 fill-indigo-600">
                      <path d="M11 2a9 9 0 105.641 16.01.966.966 0 00.152.197l3.5 3.5a1 1 0 101.414-1.414l-3.5-3.5a1 1 0 00-.197-.153A8.96 8.96 0 0020 11a9 9 0 00-9-9Zm0 2a7 7 0 110 14 7 7 0 010-14Z" />
                    </svg>
                  </button>

                  {/* Desktop Search Input */}
                  <div className="hidden md:flex relative w-full items-center">
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                      placeholder="Search..."
                      className="h-10 w-full rounded-full py-2 pl-6 pr-24 bg-white text-gray-800 placeholder-gray-400 text-sm shadow-xs border border-slate-200 focus:border-indigo-500 focus:shadow-md focus:outline-none transition-all"
                    />
                    <div
                      onClick={handleSearch}
                      className="absolute right-0 h-10 w-14 bg-slate-100 hover:bg-slate-200/80 rounded-r-full flex justify-center items-center transition-colors cursor-pointer"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-5 h-5 fill-indigo-600">
                        <path d="M11 2a9 9 0 105.641 16.01.966.966 0 00.152.197l3.5 3.5a1 1 0 101.414-1.414l-3.5-3.5a1 1 0 00-.197-.153A8.96 8.96 0 0020 11a9 9 0 00-9-9Zm0 2a7 7 0 110 14 7 7 0 010-14Z" />
                      </svg>
                    </div>
                  </div>

                  {/* Category Select Filter */}
                  <div className="relative shrink-0">
                    <select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value as Content['type'])}
                      className="h-9 sm:h-10 w-24 sm:w-30 appearance-none rounded-full bg-slate-100 border border-slate-200 pl-3 sm:pl-4 pr-7 sm:pr-8 text-xs font-medium text-slate-700 hover:bg-slate-200/70 focus:bg-white focus:border-indigo-500 focus:outline-none transition-colors cursor-pointer"
                    >
                      <option value="all">All Types</option>
                      <option value="youtube">YouTube</option>
                      <option value="twitter">Twitter / X</option>
                      <option value="instagram">Instagram</option>
                      <option value="document">Website</option>
                    </select>
                    <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center text-slate-500">
                      <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </div>

                  {/* ACTIVE TAG FILTER BADGE */}
                  {currentTag && (
                    <div className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-semibold rounded-full shadow-xs shrink-0">
                      <span>#{currentTag.length > 9 ? `${currentTag.slice(0,9)}...` : currentTag}</span>
                      <button
                        type="button"
                        onClick={() => setCurrentTag(null)}
                        className="hover:bg-indigo-200/60 text-indigo-600 rounded-full p-0.5 transition-colors cursor-pointer"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  )}
              </div>

              {/* Right Group: Action buttons */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {!isGuest && (
                  <>
                    {/* Share Brain Button */}
                    <div className="relative group inline-block">
                      <button
                        type="button"
                        onClick={async () => shareBrain(true)}
                        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#e0e7ff] hover:bg-[#c7d2fe] text-[#5047c0] flex items-center justify-center transition-all duration-200 cursor-pointer shadow-sm active:scale-95 focus:outline-none"
                      >
                        <ShareIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>

                      {!shareToken && (
                        <span className="absolute mb-2 left-2 -translate-x-1/2 translate-y-2 hidden group-hover:flex items-center justify-center px-2.5 py-1 text-xs font-medium text-white bg-slate-800 rounded-md whitespace-nowrap shadow-md pointer-events-none z-30">
                          Share Brain
                        </span>
                      )}

                      {shareToken && (
                        <div className="absolute top-full mt-2 right-0 hidden group-hover:flex flex-col w-44 bg-white border border-slate-200 rounded-2xl shadow-xl p-1.5 z-50 animate-in fade-in slide-in-from-top-1 duration-150 before:absolute before:-top-2 before:left-0 before:right-0 before:h-2">
                          <button
                            type="button"
                            onClick={async () => copy(shareToken)}
                            className="w-full px-3 py-2 text-left text-xs font-mono font-medium rounded-xl hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 flex items-center justify-between transition-colors cursor-pointer"
                          >
                            <span>{isCopied ? "Copied!" : `${shareToken.slice(0, 6)}...`}</span>
                            {isCopied && (
                              <svg className="w-3.5 h-3.5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={async () => shareBrain(false)}
                            className="w-full px-3 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50 rounded-xl flex items-center justify-between transition-colors cursor-pointer mt-0.5"
                          >
                            <span>Delete Link</span>
                            <svg className="w-3.5 h-3.5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Add Button */}
                    <div className="relative group inline-block">
                      <button
                        type="button"
                        onClick={() => setIsAddModalOpen(true)}
                        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center transition-all duration-200 cursor-pointer shadow-sm hover:scale-105 active:scale-95 focus:outline-none"
                      >
                        <AddIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>
                      <span className="absolute mb-2 left-2 -translate-x-1/2 translate-y-2 hidden group-hover:flex items-center justify-center px-2.5 py-1 text-xs font-medium text-white bg-slate-800 rounded-md whitespace-nowrap shadow-md pointer-events-none z-30">
                        Add Content
                      </span>
                    </div>
                  </>
                )}

                {/* User / Owner Avatar */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsProfileOpen(prev => !prev)}
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-indigo-100 hover:bg-indigo-200 text-indigo-700 font-bold text-sm flex items-center justify-center border border-indigo-200 transition-all cursor-pointer shadow-xs focus:outline-none"
                  >
                    {isGuest ? ownerUsername?.charAt(0).toUpperCase() : userInitial}
                  </button>

                  {isProfileOpen && (
                    <div className="absolute top-full right-0 mt-2 w-48 bg-white border border-slate-200 rounded-2xl shadow-xl p-2 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                      {isGuest ? (
                        <div className="px-3 py-2 text-center">
                          <p className="text-xs text-slate-400 font-medium">Viewing</p>
                          <p className="text-xs font-bold text-slate-800 truncate">{ownerUsername}'s Brain</p>
                        </div>
                      ) : (
                        <>
                          <div className="px-3 py-2 border-b border-slate-100">
                            <p className="text-xs text-slate-400 font-medium">Logged in as</p>
                            <p className="text-xs font-bold text-slate-800 truncate">{loggedInUser?.username}</p>
                          </div>
                          <button
                            type="button"
                            onClick={handleLogout}
                            className="w-full mt-1 px-3 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50 rounded-xl flex items-center justify-between transition-colors cursor-pointer"
                          >
                            <span>Logout</span>
                            <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                            </svg>
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </header>

            {/* MAIN CONTENT AREA BELOW THE TOPBAR */}
            <div className="flex flex-1 mt-16 overflow-y-auto sm:pb-8  [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:bg-slate-300 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb:hover]:bg-slate-500">
                {/* Sidebar */}
                <div className={`fixed left-0 top-16 bottom-0 z-40 bg-white transition-all duration-300 ease-in-out ${open ? "sm:w-48" : "sm:w-14"}`}>
                    <div className="fixed bottom-0 left-0 w-full flex flex-row justify-around items-center bg-white py-2 border-t border-slate-100 sm:border-t-0 z-50 sm:static sm:w-auto sm:h-full sm:flex-col sm:justify-start sm:items-start sm:py-6">
                        <Listitem onClick={selectNav} activeItem={navBar} icon={<HomeIcon filled={navBar === "Home"} className="w-6 h-6 " />} title="Home" cond={open} />
                        <Listitem onClick={selectNav} activeItem={navBar} icon={<TwitterIcon className="w-6 h-6 " />} title="Twitter" cond={open} />
                        <Listitem onClick={selectNav} activeItem={navBar} icon={<VideoIcon filled={navBar === "Youtube"} className="w-6 h-6 " />} title="Youtube" cond={open} />
                        <Listitem onClick={selectNav} activeItem={navBar} icon={<InstagramIcon filled={navBar === "Instagram"} className="w-6 h-6 " />} title="Instagram" cond={open} />
                        <Listitem onClick={selectNav} activeItem={navBar} icon={<WebsiteIcon filled={navBar === "Websites"} className="w-6 h-6 " />} title="Websites" cond={open} />
                        <Listitem onClick={selectNav} activeItem={navBar} icon={<TagIcon className="w-6 h-6 " />} title="Tags" cond={open} />
                        {!isGuest && (
                          <Listitem onClick={selectNav} activeItem={navBar} icon={<AICoachIcon filled={navBar === "AI Coach"} className="w-6 h-6 " />} title="AI Coach" cond={open} />
                        )}
                    </div>
                </div>

                {/* Dashboard Main View Area */}
                <div className={`flex-1 transition-all duration-300 ${open ? "sm:ml-56" : "sm:ml-14"} min-h-full`}>
                    {/* Mobile Search Overlay */}
                    {isMobileSearchOpen && (
                      <div 
                        onClick={() => setIsMobileSearchOpen(false)}
                        className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-start justify-center p-3 md:hidden"
                      >
                        <div 
                          onClick={(e) => e.stopPropagation()} 
                          className="w-full bg-white rounded-2xl p-3 shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-top-2 duration-150"
                        >
                          <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                            placeholder="Search your brain..."
                            autoFocus
                            className="h-10 w-full rounded-full py-2 px-4 bg-slate-50 text-gray-800 placeholder-gray-400 text-sm border border-slate-200 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={handleSearch}
                            className="h-10 px-4 bg-indigo-600 text-white text-xs font-semibold rounded-full flex items-center justify-center cursor-pointer"
                          >
                            Search
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Content Views */}
                    {navBar === "AI Coach" && !isGuest ? (
                      <AICoach
                        onDelete={onDeleteContent ? handleDeleteTrigger : undefined}
                        onToggleVisibility={onToggleVisibility ? handleToggleVisibilityTrigger : undefined}
                      />
                    ) : navBar === "Tags" ? (
                      <div className="px-4 sm:px-8 py-8 w-full max-w-5xl mx-auto flex flex-col gap-6">
                        {Object.keys(groupedTags).length === 0 ? (
                          <div className="flex justify-center items-center py-12">
                            <p className="text-sm font-medium text-slate-500">No tags found in your brain.</p>
                          </div>
                        ) : (
                          Object.keys(groupedTags)
                            .sort()
                            .map((letter) => (
                              <div key={letter} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                                <h4 className="text-base font-bold text-indigo-600 mb-3 border-b border-slate-100 pb-2">
                                  {letter}
                                </h4>
                                <div className="flex flex-wrap gap-2">
                                  {groupedTags[letter].map((tag) => (
                                    <span
                                      onClick={() => {
                                        setCurrentTag(tag)
                                        setNavBar("Home")
                                      }}
                                      key={tag}
                                      className="text-xs font-semibold bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-700 px-3 py-1.5 rounded-lg transition-colors cursor-pointer border border-slate-200/50"
                                    >
                                      #{tag}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            ))
                        )}
                      </div>
                    ) : (
                      <>
                        {showLoading ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 px-4 sm:px-8 py-8 w-full justify-items-center">
                            {Array.from({ length: 6 }).map((_, index) => (
                              <CardSkeleton key={index} />
                            ))}
                          </div>
                        ) : searchError ? (
                          <div className="flex justify-center items-center w-full text-center py-12">
                            <p className="text-sm font-medium text-red-500">{searchError}</p>
                          </div>
                        ) : searchResults ? (
                          searchResults.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 px-4 sm:px-8 sm:pb-0 pb-20 py-8 w-full justify-items-center">
                              {searchResults.map((ele) => (
                                <Card
                                  key={ele.id}
                                  id={ele.id}
                                  title={ele.title}
                                  link={ele.link}
                                  type={ele.type}
                                  tags={ele.tags}
                                  is_public={ele.is_public}
                                  {...cardActionProps}
                                />
                              ))}
                            </div>
                          ) : (
                            <div className="flex justify-center items-center w-full text-center py-12">
                              <p className="text-sm font-medium text-slate-500">
                                No content found matching your search
                              </p>
                            </div>
                          )
                        ) : currentContent.length === 0 ? (
                          <div className="flex justify-center items-center w-full text-center py-12">
                            <p className="text-sm font-medium text-slate-500">
                              {isGuest ? "This brain doesn't have any public content yet." : "No content yet — add your first item."}
                            </p>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 px-4 sm:px-8 sm:pb-0 pb-20 py-8 w-full justify-items-center">
                            {currentContent.map((ele) => (
                              <Card
                                key={ele.id}
                                id={ele.id}
                                title={ele.title}
                                link={ele.link}
                                type={ele.type}
                                tags={ele.tags}
                                is_public={ele.is_public}
                                {...cardActionProps}
                              />
                            ))}
                          </div>
                        )}
                      </>
                    )}
                </div>
            </div>
            
            {!isGuest && isAddModalOpen && (
                <AddContentModal
                    onClose={() => setIsAddModalOpen(false)}
                    onSubmit={handleAddContentSubmit}
                />
            )}

            {!isGuest && modalState?.type === 'delete' && (
                <ConfirmModal
                  title="Delete Card"
                  description={
                      <>
                      Are you sure you want to delete <span className="font-semibold text-gray-800">&quot;{modalState.item.title}&quot;</span>? This action cannot be undone.
                      </>
                  }
                  actionText="Delete Card"
                  isDanger={true}
                  onClose={() => setModalState(null)}
                  onConfirm={confirmDelete}
                />
            )}

            {!isGuest && modalState?.type === 'visibility' && (
                <ConfirmModal
                  title={modalState.nextState ? 'Make Card Public?' : 'Make Card Private?'}
                  description={
                      <>
                      Are you sure you want to change visibility for <span className="font-semibold text-gray-800">&quot;{modalState.item.title}&quot;</span> to{' '}
                      <span className="font-semibold text-gray-800">{modalState.nextState ? 'Public' : 'Private'}</span>?
                      </>
                  }
                  actionText={modalState.nextState ? 'Make Public' : 'Make Private'}
                  isDanger={false}
                  onClose={() => setModalState(null)}
                  onConfirm={confirmToggleVisibility}
                />
            )}
        </div>
    )
}

type ListitemProps = {
  icon: React.ReactNode; 
  title: NavBarType;
  cond: boolean;
  activeItem: NavBarType;
  onClick: (nav : NavBarType) => void;
};

const Listitem: React.FC<ListitemProps> = ({ icon, title, cond, activeItem, onClick }) => {
  const isActive = activeItem === title;

  return (
    <div
      onClick={() => onClick(title)}
      className={`flex w-full gap-3 items-center py-2.5 px-4 rounded-xl cursor-pointer text-sm font-medium transition-all duration-150 ${
        isActive
          ? 'bg-indigo-50 text-indigo-600 font-semibold' 
          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900' 
      }`}
    >
      {icon}
      {cond && <p className="sm:block hidden select-none">{title}</p>}
    </div>
  );
};

interface ConfirmModalProps {
  title: string;
  description: React.ReactNode;
  actionText: string;
  isDanger?: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function ConfirmModal({
    title,
    description,
    actionText,
    isDanger = true,
    onClose,
    onConfirm,
}: ConfirmModalProps) {
  const [loading, setLoading] = useState(false);

  const handleAction = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setLoading(true);
    try {
      await onConfirm();
    } catch (err) {
      console.error("Modal action failed:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      className="fixed inset-0 z-50 bg-black/20 backdrop-blur-xs flex justify-center items-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-sm rounded-xl p-6 shadow-2xl flex flex-col gap-3 animate-in fade-in zoom-in-95 duration-150"
      >
        <h1 className="text-gray-900 font-bold text-lg">{title}</h1>

        <div className="text-gray-600 text-xs sm:text-sm leading-relaxed">
          {description}
        </div>

        <div className="flex justify-end items-center gap-3 mt-3">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            disabled={loading}
            className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50 active:scale-95 transition-all cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleAction}
            disabled={loading}
            className={`px-4 py-2 rounded-lg text-xs font-semibold text-white active:scale-95 transition-all cursor-pointer ${
              isDanger
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-indigo-600 hover:bg-indigo-700'
            }`}
          >
            {loading ? 'Processing...' : actionText}
          </button>
        </div>
      </div>
    </div>
  );
}