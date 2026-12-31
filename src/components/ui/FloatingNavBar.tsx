import React, { useState, useEffect, useRef } from 'react';
import {
  Home,
  Image as ImageIcon,
  Mail,
  StickyNote,
  MoreHorizontal,
  Music,
  CalendarHeart,
  UploadCloud,
  Settings,
  LogOut,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export type NavTab = 'home' | 'gallery' | 'letters' | 'notes' | 'music' | 'timeline';

interface FloatingNavBarProps {
  currentTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onOpenUpload: (type?: 'media' | 'letter' | 'note' | 'audio' | 'story') => void;
  onOpenSettings: () => void;
  onLogout: () => void;
}

export const FloatingNavBar: React.FC<FloatingNavBarProps> = ({
  currentTab,
  onTabChange,
  onOpenUpload,
  onOpenSettings,
  onLogout,
}) => {
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const mainNavItems = [
    { id: 'home' as const, label: 'Home', icon: Home },
    { id: 'gallery' as const, label: 'Gallery', icon: ImageIcon },
    { id: 'letters' as const, label: 'Letters', icon: Mail },
    { id: 'notes' as const, label: 'Notes', icon: StickyNote },
  ];

  const isSubMenuTabActive = currentTab === 'music' || currentTab === 'timeline';

  // Close popup on outside click or Escape key
  useEffect(() => {
    if (!isMoreOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsMoreOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMoreOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMoreOpen]);

  const handleSelectNav = (tab: NavTab) => {
    setIsMoreOpen(false);
    onTabChange(tab);
  };

  return (
    <div
      ref={containerRef}
      className="fixed left-1/2 -translate-x-1/2 z-40"
      style={{
        bottom: 'max(14px, env(safe-area-inset-bottom, 14px))',
      }}
    >
      {/* Floating Sub-menu Popup directly ABOVE the More button, right-aligned to bottom bar */}
      <AnimatePresence>
        {isMoreOpen && (
          <motion.div
            role="menu"
            aria-label="More navigation options"
            initial={{ opacity: 0, y: 10, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className="absolute bottom-[calc(100%+12px)] right-0 w-48 p-1.5 rounded-2xl liquid-glass-strong origin-bottom-right"
          >
            {/* Music */}
            <button
              type="button"
              role="menuitem"
              onClick={() => handleSelectNav('music')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                currentTab === 'music'
                  ? 'bg-white/16 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.24)]'
                  : 'text-slate-200/90 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Music
                className={`w-4 h-4 shrink-0 ${
                  currentTab === 'music' ? 'text-pink-300' : 'text-purple-300'
                }`}
              />
              <span className="flex-1 text-left">Music</span>
              {currentTab === 'music' && (
                <span className="w-1.5 h-1.5 rounded-full bg-pink-400" />
              )}
            </button>

            {/* Timeline */}
            <button
              type="button"
              role="menuitem"
              onClick={() => handleSelectNav('timeline')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                currentTab === 'timeline'
                  ? 'bg-white/16 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.24)]'
                  : 'text-slate-200/90 hover:bg-white/10 hover:text-white'
              }`}
            >
              <CalendarHeart
                className={`w-4 h-4 shrink-0 ${
                  currentTab === 'timeline' ? 'text-pink-300' : 'text-rose-300'
                }`}
              />
              <span className="flex-1 text-left">Timeline</span>
              {currentTab === 'timeline' && (
                <span className="w-1.5 h-1.5 rounded-full bg-pink-400" />
              )}
            </button>

            <div className="my-1 mx-2 h-px bg-white/12" />

            {/* Upload */}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setIsMoreOpen(false);
                onOpenUpload('media');
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-200/90 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <UploadCloud className="w-4 h-4 shrink-0 text-pink-300" />
              <span className="flex-1 text-left">Upload</span>
            </button>

            {/* Settings */}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setIsMoreOpen(false);
                onOpenSettings();
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-200/90 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4 shrink-0 text-slate-300" />
              <span className="flex-1 text-left">Settings</span>
            </button>

            <div className="my-1 mx-2 h-px bg-white/12" />

            {/* Logout */}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setIsMoreOpen(false);
                onLogout();
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium text-rose-300 hover:bg-rose-500/18 hover:text-rose-200 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span className="flex-1 text-left">Logout</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ultra-compact Centered Liquid Glass Dock (Strictly 5 Icons, Zero Scroll) */}
      <nav
        aria-label="Main Navigation"
        className="flex items-center justify-center gap-1 p-1.5 rounded-full liquid-glass-pill"
      >
        {mainNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectNav(item.id)}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              className={`group relative flex items-center justify-center w-11 h-11 rounded-full transition-colors cursor-pointer select-none ${
                isActive ? 'text-white' : 'text-slate-300/80 hover:text-white'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="liquidNavActivePill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute inset-0 rounded-full bg-white/18 border border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.42),0_4px_14px_rgba(0,0,0,0.28)]"
                />
              )}
              <Icon className="relative z-10 w-[19px] h-[19px]" strokeWidth={isActive ? 2.2 : 1.8} />

              {/* Subtle Desktop Hover Tooltip */}
              <span className="pointer-events-none hidden sm:block absolute -top-9 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-lg text-[10px] font-medium text-white/95 liquid-glass-strong opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}

        {/* 5th Item: More Button */}
        <button
          type="button"
          onClick={() => setIsMoreOpen((prev) => !prev)}
          aria-label="More"
          aria-expanded={isMoreOpen}
          aria-haspopup="menu"
          className={`group relative flex items-center justify-center w-11 h-11 rounded-full transition-colors cursor-pointer select-none ${
            isMoreOpen || isSubMenuTabActive ? 'text-white' : 'text-slate-300/80 hover:text-white'
          }`}
        >
          {(isMoreOpen || isSubMenuTabActive) && (
            <motion.span
              layoutId={isSubMenuTabActive && !isMoreOpen ? 'liquidNavActivePill' : undefined}
              transition={{ type: 'spring', stiffness: 460, damping: 34 }}
              className="absolute inset-0 rounded-full bg-white/18 border border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.42),0_4px_14px_rgba(0,0,0,0.28)]"
            />
          )}
          <MoreHorizontal
            className="relative z-10 w-[20px] h-[20px]"
            strokeWidth={isMoreOpen || isSubMenuTabActive ? 2.2 : 1.8}
          />
          {isSubMenuTabActive && !isMoreOpen && (
            <span className="absolute top-2 right-2 z-20 w-1.5 h-1.5 rounded-full bg-pink-400 shadow-[0_0_6px_rgba(244,114,182,0.8)]" />
          )}

          {/* Subtle Desktop Hover Tooltip */}
          {!isMoreOpen && (
            <span className="pointer-events-none hidden sm:block absolute -top-9 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-lg text-[10px] font-medium text-white/95 liquid-glass-strong opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
              More
            </span>
          )}
        </button>
      </nav>
    </div>
  );
};
