import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { FloatingNavBar, NavTab } from './components/ui/FloatingNavBar';
import { AudioPlayerBar } from './components/ui/AudioPlayerBar';
import { SettingsModal } from './components/ui/SettingsModal';
import { GlobalBackground } from './components/ui/GlobalBackground';
import { LiquidGlassDefs } from './components/ui/LiquidGlassDefs';
import { UploadModal } from './components/forms/UploadModal';
import { LetterModal } from './components/forms/LetterModal';
import { NoteModal } from './components/forms/NoteModal';
import { AudioModal } from './components/forms/AudioModal';

import { LoginPage } from './components/pages/LoginPage';
import { WelcomePage } from './components/pages/WelcomePage';
import { HomePage } from './components/pages/HomePage';
import { GalleryPage } from './components/pages/GalleryPage';
import { LettersPage } from './components/pages/LettersPage';
import { NotesPage } from './components/pages/NotesPage';
import { MusicPage } from './components/pages/MusicPage';
import { TimelinePage } from './components/pages/TimelinePage';

import { memoryStorage } from './lib/storage';
import { GalleryItem, LoveLetter, StickyNote, AudioMemory, TimelineMilestone } from './types';
import { AudioProvider, useAudio } from './context/AudioContext';

// 3 hours inactivity auto-logout threshold
const IDLE_TIMEOUT_MS = 3 * 60 * 60 * 1000;
const IDLE_CHECK_INTERVAL_MS = 30 * 1000; // Check every 30 seconds
const ACTIVITY_THROTTLE_MS = 10 * 1000; // Persist activity at most once every 10 seconds

/**
 * Helper bridge mounted inside AudioProvider so logout can immediately stop active playback.
 */
const AudioLogoutBridge: React.FC<{ stopSignal: number }> = ({ stopSignal }) => {
  const { pause } = useAudio();
  const prevSignalRef = useRef(stopSignal);

  useEffect(() => {
    if (stopSignal !== prevSignalRef.current) {
      prevSignalRef.current = stopSignal;
      pause();
    }
  }, [stopSignal, pause]);

  return null;
};

