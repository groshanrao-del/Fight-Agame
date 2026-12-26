import { useEffect, useRef } from 'react';
import { musicManager } from '../game/audio/MusicManager';
import type { MusicTrackId } from '../game/audio/musicTracks';
import { combatEvents } from '../game/combat/CombatEvents';
import { soundFx } from '../game/effects/SoundEffects';
import type { MapId } from '../game/maps/mapConfig';
import { useMultiplayerStore } from '../multiplayer/useMultiplayerStore';
import { useSessionStore } from '../store/useSessionStore';
import { useCampaignStore } from '../store/useCampaignStore';
import { useGameStore } from '../store/useGameStore';
import { useMapStore } from '../store/useMapStore';

const MAP_MUSIC: Record<MapId, MusicTrackId> = {
  'green-valley': 'map-green-valley',
  'desert-storm': 'map-desert-storm',
  'dark-forest': 'map-dark-forest',
  'frozen-fortress': 'map-frozen-fortress',
  'volcano-island': 'map-volcano-island',
};

/**
 * Automatic game-state music director:
 * - Crossfades cleanly across Menu, Character Select, Lobby, Countdown,
 *   Map-specific Gameplay, Intense Battle, Final Safe Zone, Victory, and Defeat.
 * - Never restarts the same track on React re-renders.
 * - Hooks subtle UI clicks, character selection chime, countdown ticks, level-up & map unlock SFX.
 */
