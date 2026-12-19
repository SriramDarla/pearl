import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getUniverseState,
  loadPersistedState,
  markUniverseDiscovered,
  savePersistedState,
  updateUniversePose,
} from './engine/persistence';
import { getUniverseById, getUniverses } from './engine/registry';
import type { InteractableItem, QualityLevel, SpawnPose } from './engine/types';
import { WorldLoader } from './engine/world/WorldLoader';
import { CRTTelevision } from './tv/CRTTelevision';
import { CRTTransition } from './tv/CRTTransition';

type Mode = 'tv' | 'world';

const QUALITY_ORDER: QualityLevel[] = ['low', 'medium', 'high'];

export default function App() {
  const universes = useMemo(() => getUniverses(), []);
  const [persisted, setPersisted] = useState(() => loadPersistedState());
  const [mode, setMode] = useState<Mode>('tv');
  const [transitionActive, setTransitionActive] = useState(false);
  const targetModeRef = useRef<Mode>('world');

  const [audioEnabled, setAudioEnabled] = useState(false);
  const [introLockActive, setIntroLockActive] = useState(false);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [paused, setPaused] = useState(false);
  const [inspectItem, setInspectItem] = useState<InteractableItem | null>(null);
  const [openNote, setOpenNote] = useState<InteractableItem | null>(null);

  const selectedUniverse = useMemo(
    () => getUniverseById(persisted.lastChannelId),
    [persisted.lastChannelId]
  );

  const universePersisted = useMemo(
    () => getUniverseState(persisted, selectedUniverse.id),
    [persisted, selectedUniverse.id]
  );

  const handleSelectChannel = useCallback((id: string) => {
    setPersisted((prev) => {
      const next = { ...prev, lastChannelId: id };
      savePersistedState(next);
      return next;
    });
  }, []);

  const handleCycleQuality = useCallback(() => {
    setPersisted((prev) => {
      const idx = QUALITY_ORDER.indexOf(prev.quality);
      const nextQuality = QUALITY_ORDER[(idx + 1) % QUALITY_ORDER.length];
      const next = { ...prev, quality: nextQuality };
      savePersistedState(next);
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setPersisted((prev) => {
      const next = { ...prev, muted: !prev.muted };
      savePersistedState(next);
      return next;
    });
  }, []);

  const startTransitionTo = useCallback((nextMode: Mode) => {
    targetModeRef.current = nextMode;
    setPaused(false);
    setOpenNote(null);
    setInspectItem(null);
    setTransitionActive(true);
    if (nextMode === 'world') {
      setAudioEnabled(true);
    }
  }, []);

  const handleTransitionMidpoint = useCallback(() => {
    const next = targetModeRef.current;
    setMode(next);
    if (next === 'world') {
      setIntroLockActive(true);
      window.setTimeout(() => {
        setIntroLockActive(false);
      }, 2800);
    } else {
      setIntroLockActive(false);
    }
  }, []);

  const handleTransitionComplete = useCallback(() => {
    setTransitionActive(false);
  }, []);

  // ESC toggles pause overlay or closes open note
  useEffect(() => {
    if (mode !== 'world') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (openNote) {
          setOpenNote(null);
        } else {
          setPaused((p) => !p);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, openNote]);

  const handleSavePose = useCallback(
    (pose: SpawnPose) => {
      setPersisted((prev) => updateUniversePose(prev, selectedUniverse.id, pose));
    },
    [selectedUniverse.id]
  );

  const handleDiscovered = useCallback(
    (itemId: string) => {
      setPersisted((prev) => markUniverseDiscovered(prev, selectedUniverse.id, itemId));
    },
    [selectedUniverse.id]
  );

  return (
    <>
      {mode === 'tv' ? (
        <CRTTelevision
          universes={universes}
          selected={selectedUniverse}
          quality={persisted.quality}
          muted={persisted.muted}
          onSelect={handleSelectChannel}
          onEnter={() => startTransitionTo('world')}
          onCycleQuality={handleCycleQuality}
          onToggleMute={handleToggleMute}
        />
      ) : (
        <div className="world-container">
          <WorldLoader
            universe={selectedUniverse}
            quality={persisted.quality}
            audioEnabled={audioEnabled}
            muted={persisted.muted}
            paused={paused || Boolean(openNote)}
            introLockActive={introLockActive}
            initialPose={universePersisted.lastPose}
            onInspectChange={setInspectItem}
            onOpenNote={setOpenNote}
            onDiscovered={handleDiscovered}
            onSavePose={handleSavePose}
            onPointerLockChange={setPointerLocked}
          />

          {/* Subtle contextual prompt only when facing an interactable */}
          {!paused && !openNote && !introLockActive && inspectItem && (
            <div className="interact-prompt">[E] {inspectItem.label}</div>
          )}

          {/* Minimal unobtrusive click-to-look cue after opening vista settles */}
          {!paused && !openNote && !introLockActive && !pointerLocked && !transitionActive && (
            <div className="look-hint">CLICK TO LOOK · WASD TO WALK · ESC MENU</div>
          )}

          {/* Discovered note modal */}
          {openNote && (
            <div className="note-overlay">
              <div className="note-card">
                <div className="note-title">{openNote.noteTitle}</div>
                <p className="note-body">{openNote.noteBody}</p>
                <button
                  type="button"
                  className="mono-btn primary"
                  onClick={() => setOpenNote(null)}
                >
                  CLOSE
                </button>
              </div>
            </div>
          )}

          {/* Minimal monochrome ESC menu */}
          {paused && !openNote && (
            <div className="pause-overlay">
              <div className="pause-card">
                <div className="pause-title">
                  CH {selectedUniverse.channel} — {selectedUniverse.title}
                </div>
                <div className="overlay-actions">
                  <button
                    type="button"
                    className="mono-btn primary"
                    onClick={() => setPaused(false)}
                  >
                    RESUME
                  </button>
                  <button
                    type="button"
                    className="mono-btn"
                    onClick={handleCycleQuality}
                  >
                    QUALITY: {persisted.quality.toUpperCase()}
                  </button>
                  <button
                    type="button"
                    className="mono-btn"
                    onClick={handleToggleMute}
                  >
                    AUDIO: {persisted.muted ? 'OFF' : 'ON'}
                  </button>
                  <button
                    type="button"
                    className="mono-btn"
                    onClick={() => startTransitionTo('tv')}
                  >
                    RETURN TO TELEVISION
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <CRTTransition
        active={transitionActive}
        onMidpoint={handleTransitionMidpoint}
        onComplete={handleTransitionComplete}
      />
    </>
  );
}