export default function App() {
  // Check initial auth state against 3-hour idle timeout before rendering
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    const authed = memoryStorage.isAuthenticated();
    if (!authed) return false;
    const last = memoryStorage.getLastActivity();
    if (last !== null && Date.now() - last >= IDLE_TIMEOUT_MS) {
      memoryStorage.setAuthenticated(false);
      return false;
    }
    if (last === null) {
      memoryStorage.updateLastActivity();
    }
    return true;
  });

  const [showWelcome, setShowWelcome] = useState<boolean>(false);
  const [currentTab, setCurrentTab] = useState<NavTab>('home');
  const [audioStopSignal, setAudioStopSignal] = useState<number>(0);

  // Memories Data State
  const [gallery, setGallery] = useState<GalleryItem[]>(() => memoryStorage.getGallery());
  const [letters, setLetters] = useState<LoveLetter[]>(() => memoryStorage.getLetters());
  const [notes, setNotes] = useState<StickyNote[]>(() => memoryStorage.getNotes());
  const [audios, setAudios] = useState<AudioMemory[]>(() => memoryStorage.getAudios());
  const [milestones, setMilestones] = useState<TimelineMilestone[]>(() => memoryStorage.getMilestones());

  // Form Modals
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isLetterModalOpen, setIsLetterModalOpen] = useState(false);
  const [editLetter, setEditLetter] = useState<LoveLetter | null>(null);
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [editNote, setEditNote] = useState<StickyNote | null>(null);
  const [isAudioModalOpen, setIsAudioModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const lastWriteRef = useRef<number>(0);

  // Auth Handlers
  const handleLogout = useCallback(() => {
    memoryStorage.setAuthenticated(false);
    setIsAuthenticated(false);
    setShowWelcome(false);
    setCurrentTab('home');
    setIsUploadOpen(false);
    setIsLetterModalOpen(false);
    setIsNoteModalOpen(false);
    setIsAudioModalOpen(false);
    setIsSettingsOpen(false);
    setAudioStopSignal((prev) => prev + 1);
  }, []);

  const handleLoginSuccess = useCallback(() => {
    memoryStorage.setAuthenticated(true); // Sets session + resets lastActivityTimestamp
    lastWriteRef.current = Date.now();
    setIsAuthenticated(true);
    setShowWelcome(true);
  }, []);

  // 3-Hour Inactivity Auto-Logout Watcher
  useEffect(() => {
    if (!isAuthenticated) return;

    const checkIdleExpired = () => {
      const lastActivity = memoryStorage.getLastActivity();
      if (lastActivity === null) {
        memoryStorage.updateLastActivity();
        return false;
      }
      if (Date.now() - lastActivity >= IDLE_TIMEOUT_MS) {
        handleLogout();
        return true;
      }
      return false;
    };

    // Check immediately on mount / auth transition
    if (checkIdleExpired()) return;

    const recordActivity = () => {
      const now = Date.now();
      // If user returns after 3 hours and clicks/moves, log them out instead of refreshing timestamp
      const lastActivity = memoryStorage.getLastActivity();
      if (lastActivity !== null && now - lastActivity >= IDLE_TIMEOUT_MS) {
        handleLogout();
        return;
      }
      if (now - lastWriteRef.current >= ACTIVITY_THROTTLE_MS) {
        lastWriteRef.current = now;
        memoryStorage.updateLastActivity(now);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkIdleExpired();
      }
    };

    const events: (keyof WindowEventMap)[] = [
      'mousedown',
      'mousemove',
      'keydown',
      'scroll',
      'touchstart',
      'click',
    ];

    events.forEach((evt) => {
      window.addEventListener(evt, recordActivity, { passive: true });
    });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', checkIdleExpired);

    const intervalId = window.setInterval(checkIdleExpired, IDLE_CHECK_INTERVAL_MS);

    return () => {
      events.forEach((evt) => {
        window.removeEventListener(evt, recordActivity);
      });
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', checkIdleExpired);
      window.clearInterval(intervalId);
    };
  }, [isAuthenticated, handleLogout]);

  // Initial sync from Vercel Postgres / Database upon startup
  useEffect(() => {
    let isMounted = true;
    memoryStorage.syncAllFromDatabase().then((data) => {
      if (!isMounted) return;
      if (Array.isArray(data.gallery)) setGallery(data.gallery);
      if (Array.isArray(data.letters)) setLetters(data.letters);
      if (Array.isArray(data.notes)) setNotes(data.notes);
      if (Array.isArray(data.audios)) setAudios(data.audios);
      if (Array.isArray(data.milestones)) setMilestones(data.milestones);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  const refreshAllData = async () => {
    const data = await memoryStorage.syncAllFromDatabase();
    setGallery(data.gallery || memoryStorage.getGallery());
    setLetters(data.letters || memoryStorage.getLetters());
    setNotes(data.notes || memoryStorage.getNotes());
    setAudios(data.audios || memoryStorage.getAudios());
    setMilestones(data.milestones || memoryStorage.getMilestones());
  };

  // CRUD Handlers - Gallery
  const handleAddMedia = (newItem: GalleryItem) => {
    setGallery((prev) => [newItem, ...prev.filter((g) => g.id !== newItem.id)]);
    memoryStorage.addGalleryItemAsync(newItem);
  };

  const handleDeleteMedia = (id: string) => {
    setGallery((prev) => prev.filter((g) => g.id !== id));
    memoryStorage.deleteGalleryItemAsync(id);
  };

  const handleToggleFavoriteMedia = (id: string) => {
    const target = gallery.find((g) => g.id === id);
    if (!target) return;
    const updatedItem = { ...target, isFavorite: !target.isFavorite };
    setGallery((prev) => prev.map((g) => (g.id === id ? updatedItem : g)));
    memoryStorage.updateGalleryItemAsync(updatedItem);
  };

  // CRUD Handlers - Letters
  const handleSaveLetter = (letter: LoveLetter) => {
    if (editLetter) {
      setLetters((prev) => prev.map((l) => (l.id === letter.id ? letter : l)));
      memoryStorage.updateLetterAsync(letter);
    } else {
      setLetters((prev) => [letter, ...prev.filter((l) => l.id !== letter.id)]);
      memoryStorage.addLetterAsync(letter);
    }
    setEditLetter(null);
  };

  const handleDeleteLetter = (id: string) => {
    setLetters((prev) => prev.filter((l) => l.id !== id));
    memoryStorage.deleteLetterAsync(id);
  };

  // CRUD Handlers - Notes
  const handleSaveNote = (note: StickyNote) => {
    if (editNote) {
      setNotes((prev) => prev.map((n) => (n.id === note.id ? note : n)));
      memoryStorage.updateNoteAsync(note);
    } else {
      setNotes((prev) => [note, ...prev.filter((n) => n.id !== note.id)]);
      memoryStorage.addNoteAsync(note);
    }
    setEditNote(null);
  };

  const handleDeleteNote = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    memoryStorage.deleteNoteAsync(id);
  };

  const handleTogglePinNote = (id: string) => {
    const target = notes.find((n) => n.id === id);
    if (!target) return;
    const updatedNote = { ...target, isPinned: !target.isPinned };
    setNotes((prev) => prev.map((n) => (n.id === id ? updatedNote : n)));
    memoryStorage.updateNoteAsync(updatedNote);
  };

  // CRUD Handlers - Audios
  const handleAddAudio = (newAudio: AudioMemory) => {
    setAudios((prev) => [newAudio, ...prev.filter((a) => a.id !== newAudio.id)]);
    memoryStorage.addAudioAsync(newAudio);
  };

  const handleDeleteAudio = (id: string) => {
    setAudios((prev) => prev.filter((a) => a.id !== id));
    memoryStorage.deleteAudioAsync(id);
  };

  // Generic Open Creator
  const handleOpenCreator = (type?: 'media' | 'letter' | 'note' | 'audio' | 'story') => {
    if (type === 'letter') {
      setEditLetter(null);
      setIsLetterModalOpen(true);
    } else if (type === 'note') {
      setEditNote(null);
      setIsNoteModalOpen(true);
    } else if (type === 'audio') {
      setIsAudioModalOpen(true);
    } else if (type === 'story') {
      setCurrentTab('timeline');
    } else {
      setIsUploadOpen(true);
    }
  };

  return (
    <AudioProvider tracks={audios}>
      <AudioLogoutBridge stopSignal={audioStopSignal} />
      <div className="relative min-h-screen text-white font-sans selection:bg-pink-500/30 selection:text-pink-200 overflow-x-hidden">
        {/* 0. Global SVG Refraction Filter Defs (zero-size, mobile-friendly) */}
        <LiquidGlassDefs />

        {/* 0. Single Shared Interactive Dark Ambient Background */}
        <GlobalBackground />

        {/* 1. Floating Audio Player Bar (when logged in) */}
        {isAuthenticated && !showWelcome && <AudioPlayerBar />}

        {/* 2. Main Views & Route Transitions */}
        <main className="relative z-10 min-h-screen">
          {!isAuthenticated ? (
            <LoginPage onLoginSuccess={handleLoginSuccess} />
          ) : showWelcome ? (
            <WelcomePage
              onContinue={() => setShowWelcome(false)}
              partner1Name="Bagas"
              partner2Name="Anita"
            />
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={currentTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                {currentTab === 'home' && (
                  <HomePage
                    gallery={gallery}
                    letters={letters}
                    notes={notes}
                    audios={audios}
                    onNavigate={setCurrentTab}
                    onOpenUpload={handleOpenCreator}
                    onSelectLetter={() => {
                      setCurrentTab('letters');
                    }}
                    onSelectMedia={() => {
                      setCurrentTab('gallery');
                    }}
                  />
                )}

                {currentTab === 'gallery' && (
                  <GalleryPage
                    gallery={gallery}
                    onOpenUpload={() => setIsUploadOpen(true)}
                    onDeleteMedia={handleDeleteMedia}
                    onToggleFavorite={handleToggleFavoriteMedia}
                  />
                )}

                {currentTab === 'letters' && (
                  <LettersPage
                    letters={letters}
                    onOpenCompose={() => {
                      setEditLetter(null);
                      setIsLetterModalOpen(true);
                    }}
                    onEditLetter={(l) => {
                      setEditLetter(l);
                      setIsLetterModalOpen(true);
                    }}
                    onDeleteLetter={handleDeleteLetter}
                  />
                )}

                {currentTab === 'notes' && (
                  <NotesPage
                    notes={notes}
                    onOpenCreate={() => {
                      setEditNote(null);
                      setIsNoteModalOpen(true);
                    }}
                    onEditNote={(n) => {
                      setEditNote(n);
                      setIsNoteModalOpen(true);
                    }}
                    onDeleteNote={handleDeleteNote}
                    onTogglePin={handleTogglePinNote}
                  />
                )}

                {currentTab === 'music' && (
                  <MusicPage
                    onOpenUpload={() => setIsAudioModalOpen(true)}
                    onDeleteAudio={handleDeleteAudio}
                  />
                )}

                {currentTab === 'timeline' && (
                  <TimelinePage
                    gallery={gallery}
                    letters={letters}
                    notes={notes}
                    audios={audios}
                    milestones={milestones}
                    onOpenUpload={handleOpenCreator}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </main>

        {/* 3. Ultra-Compact Apple Liquid Glass Floating Bottom Navbar */}
        {isAuthenticated && !showWelcome && (
          <FloatingNavBar
            currentTab={currentTab}
            onTabChange={setCurrentTab}
            onOpenUpload={handleOpenCreator}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onLogout={handleLogout}
          />
        )}

        {/* 4. Modals & Forms */}
        <UploadModal
          isOpen={isUploadOpen}
          onClose={() => setIsUploadOpen(false)}
          onSuccess={handleAddMedia}
        />

        <LetterModal
          isOpen={isLetterModalOpen}
          onClose={() => {
            setIsLetterModalOpen(false);
            setEditLetter(null);
          }}
          onSuccess={handleSaveLetter}
          editLetter={editLetter}
        />

        <NoteModal
          isOpen={isNoteModalOpen}
          onClose={() => {
            setIsNoteModalOpen(false);
            setEditNote(null);
          }}
          onSuccess={handleSaveNote}
          editNote={editNote}
        />

        <AudioModal
          isOpen={isAudioModalOpen}
          onClose={() => setIsAudioModalOpen(false)}
          onSuccess={handleAddAudio}
        />

        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          onRefreshData={refreshAllData}
        />
      </div>
    </AudioProvider>
  );
}