export function useMusicDirector(): void {
  const screen = useGameStore((s) => s.screen);
  const selectedCharId = useGameStore((s) => s.selectedCharacterId);
  const selectedMapId = useMapStore((s) => s.selectedMapId);
  const profileLevel = useSessionStore((s) => s.profile?.level ?? 1);

  const mpPhase = useMultiplayerStore((s) => s.phase);
  const mpMapId = useMultiplayerStore((s) => s.mapId);
  const mpZoneStage = useMultiplayerStore((s) => s.safeZone.stage);
  const mpZoneRadius = useMultiplayerStore((s) => s.safeZone.radius);
  const mpPhaseTimer = useMultiplayerStore((s) => s.phaseTimer);
  const winnerSessionId = useMultiplayerStore((s) => s.winnerSessionId);
  const mySessionId = useMultiplayerStore((s) => s.mySessionId);

  const campaignStatus = useCampaignStore((s) => s.status);
  const campaignLevelId = useCampaignStore((s) => s.activeLevelId);
  const bossEnraged = useCampaignStore((s) => Boolean(s.bossState?.enraged));

  const combatActiveRef = useRef(false);
  const combatCooldownRef = useRef<number | null>(null);
  const prevLevelRef = useRef(profileLevel);
  const prevCharRef = useRef(selectedCharId);
  const prevCountdownSecRef = useRef(0);
  const prevOutcomeRef = useRef<string>('');

  // Track intense combat state via combatEvents (switches smoothly to Battle music)
  useEffect(() => {
    const triggerBattle = () => {
      combatActiveRef.current = true;
      if (combatCooldownRef.current !== null) window.clearTimeout(combatCooldownRef.current);
      const curScreen = useGameStore.getState().screen;
      if (curScreen === 'multiplayer-play' || curScreen === 'play') {
        musicManager.playTrack('battle', 0.65);
      }
      combatCooldownRef.current = window.setTimeout(() => {
        combatActiveRef.current = false;
        const st = useGameStore.getState().screen;
        const mapId = st === 'multiplayer-play' ? useMultiplayerStore.getState().mapId : useMapStore.getState().selectedMapId;
        if (st === 'multiplayer-play') {
          const mp = useMultiplayerStore.getState();
          if (mp.phase === 'active' || mp.phase === 'shrinking') {
            if (mp.safeZone.stage >= 3 || mp.safeZone.radius < 22) {
              musicManager.playTrack('final-zone', 0.9);
            } else {
              musicManager.playTrack(MAP_MUSIC[mapId] ?? 'gameplay', 1.2);
            }
          }
        } else if (st === 'play') {
          musicManager.playTrack(MAP_MUSIC[mapId] ?? 'gameplay', 1.2);
        }
      }, 6500);
    };

    const unsub = combatEvents.subscribe((ev) => {
      if (ev.type === 'SHOT_FIRED' || ev.type === 'HIT_CONFIRMED' || ev.type === 'CAMPAIGN_PLAYER_DAMAGE') {
        triggerBattle();
      }
    });
    return () => {
      unsub();
      if (combatCooldownRef.current !== null) window.clearTimeout(combatCooldownRef.current);
    };
  }, []);

  // Global subtle UI button click feedback
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('.btn, .nav-pill, .pose-tab, .char-card, .mini-action-btn, .weapon-slot-chip')) {
        soundFx.playButtonClick();
      }
    };
    document.addEventListener('click', onDocClick, { passive: true });
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  // Character selection chime
  useEffect(() => {
    if (prevCharRef.current !== selectedCharId) {
      prevCharRef.current = selectedCharId;
      soundFx.playCharSelect();
    }
  }, [selectedCharId]);

  // Level-up & Map Unlock celebration chimes
  useEffect(() => {
    if (profileLevel > prevLevelRef.current) {
      soundFx.playLevelUp();
      if (profileLevel <= 5) {
        window.setTimeout(() => soundFx.playMapUnlock(), 380);
      }
    }
    prevLevelRef.current = profileLevel;
  }, [profileLevel]);

  // Match countdown tick SFX
  useEffect(() => {
    if (screen === 'multiplayer-play' && mpPhase === 'countdown') {
      const sec = Math.ceil(mpPhaseTimer);
      if (sec > 0 && sec !== prevCountdownSecRef.current) {
        prevCountdownSecRef.current = sec;
        soundFx.playCountdownTick(sec <= 3);
      }
    } else {
      prevCountdownSecRef.current = 0;
    }
  }, [screen, mpPhase, mpPhaseTimer]);

  // Main automatic track switching matrix
  useEffect(() => {
    if (screen === 'home' || screen === 'portal' || screen === 'maps') {
      prevOutcomeRef.current = '';
      musicManager.playTrack('menu', 1.1);
      return;
    }
    if (screen === 'characters') {
      prevOutcomeRef.current = '';
      musicManager.playTrack('character-select', 0.9);
      return;
    }
    if (screen === 'lobby' || screen === 'levels') {
      prevOutcomeRef.current = '';
      musicManager.playTrack('lobby', 1.0);
      return;
    }
    if (screen === 'environment' || screen === 'play') {
      prevOutcomeRef.current = '';
      musicManager.playTrack(MAP_MUSIC[selectedMapId] ?? 'gameplay', 1.2);
      return;
    }
    if (screen === 'campaign-play') {
      if (campaignStatus === 'victory' || campaignStatus === 'boss-victory') {
        if (prevOutcomeRef.current !== 'camp-win') {
          prevOutcomeRef.current = 'camp-win';
          soundFx.playVictory();
        }
        musicManager.playTrack('victory', 0.35);
      } else if (campaignStatus === 'gameover') {
        if (prevOutcomeRef.current !== 'camp-lose') {
          prevOutcomeRef.current = 'camp-lose';
          soundFx.playDefeat();
        }
        musicManager.playTrack('defeat', 0.45);
      } else if (campaignLevelId === 5) {
        prevOutcomeRef.current = '';
        musicManager.playTrack(bossEnraged ? 'final-zone' : 'battle', 0.7);
      } else {
        prevOutcomeRef.current = '';
        const campMap: Record<number, MusicTrackId> = {
          1: 'map-green-valley',
          2: 'map-desert-storm',
          3: 'map-dark-forest',
          4: 'map-frozen-fortress',
        };
        musicManager.playTrack(campMap[campaignLevelId] ?? 'gameplay', 1.0);
      }
      return;
    }
    if (screen === 'multiplayer-play') {
      if (mpPhase === 'countdown' || mpPhase === 'starting') {
        prevOutcomeRef.current = '';
        musicManager.playTrack('countdown', 0.45);
      } else if (mpPhase === 'ended') {
        const won = winnerSessionId === mySessionId;
        const key = won ? 'mp-win' : 'mp-lose';
        if (prevOutcomeRef.current !== key) {
          prevOutcomeRef.current = key;
          if (won) soundFx.playVictory();
          else soundFx.playDefeat();
        }
        musicManager.playTrack(won ? 'victory' : 'defeat', 0.3);
      } else if (mpZoneStage >= 3 || mpZoneRadius < 22) {
        prevOutcomeRef.current = '';
        musicManager.playTrack('final-zone', 0.9);
      } else if (combatActiveRef.current) {
        prevOutcomeRef.current = '';
        musicManager.playTrack('battle', 0.6);
      } else {
        prevOutcomeRef.current = '';
        musicManager.playTrack(MAP_MUSIC[mpMapId] ?? 'gameplay', 1.1);
      }
    }
  }, [
    screen,
    selectedMapId,
    mpMapId,
    mpPhase,
    mpZoneStage,
    mpZoneRadius,
    winnerSessionId,
    mySessionId,
    campaignStatus,
    campaignLevelId,
    bossEnraged,
  ]);
}
