import { type MutableRefObject, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import {
  AnimationController,
  type CharacterRigRefs,
} from '../animations/AnimationController';
import { AnimationStateMachine } from '../animations/AnimationStateMachine';
import { CAMERA_CONFIG } from '../camera/CameraSettings';
import { CharacterRenderer } from '../characters/CharacterRegistry';
import { combatEvents } from '../combat/CombatEvents';
import { applyDamageToPlayer } from '../combat/DamageSystem';
import { combatVfx } from '../effects/CombatEffects';
import { soundFx } from '../effects/SoundEffects';
import { ArmorSystem } from '../health/ArmorSystem';
import { HealthSystem } from '../health/HealthSystem';
import { InputManager, virtualTouchInput } from '../input/InputManager';
import { InventorySystem } from '../inventory/InventorySystem';
import {
  SupplyPickupsLayer,
  type WorldSupplyPickup,
} from '../items/AmmoPickup';
import {
  CONSUMABLE_CONFIGS,
  createHealingTaskState,
} from '../items/HealingItems';
import type { ConsumableType, WeaponId, WeaponSlotKey } from '../types';
import { executeWeaponShot } from '../weapons/ShootingSystem';
import {
  SNIPER_ZOOM_LEVELS,
  WEAPON_CONFIGS,
  getScopeFovForZoom,
  getZoomSensitivityFactor,
} from '../weapons/WeaponConfig';
import { WeaponController } from '../weapons/WeaponController';
import { WeaponModel } from '../weapons/WeaponModel';
import {
  WeaponPickupsLayer,
  type WorldWeaponDrop,
} from '../weapons/WeaponPickup';
import type { SharedPlayerPose } from '../enemies/EnemyTypes';
import { findNearestRegion, getSupportGroundHeight } from './PlayerCollision';
import { stepPlayerMovement } from './PlayerMovement';
import {
  REGION_SPAWN_POINTS,
  type PlayerSimulationState,
} from './PlayerPhysics';

interface PlayerControllerProps {
  playerStateRef: MutableRefObject<PlayerSimulationState>;
  initialWeaponId?: WeaponId;
  customSpawn?: [number, number];
  campaignRunNonce?: number;
  sharedPlayerPosRef?: MutableRefObject<SharedPlayerPose>;
  externalPaused?: boolean;
  customSupplies?: WorldSupplyPickup[];
  disableDefaultPickups?: boolean;
  cameraShakeRef?: MutableRefObject<number>;
  onPlayerDefeated?: () => void;
}

interface DustPuff {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
}

const MAX_PUFFS = 18;

const INITIAL_WEAPON_DROPS: WorldWeaponDrop[] = [
  { id: 'world-sniper-1', weaponId: 'sniper-rifle', x: -3.2, z: 21.0, dropGrace: 0 },
  { id: 'world-smg-1', weaponId: 'smg', x: -1.1, z: 22.4, dropGrace: 0 },
  { id: 'world-shotgun-1', weaponId: 'shotgun', x: 1.5, z: 22.6, dropGrace: 0 },
  { id: 'world-sniper-mb', weaponId: 'sniper-rifle', x: 35.0, z: -23.0, dropGrace: 0 },
];

const INITIAL_SUPPLIES: WorldSupplyPickup[] = [
  { id: 'sup-med-1', x: 3.4, z: 21.2, kind: { category: 'consumable', itemType: 'medkit', amount: 1 }, collected: false, respawnTimer: 0 },
  { id: 'sup-band-1', x: 5.2, z: 20.4, kind: { category: 'consumable', itemType: 'bandage', amount: 2 }, collected: false, respawnTimer: 0 },
  { id: 'sup-arm-1', x: 4.3, z: 19.0, kind: { category: 'consumable', itemType: 'armorPlate', amount: 1 }, collected: false, respawnTimer: 0 },
  { id: 'sup-ammo-med', x: -5.2, z: 20.8, kind: { category: 'ammo', ammoType: 'medium', amount: 30 }, collected: false, respawnTimer: 0 },
  { id: 'sup-ammo-hvy', x: -6.8, z: 20.0, kind: { category: 'ammo', ammoType: 'heavy', amount: 8 }, collected: false, respawnTimer: 0 },
  { id: 'sup-ammo-lgt', x: -4.2, z: 19.0, kind: { category: 'ammo', ammoType: 'light', amount: 20 }, collected: false, respawnTimer: 0 },
];

/**
 * Full Phase 2 + Phase 3 Player Controller.
 * Connects movement, physics, camera look, animations, weapons, hitscan shooting,
 * reloads, health, armor, healing, inventory, world pickups, and HUD snapshots.
 *
 * NOTE: Client-authoritative combat prototype; Phase 4 server must validate
 * shots, ammo, cooldowns, hits, and damage.
 */
export function PlayerController({
  playerStateRef,
  initialWeaponId,
  customSpawn,
  campaignRunNonce,
  sharedPlayerPosRef,
  externalPaused = false,
  customSupplies,
  disableDefaultPickups = false,
  cameraShakeRef,
  onPlayerDefeated,
}: PlayerControllerProps) {
  const { gl, camera } = useThree();
  const selectedCharacterId = useGameStore((s) => s.selectedCharacterId);
  const paused = useGameStore((s) => s.paused);
  const inventoryOpen = useGameStore((s) => s.inventoryOpen);
  const spawnRegionId = useGameStore((s) => s.spawnRegionId);
  const respawnNonce = useGameStore((s) => s.respawnNonce);
  const emoteTrigger = useGameStore((s) => s.emoteTrigger);
  const combatCommand = useGameStore((s) => s.combatCommand);
  const soundEnabled = useGameStore((s) => s.settings.soundEnabled);

  const playerGroupRef = useRef<THREE.Group>(null);
  const shadowDiscRef = useRef<THREE.Mesh>(null);
  const dustMeshRef = useRef<THREE.InstancedMesh>(null);

  const rigRef = useRef<CharacterRigRefs>({
    hips: null,
    torso: null,
    head: null,
    leftArm: null,
    rightArm: null,
    leftLeg: null,
    rightLeg: null,
    accent: null,
  });

  // Combat & inventory systems (imperative refs -> zero per-frame allocations)
  const inventoryRef = useRef(new InventorySystem());
  const weaponCtrlRef = useRef(new WeaponController(inventoryRef.current));
  const healthRef = useRef(new HealthSystem({ maxHealth: 100, regenEnabled: false }));
  const armorRef = useRef(new ArmorSystem(100, 50, 0.5));
  const healingTaskRef = useRef(createHealingTaskState());

  const [equippedWeaponId, setEquippedWeaponId] = useState<WeaponId | null>('assault-rifle');
  const [weaponDrops, setWeaponDrops] = useState<WorldWeaponDrop[]>(() =>
    disableDefaultPickups ? [] : INITIAL_WEAPON_DROPS.map((d) => ({ ...d }))
  );
  const [supplies, setSupplies] = useState<WorldSupplyPickup[]>(() =>
    customSupplies
      ? customSupplies.map((s) => ({ ...s }))
      : disableDefaultPickups
        ? []
        : INITIAL_SUPPLIES.map((s) => ({ ...s }))
  );
  const weaponDropsRef = useRef<WorldWeaponDrop[]>(weaponDrops);
  const suppliesRef = useRef<WorldSupplyPickup[]>(supplies);
  weaponDropsRef.current = weaponDrops;
  suppliesRef.current = supplies;

  const recoilVisualRef = useRef(0);
  const flashVisualRef = useRef(0);
  const muzzleWorldPosRef = useRef(new THREE.Vector3());
  const hitMarkerTimerRef = useRef(0);
  const hitMarkerCritRef = useRef(false);
  const hitMarkerKillRef = useRef(false);
  const damageFlashRef = useRef(0);
  const targetsDestroyedRef = useRef(0);

  const inputRef = useRef<InputManager | null>(null);
  const fsmRef = useRef(new AnimationStateMachine());
  const animControllerRef = useRef(new AnimationController(selectedCharacterId));
  const lastEmoteNonceRef = useRef(0);
  const lastCmdNonceRef = useRef(0);
  const hudTimerRef = useRef(0);
  const combatHudTimerRef = useRef(0);
  const lastModeRef = useRef('IDLE');
  const lastAnimRef = useRef('IDLE');
  const stepPuffTimerRef = useRef(0);
  const dropCounterRef = useRef(1);
  const defeatedSentRef = useRef(false);
  const onPlayerDefeatedRef = useRef(onPlayerDefeated);
  onPlayerDefeatedRef.current = onPlayerDefeated;
  const cameraShakeRefLocal = useRef(cameraShakeRef);
  cameraShakeRefLocal.current = cameraShakeRef;

  // Sync audio preference
  useEffect(() => {
    soundFx.enabled = soundEnabled;
  }, [soundEnabled]);

  // Subscribe to typed combat events for toast notifications & audio feedback
  useEffect(() => {
    const unsub = combatEvents.subscribe((event) => {
      const store = useGameStore.getState();
      switch (event.type) {
        case 'EMPTY_MAG':
          soundFx.playEmptyClick();
          store.pushNotification('Empty magazine — Press R to reload', 'warning');
          break;
        case 'RELOAD_STARTED':
          soundFx.playReload();
          break;
        case 'RELOAD_COMPLETED':
          store.pushNotification(`Reloaded +${event.loaded} rounds`, 'info');
          break;
        case 'HIT_CONFIRMED':
          soundFx.playHit(event.critical);
          if (event.destroyed) {
            soundFx.playTargetBreak();
            targetsDestroyedRef.current += 1;
            store.pushNotification('Training Target Destroyed!', 'combat');
          }
          break;
        case 'WEAPON_PICKED_UP':
          soundFx.playPickup();
          store.pushNotification(`Equipped ${WEAPON_CONFIGS[event.weaponId].name}`, 'pickup');
          break;
        case 'WEAPON_DROPPED':
          store.pushNotification(`Dropped ${WEAPON_CONFIGS[event.weaponId].shortName}`, 'info');
          break;
        case 'ITEM_PICKED_UP':
          soundFx.playPickup();
          store.pushNotification(`Picked up ${event.label}`, 'pickup');
          break;
        case 'PLAYER_HEALED':
          soundFx.playHeal();
          store.pushNotification(`+${event.amount} HP (${CONSUMABLE_CONFIGS[event.source].name})`, 'heal');
          break;
        case 'PLAYER_ARMOR_ADDED':
          soundFx.playHeal();
          store.pushNotification(`+${event.amount} Armor`, 'heal');
          break;
        case 'PLAYER_KNOCKED_OUT':
          store.pushNotification('KNOCKED DOWN! Use heal or respawn.', 'warning');
          break;
        case 'CAMPAIGN_PLAYER_DAMAGE': {
          if (healthRef.current.lifeState !== 'ALIVE') break;
          const res = applyDamageToPlayer(healthRef.current, armorRef.current, event.amount, 'body');
          damageFlashRef.current = Math.min(0.42, damageFlashRef.current + 0.34);
          if (cameraShakeRefLocal.current && event.shake) {
            cameraShakeRefLocal.current.current = Math.max(
              cameraShakeRefLocal.current.current,
              event.shake
            );
          }
          if (event.knockback) {
            playerStateRef.current.vx += event.knockback[0];
            playerStateRef.current.vz += event.knockback[1];
          }
          fsmRef.current.triggerOneShot('HIT');
          soundFx.playHit(false);
          // Compute approximate attacker direction relative to camera forward (0° = ahead, 90° = right)
          let sourceAngleDeg: number | null = null;
          if (event.sourcePos) {
            const ps = playerStateRef.current;
            const dx = event.sourcePos[0] - ps.x;
            const dz = event.sourcePos[1] - ps.z;
            if (dx * dx + dz * dz > 0.04) {
              const fwdX = -Math.sin(ps.cameraYaw);
              const fwdZ = -Math.cos(ps.cameraYaw);
              const rightX = Math.cos(ps.cameraYaw);
              const rightZ = -Math.sin(ps.cameraYaw);
              sourceAngleDeg = Math.atan2(dx * rightX + dz * rightZ, dx * fwdX + dz * fwdZ) * (180 / Math.PI);
            }
          }
          const shownAmount = res.healthDamage > 0 ? res.healthDamage : res.armorDamage;
          if (shownAmount > 0) {
            store.pushDamageIndicator(shownAmount, {
              armored: res.healthDamage <= 0 && res.armorDamage > 0,
              critical: res.healthDamage >= 22,
              sourceAngleDeg,
            });
          }
          if (healthRef.current.lifeState !== 'ALIVE' && !defeatedSentRef.current) {
            defeatedSentRef.current = true;
            fsmRef.current.triggerOneShot('KNOCKDOWN');
            onPlayerDefeatedRef.current?.();
          }
          pushCombatHud(null);
          break;
        }
      }
    });
    return unsub;
  }, []);

  // Dust puff pool
  const puffsRef = useRef<DustPuff[]>(
    Array.from({ length: MAX_PUFFS }, () => ({
      x: 0,
      y: -100,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 0.45,
      scale: 0.2,
    }))
  );
  const puffIndexRef = useRef(0);
  const puffDummy = useMemo(() => new THREE.Object3D(), []);
  const puffGeo = useMemo(() => new THREE.IcosahedronGeometry(0.24, 0), []);
  const puffMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#eaf4fa',
        transparent: true,
        opacity: 0.55,
      }),
    []
  );

  useEffect(() => {
    return () => {
      puffGeo.dispose();
      puffMat.dispose();
    };
  }, [puffGeo, puffMat]);

  const spawnPuff = (x: number, y: number, z: number, count = 1, spread = 0.45, lift = 1.6) => {
    const pool = puffsRef.current;
    for (let i = 0; i < count; i++) {
      const p = pool[puffIndexRef.current % MAX_PUFFS];
      puffIndexRef.current++;
      p.x = x + (Math.random() - 0.5) * spread;
      p.y = y + 0.14;
      p.z = z + (Math.random() - 0.5) * spread;
      p.vx = (Math.random() - 0.5) * 1.4;
      p.vy = lift * (0.5 + Math.random() * 0.7);
      p.vz = (Math.random() - 0.5) * 1.4;
      p.maxLife = 0.36 + Math.random() * 0.25;
      p.life = p.maxLife;
      p.scale = 0.65 + Math.random() * 0.75;
    }
  };

  const pushCombatHud = (nearbyLabel: string | null) => {
    const inv = inventoryRef.current;
    const wc = weaponCtrlRef.current;
    const activeWep = wc.getActiveWeapon();
    const isAiming = playerStateRef.current.isAiming;

    const makeSlot = (slotKey: WeaponSlotKey) => {
      const s = inv.slots[slotKey];
      if (!s.weaponId) {
        return {
          weaponId: null,
          name: 'EMPTY',
          magAmmo: 0,
          magSize: 0,
          ammoType: 'none' as const,
          reserveAmmo: 0,
          isMelee: false,
        };
      }
      const def = WEAPON_CONFIGS[s.weaponId];
      return {
        weaponId: s.weaponId,
        name: def.name,
        magAmmo: s.magAmmo,
        magSize: def.magSize,
        ammoType: def.ammoType,
        reserveAmmo: def.ammoType === 'none' ? 0 : inv.ammo[def.ammoType],
        isMelee: def.type === 'melee',
      };
    };

    const ht = healingTaskRef.current;
    useGameStore.getState().setCombatSnapshot({
      health: Math.round(healthRef.current.currentHealth),
      maxHealth: healthRef.current.maxHealth,
      armor: Math.round(armorRef.current.currentArmor),
      maxArmor: armorRef.current.maxArmor,
      lifeState: healthRef.current.lifeState,
      activeSlot: inv.activeSlot,
      slots: {
        primary: makeSlot('primary'),
        secondary: makeSlot('secondary'),
        melee: makeSlot('melee'),
      },
      ammoReserves: { ...inv.ammo },
      consumables: { ...inv.consumables },
      isReloading: wc.reload.isReloading,
      reloadProgress: wc.reload.getProgress(),
      isSwitching: wc.isSwitching,
      isHealing: ht.active,
      healingType: ht.type,
      healingProgress: ht.active && ht.duration > 0 ? Math.min(1, ht.elapsed / ht.duration) : 0,
      hitMarkerActive: hitMarkerTimerRef.current > 0,
      hitMarkerCritical: hitMarkerCritRef.current,
      hitMarkerKill: hitMarkerKillRef.current,
      damageFlash: Math.min(1, damageFlashRef.current),
      nearbyPickupLabel: nearbyLabel,
      aimFovOverride:
        isAiming && activeWep && activeWep.sightType !== 'none'
          ? getScopeFovForZoom(activeWep, useGameStore.getState().sniperZoomIndex)
          : null,
      targetsDestroyed: targetsDestroyedRef.current,
    });
  };

  const cancelHealing = () => {
    const ht = healingTaskRef.current;
    if (ht.active && ht.type) {
      combatEvents.emit({ type: 'HEAL_CANCELLED', item: ht.type });
      ht.active = false;
      ht.type = null;
      ht.elapsed = 0;
      ht.duration = 0;
    }
  };

  const startConsumable = (preferred?: ConsumableType) => {
    const inv = inventoryRef.current;
    const ht = healingTaskRef.current;
    if (ht.active || healthRef.current.lifeState === 'DEAD') return;

    let chosen: ConsumableType | null = preferred ?? null;
    if (!chosen) {
      // Smart H key priority: Medkit if HP <= 50, else Bandage, else Armor Plate
      if (healthRef.current.currentHealth < healthRef.current.maxHealth) {
        if (healthRef.current.currentHealth <= 50 && inv.consumables.medkit > 0) chosen = 'medkit';
        else if (inv.consumables.bandage > 0) chosen = 'bandage';
        else if (inv.consumables.medkit > 0) chosen = 'medkit';
      } else if (armorRef.current.currentArmor < armorRef.current.maxArmor && inv.consumables.armorPlate > 0) {
        chosen = 'armorPlate';
      }
    }

    if (!chosen || inv.consumables[chosen] <= 0) {
      useGameStore.getState().pushNotification('No needed healing item available', 'warning');
      return;
    }

    const def = CONSUMABLE_CONFIGS[chosen];
    if (def.restoreHealth > 0 && healthRef.current.currentHealth >= healthRef.current.maxHealth) {
      useGameStore.getState().pushNotification('Health is already full', 'info');
      return;
    }
    if (def.restoreArmor > 0 && armorRef.current.currentArmor >= armorRef.current.maxArmor) {
      useGameStore.getState().pushNotification('Armor is already full', 'info');
      return;
    }

    weaponCtrlRef.current.reload.cancel();
    ht.active = true;
    ht.type = chosen;
    ht.elapsed = 0;
    ht.duration = def.useDuration;
    combatEvents.emit({ type: 'HEAL_STARTED', item: chosen, duration: def.useDuration });
  };

  const handleSelfTestDamage = (amount: number) => {
    const res = applyDamageToPlayer(healthRef.current, armorRef.current, amount, 'body');
    damageFlashRef.current = 0.36;
    fsmRef.current.triggerOneShot('HIT');
    soundFx.playHit(false);
    const shownAmount = res.healthDamage > 0 ? res.healthDamage : res.armorDamage;
    if (shownAmount > 0) {
      useGameStore.getState().pushDamageIndicator(shownAmount, {
        armored: res.healthDamage <= 0 && res.armorDamage > 0,
        critical: res.healthDamage >= 22,
        sourceAngleDeg: null,
      });
    }
    combatEvents.emit({
      type: 'PLAYER_DAMAGED',
      rawDamage: res.rawDamage,
      healthDamage: res.healthDamage,
      armorDamage: res.armorDamage,
    });
    if (healthRef.current.lifeState === 'KNOCKDOWN') {
      combatEvents.emit({ type: 'PLAYER_KNOCKED_OUT' });
      fsmRef.current.triggerOneShot('KNOCKDOWN');
    }
    pushCombatHud(null);
  };

  const handleDropWeapon = () => {
    const ps = playerStateRef.current;
    const dropX = ps.x + Math.sin(ps.yaw) * 1.45;
    const dropZ = ps.z + Math.cos(ps.yaw) * 1.45;
    const dropped = weaponCtrlRef.current.dropCurrent([dropX, ps.y, dropZ]);
    if (!dropped) {
      useGameStore.getState().pushNotification('Cannot drop Ion Blade', 'warning');
      return;
    }
    cancelHealing();
    setWeaponDrops((prev) => [
      ...prev,
      {
        id: `drop-${dropCounterRef.current++}`,
        weaponId: dropped,
        x: dropX,
        z: dropZ,
        dropGrace: 1.6,
      },
    ]);
    setEquippedWeaponId(inventoryRef.current.getActiveWeaponId());
    fsmRef.current.triggerOneShot('WEAPON_SWITCH');
    pushCombatHud(null);
  };

  const handleSwitchSlot = (slot: WeaponSlotKey) => {
    if (weaponCtrlRef.current.switchToSlot(slot)) {
      cancelHealing();
      setEquippedWeaponId(inventoryRef.current.getActiveWeaponId());
      fsmRef.current.triggerOneShot('WEAPON_SWITCH');
      pushCombatHud(null);
    }
  };

  // Mount & cleanly tear down InputManager
  useEffect(() => {
    const canvas = gl.domElement;
    const manager = new InputManager(canvas, {
      onPauseToggle: () => {
        const store = useGameStore.getState();
        if (store.settingsOpen) {
          store.setSettingsOpen(false);
          return;
        }
        if (store.inventoryOpen) {
          store.setInventoryOpen(false);
          return;
        }
        const nextPaused = !store.paused;
        store.setPaused(nextPaused);
        if (nextPaused) manager.releasePointerLock();
      },
      onInventoryToggle: () => {
        const store = useGameStore.getState();
        if (store.paused || store.settingsOpen) return;
        const nextInv = !store.inventoryOpen;
        store.setInventoryOpen(nextInv);
        if (nextInv) manager.releasePointerLock();
      },
      onPointerLockChange: (locked) => {
        const store = useGameStore.getState();
        store.setHudSnapshot({ ...store.hudSnapshot, pointerLocked: locked });
      },
    });
    inputRef.current = manager;

    return () => {
      manager.dispose();
      inputRef.current = null;
    };
  }, [gl]);

  useEffect(() => {
    if (paused || inventoryOpen || externalPaused) {
      inputRef.current?.releasePointerLock();
      inputRef.current?.clearTransient();
    }
  }, [paused, inventoryOpen, externalPaused]);

  // Reset campaign run (spawn, specialty weapon, HP, armor, supplies)
  useEffect(() => {
    if (campaignRunNonce === undefined) return;
    const inv = inventoryRef.current;
    inv.reset();
    if (initialWeaponId && initialWeaponId !== 'assault-rifle' && initialWeaponId !== 'melee') {
      inv.equipWeapon(initialWeaponId);
    }
    setEquippedWeaponId(inv.getActiveWeaponId());
    if (customSpawn) {
      const [sx, sz] = customSpawn;
      const ps = playerStateRef.current;
      ps.x = sx;
      ps.z = sz;
      ps.y = getSupportGroundHeight(sx, sz);
      ps.vx = 0;
      ps.vy = 0;
      ps.vz = 0;
      ps.yaw = Math.PI;
      ps.cameraYaw = 0;
      ps.grounded = true;
      ps.slideTimer = 0;
      ps.dodgeTimer = 0;
      ps.landTimer = 0;
    }
    healthRef.current.reset();
    armorRef.current.reset(75);
    defeatedSentRef.current = false;
    cancelHealing();
    fsmRef.current.reset();
    if (customSupplies) {
      setSupplies(customSupplies.map((s) => ({ ...s, collected: false, respawnTimer: 0 })));
    }
    pushCombatHud(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaignRunNonce]);

  useEffect(() => {
    animControllerRef.current.setCharacter(selectedCharacterId);
    const ctrl = animControllerRef.current;
    return () => {
      ctrl.disposeMixer();
    };
  }, [selectedCharacterId]);

  useEffect(() => {
    if (respawnNonce === 0) return;
    const [sx, sz] = REGION_SPAWN_POINTS[spawnRegionId];
    const ps = playerStateRef.current;
    ps.x = sx;
    ps.z = sz;
    ps.y = getSupportGroundHeight(sx, sz);
    ps.vx = 0;
    ps.vy = 0;
    ps.vz = 0;
    ps.grounded = true;
    ps.slideTimer = 0;
    ps.dodgeTimer = 0;
    ps.landTimer = 0;
    healthRef.current.reset();
    armorRef.current.reset(50);
    cancelHealing();
    fsmRef.current.reset();
    spawnPuff(sx, ps.y, sz, 6, 1.0, 2.1);
    pushCombatHud(null);
  }, [respawnNonce, spawnRegionId, playerStateRef]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const store = useGameStore.getState();
    const ps = playerStateRef.current;
    const inputManager = inputRef.current;
    if (!inputManager) return;

    const input = inputManager.consumeSnapshot();

    // Fade hitmarkers & damage vignette briefly so combat sightlines stay clear
    hitMarkerTimerRef.current = Math.max(0, hitMarkerTimerRef.current - dt);
    damageFlashRef.current = Math.max(0, damageFlashRef.current - dt * 3.8);

    // Handle UI-dispatched combat commands (Inventory clicks / HUD buttons)
    if (combatCommand && combatCommand.nonce !== lastCmdNonceRef.current) {
      lastCmdNonceRef.current = combatCommand.nonce;
      switch (combatCommand.type) {
        case 'switchSlot':
          handleSwitchSlot(combatCommand.slot);
          break;
        case 'dropWeapon':
          handleDropWeapon();
          break;
        case 'useConsumable':
          startConsumable(combatCommand.item);
          break;
        case 'testDamage':
          handleSelfTestDamage(combatCommand.amount);
          break;
        case 'respawnPlayer':
          healthRef.current.reset();
          armorRef.current.reset(50);
          inventoryRef.current.reset();
          setEquippedWeaponId(inventoryRef.current.getActiveWeaponId());
          fsmRef.current.reset();
          combatEvents.emit({ type: 'PLAYER_RESPAWNED' });
          pushCombatHud(null);
          break;
      }
    }

    let nearbyWeaponLabel: string | null = null;

    if (!store.paused && !store.settingsOpen && !store.inventoryOpen && !externalPaused) {
      const settings = store.settings;
      const invSign = settings.invertY ? -1 : 1;

      const currentWep = weaponCtrlRef.current.getActiveWeapon();
      const canAimCurrent = Boolean(
        currentWep && currentWep.sightType !== 'none' && healthRef.current.lifeState === 'ALIVE'
      );
      const isAimingNow = canAimCurrent && input.aimHeld;
      const isSniperScopedNow = Boolean(isAimingNow && currentWep?.scopeZoomLevels);

      if (input.zoomCyclePressed && currentWep?.scopeZoomLevels) {
        store.cycleSniperZoom(1);
      }

      if (input.pointerDeltaX !== 0 || input.pointerDeltaY !== 0) {
        const zoomLevel =
          isSniperScopedNow && currentWep?.scopeZoomLevels
            ? SNIPER_ZOOM_LEVELS[
                Math.max(0, Math.min(SNIPER_ZOOM_LEVELS.length - 1, store.sniperZoomIndex))
              ]
            : null;
        const sensMul = isAimingNow && currentWep
          ? settings.adsSensitivity *
            currentWep.adsSensitivityScale *
            getZoomSensitivityFactor(zoomLevel)
          : settings.mouseSensitivity;
        ps.cameraYaw -= input.pointerDeltaX * CAMERA_CONFIG.yawRateBase * sensMul;
        ps.cameraPitch = THREE.MathUtils.clamp(
          ps.cameraPitch +
            input.pointerDeltaY * CAMERA_CONFIG.pitchRateBase * sensMul * invSign,
          CAMERA_CONFIG.minPitch,
          CAMERA_CONFIG.maxPitch
        );
      }

      if (input.wheelDelta !== 0) {
        if (isSniperScopedNow) {
          store.cycleSniperZoom(input.wheelDelta < 0 ? 1 : -1);
        } else {
          ps.cameraDistance = THREE.MathUtils.clamp(
            ps.cameraDistance + input.wheelDelta * CAMERA_CONFIG.zoomStep,
            CAMERA_CONFIG.minDistance,
            CAMERA_CONFIG.maxDistance
          );
        }
      }

      // Weapon slot switches (1/2/3), Drop (G), Reload (R), Heal (H), Test DMG (K)
      if (input.slotRequest) handleSwitchSlot(input.slotRequest);
      if (input.dropPressed) handleDropWeapon();
      if (input.reloadPressed && weaponCtrlRef.current.startReload()) {
        cancelHealing();
        fsmRef.current.triggerOneShot(
          'RELOAD',
          weaponCtrlRef.current.getActiveWeapon()?.reloadTime
        );
      }
      if (input.healPressed) startConsumable();
      if (input.testDamagePressed) handleSelfTestDamage(25);

      // Cancel healing if player starts sprinting, jumping, sliding, or firing
      if (
        healingTaskRef.current.active &&
        (input.sprint || input.jumpPressed || input.firePressed || input.dodgePressed)
      ) {
        cancelHealing();
      }

      // Tick healing task
      const activeHealType = healingTaskRef.current.type;
      if (healingTaskRef.current.active && activeHealType) {
        const ht = healingTaskRef.current;
        ht.elapsed += dt;
        if (ht.elapsed >= ht.duration) {
          const itemType = activeHealType;
          const def = CONSUMABLE_CONFIGS[itemType];
          if (inventoryRef.current.consumeItem(itemType)) {
            if (def.restoreHealth > 0) {
              const healed = Math.round(healthRef.current.heal(def.restoreHealth));
              combatEvents.emit({ type: 'PLAYER_HEALED', amount: healed, source: itemType });
            }
            if (def.restoreArmor > 0) {
              const added = Math.round(armorRef.current.add(def.restoreArmor));
              combatEvents.emit({ type: 'PLAYER_ARMOR_ADDED', amount: added, source: itemType });
            }
          }
          ht.active = false;
          ht.type = null;
          ht.elapsed = 0;
          ht.duration = 0;
          pushCombatHud(null);
        }
      }

      // Tick world drop grace timers & detect nearby weapon pickup
      let changedDrops = false;
      let nearestDrop: WorldWeaponDrop | null = null;
      let nearestDropDist = 2.65;
      for (let i = 0; i < weaponDropsRef.current.length; i++) {
        const d = weaponDropsRef.current[i];
        if (d.dropGrace > 0) {
          d.dropGrace = Math.max(0, d.dropGrace - dt);
        } else {
          const dist = Math.hypot(ps.x - d.x, ps.z - d.z);
          if (dist < nearestDropDist) {
            nearestDropDist = dist;
            nearestDrop = d;
          }
        }
      }
      if (nearestDrop) {
        const def = WEAPON_CONFIGS[nearestDrop.weaponId];
        nearbyWeaponLabel = `Press F — Equip ${def.name}`;
        if (input.interactPressed) {
          const swapRes = inventoryRef.current.equipWeapon(nearestDrop.weaponId);
          if (swapRes.pickedUp) {
            combatEvents.emit({ type: 'WEAPON_PICKED_UP', weaponId: nearestDrop.weaponId });
            const nextDrops = weaponDropsRef.current.filter((w) => w.id !== nearestDrop!.id);
            if (swapRes.replaced) {
              nextDrops.push({
                id: `drop-${dropCounterRef.current++}`,
                weaponId: swapRes.replaced,
                x: nearestDrop.x,
                z: nearestDrop.z,
                dropGrace: 1.4,
              });
            }
            setWeaponDrops(nextDrops);
            setEquippedWeaponId(inventoryRef.current.getActiveWeaponId());
            fsmRef.current.triggerOneShot('WEAPON_SWITCH');
            changedDrops = true;
          } else {
            store.pushNotification(`Already carrying ${def.shortName}`, 'info');
          }
        }
      }
      void changedDrops;

      // Auto-collect walk-over ammo & healing supply crates + respawn timers
      let suppliesChanged = false;
      for (let i = 0; i < suppliesRef.current.length; i++) {
        const item = suppliesRef.current[i];
        if (item.collected) {
          item.respawnTimer -= dt;
          if (item.respawnTimer <= 0) {
            item.collected = false;
            suppliesChanged = true;
          }
          continue;
        }
        const dist = Math.hypot(ps.x - item.x, ps.z - item.z);
        if (dist < 1.65) {
          let label: string | null = null;
          if (item.kind.category === 'ammo') {
            const added = inventoryRef.current.addAmmo(item.kind.ammoType, item.kind.amount);
            if (added > 0) label = `+${added} ${item.kind.ammoType.toUpperCase()} AMMO`;
          } else {
            const added = inventoryRef.current.addConsumable(item.kind.itemType, item.kind.amount);
            if (added > 0) {
              label = `+${added} ${CONSUMABLE_CONFIGS[item.kind.itemType].name}`;
            }
          }
          if (label) {
            item.collected = true;
            item.respawnTimer = 14;
            suppliesChanged = true;
            combatEvents.emit({ type: 'ITEM_PICKED_UP', label });
            pushCombatHud(nearbyWeaponLabel);
          }
        }
      }
      if (suppliesChanged) {
        setSupplies([...suppliesRef.current]);
      }

      // Tick weapons (fire cooldown, switch timer, recoil recovery, reload completion)
      weaponCtrlRef.current.update(dt, input.fireDown);

      // Process shooting / melee attack
      let firedAnim: 'SHOOT' | 'MELEE_ATTACK' | null = null;
      const activeWeapon = weaponCtrlRef.current.getActiveWeapon();
      if (
        activeWeapon &&
        healthRef.current.lifeState === 'ALIVE' &&
        !healingTaskRef.current.active &&
        weaponCtrlRef.current.canAttemptFire(input.fireDown, input.firePressed)
      ) {
        // Only fire freely when pointer-locked OR right-mouse aiming OR quick tap (prevents accidental firing during pure drag? Actually left-click shooting works immediately while aiming or locked OR clicking!)
        const fireAllowed =
          input.pointerLocked ||
          input.aimHeld ||
          input.firePressed ||
          virtualTouchInput.fireDown;
        if (fireAllowed) {
          const check = weaponCtrlRef.current.consumeRoundAndCooldown(activeWeapon);
          if (check === 'ok') {
            const shot = executeWeaponShot(
              activeWeapon,
              camera,
              ps.isAiming,
              ps.movementMode === 'RUN' || ps.movementMode === 'SPRINT',
              !ps.grounded,
              muzzleWorldPosRef.current
            );

            soundFx.playShot(activeWeapon.id);
            recoilVisualRef.current = 1.0;
            if (activeWeapon.type !== 'melee') {
              flashVisualRef.current = 1.0;
              combatVfx.addTracer(
                shot.origin,
                shot.endPoint,
                activeWeapon.id === 'sniper-rifle' ? '#ffdd73' : '#fff0a6'
              );
              // Apply physical camera recoil kick
              ps.cameraPitch = THREE.MathUtils.clamp(
                ps.cameraPitch + shot.recoilPitch,
                CAMERA_CONFIG.minPitch,
                CAMERA_CONFIG.maxPitch
              );
              ps.cameraYaw += shot.recoilYaw;
            }
            if (shot.hitKind !== 'none') {
              combatVfx.addImpact(shot.endPoint, shot.hitKind === 'target', shot.critical);
            }
            if (shot.hitKind === 'target') {
              hitMarkerTimerRef.current = shot.destroyed ? 0.34 : 0.18;
              hitMarkerCritRef.current = shot.critical;
              hitMarkerKillRef.current = shot.destroyed;
            }
            firedAnim = activeWeapon.type === 'melee' ? 'MELEE_ATTACK' : 'SHOOT';
            pushCombatHud(nearbyWeaponLabel);
          }
        }
      }

      recoilVisualRef.current = weaponCtrlRef.current.recoilKick;
      flashVisualRef.current = weaponCtrlRef.current.muzzleFlashTimer > 0 ? 1 : 0;

      // Optional emote trigger
      let requestedEmote = input.pendingEmote;
      if (emoteTrigger && emoteTrigger.nonce !== lastEmoteNonceRef.current) {
        lastEmoteNonceRef.current = emoteTrigger.nonce;
        requestedEmote = emoteTrigger.state;
      }

      // Tick health regen if configured
      healthRef.current.update(dt);

      // Run state-based movement + physics + collisions (suppress ADS on melee)
      const effectiveInput =
        currentWep?.sightType === 'none' ? { ...input, aimHeld: false } : input;
      const moveRes = stepPlayerMovement(ps, effectiveInput, selectedCharacterId, dt);

      // Feed Animation State Machine
      const nextAnimState = fsmRef.current.update({
        movementMode: moveRes.movementMode,
        grounded: ps.grounded,
        isAiming: ps.isAiming,
        shootTriggered: firedAnim === 'SHOOT',
        emoteRequested: firedAnim === 'MELEE_ATTACK' ? 'MELEE_ATTACK' : requestedEmote,
        dt,
      });
      ps.animationState = nextAnimState;

      // Drive articulated character joints
      animControllerRef.current.update(rigRef.current, {
        state: nextAnimState,
        stateTime: fsmRef.current.stateTime,
        dt,
        speedRatio: moveRes.speedRatio,
        turnVelocity: ps.turnVelocity,
        landImpact: Math.min(1.15, ps.landImpactSpeed / 16),
        strafeSign: moveRes.strafeSign,
        isBackward: moveRes.isBackward,
      });

      // Dust puffs & movement SFX
      if (ps.justLanded) {
        spawnPuff(ps.x, ps.y, ps.z, 6, 0.9, 1.8);
        soundFx.playLand();
      } else if (ps.justJumped) {
        spawnPuff(ps.x, ps.y, ps.z, 4, 0.65, 1.1);
        soundFx.playJump();
      } else if (ps.movementMode === 'SLIDE' || ps.movementMode === 'DODGE') {
        stepPuffTimerRef.current += dt;
        if (stepPuffTimerRef.current > 0.055) {
          stepPuffTimerRef.current = 0;
          spawnPuff(ps.x, ps.y, ps.z, 1, 0.5, 1.0);
        }
      } else if (ps.movementMode === 'SPRINT' && ps.grounded) {
        stepPuffTimerRef.current += dt;
        if (stepPuffTimerRef.current > 0.16) {
          stepPuffTimerRef.current = 0;
          spawnPuff(ps.x, ps.y, ps.z, 1, 0.35, 0.7);
          soundFx.playFootstep();
        }
      } else if ((ps.movementMode === 'RUN' || ps.movementMode === 'WALK') && ps.grounded) {
        stepPuffTimerRef.current += dt;
        const stride = ps.movementMode === 'RUN' ? 0.34 : 0.48;
        if (stepPuffTimerRef.current > stride) {
          stepPuffTimerRef.current = 0;
          soundFx.playFootstep();
        }
      }

      // Throttled HUD snapshots (~8-10 Hz)
      hudTimerRef.current += dt;
      combatHudTimerRef.current += dt;
      const discreteChange =
        lastModeRef.current !== moveRes.movementMode ||
        lastAnimRef.current !== nextAnimState;
      if (discreteChange || hudTimerRef.current >= 0.12) {
        hudTimerRef.current = 0;
        lastModeRef.current = moveRes.movementMode;
        lastAnimRef.current = nextAnimState;
        const region = findNearestRegion(ps.x, ps.z);
        const headingDeg = (((-ps.cameraYaw * 180) / Math.PI) % 360 + 360) % 360;
        store.setHudSnapshot({
          movementMode: moveRes.movementMode,
          animationState: nextAnimState,
          speed: Number(moveRes.speed.toFixed(1)),
          grounded: ps.grounded,
          isAiming: ps.isAiming,
          pointerLocked: input.pointerLocked,
          currentRegionName: region.name,
          currentRegionAccent: region.accentColor,
          headingDeg: Math.round(headingDeg),
        });
      }
      if (combatHudTimerRef.current >= 0.09) {
        combatHudTimerRef.current = 0;
        pushCombatHud(nearbyWeaponLabel);
      }
    }

    // Apply transform directly to Three.js group & hide local body while inside sniper lens
    if (playerGroupRef.current) {
      const heldWep = weaponCtrlRef.current.getActiveWeapon();
      const hideForFirstPersonScope = Boolean(
        ps.isAiming && heldWep?.aimFirstPerson && !store.paused && !store.inventoryOpen
      );
      playerGroupRef.current.visible = !hideForFirstPersonScope;
      playerGroupRef.current.position.set(ps.x, ps.y, ps.z);
      playerGroupRef.current.rotation.y = ps.yaw;
    }

    // Export live pose to Enemy AI & Boss COLOSSUS (zero React re-renders!)
    if (sharedPlayerPosRef) {
      sharedPlayerPosRef.current.x = ps.x;
      sharedPlayerPosRef.current.y = ps.y;
      sharedPlayerPosRef.current.z = ps.z;
      sharedPlayerPosRef.current.yaw = ps.yaw;
      sharedPlayerPosRef.current.crouching = ps.crouching;
      sharedPlayerPosRef.current.alive = healthRef.current.lifeState === 'ALIVE';
    }

    if (shadowDiscRef.current) {
      const groundY = getSupportGroundHeight(ps.x, ps.z);
      const heightAbove = Math.max(0, ps.y - groundY);
      const scale = Math.max(0.45, 1.0 - heightAbove * 0.08);
      shadowDiscRef.current.position.set(ps.x, groundY + 0.05, ps.z);
      shadowDiscRef.current.scale.set(scale, scale, 1);
      const mat = shadowDiscRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0.12, 0.36 - heightAbove * 0.035);
    }

    if (dustMeshRef.current) {
      const pool = puffsRef.current;
      for (let i = 0; i < MAX_PUFFS; i++) {
        const p = pool[i];
        if (p.life > 0) {
          p.life -= dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          p.vy -= 2.5 * dt;
          const ratio = Math.max(0, p.life / p.maxLife);
          const s = p.scale * (0.45 + (1 - ratio) * 0.9) * ratio;
          puffDummy.position.set(p.x, p.y, p.z);
          puffDummy.scale.setScalar(s);
          puffDummy.updateMatrix();
          dustMeshRef.current.setMatrixAt(i, puffDummy.matrix);
        } else {
          puffDummy.position.set(0, -100, 0);
          puffDummy.scale.setScalar(0.001);
          puffDummy.updateMatrix();
          dustMeshRef.current.setMatrixAt(i, puffDummy.matrix);
        }
      }
      dustMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group name="player-system">
      <group ref={playerGroupRef} name="player-root">
        <CharacterRenderer
          key={selectedCharacterId}
          characterId={selectedCharacterId}
          showGroundRing={false}
          rigRef={rigRef}
          rightHandSlot={
            equippedWeaponId ? (
              <WeaponModel
                weaponId={equippedWeaponId}
                recoilRef={recoilVisualRef}
                flashRef={flashVisualRef}
                muzzleWorldPosRef={muzzleWorldPosRef}
              />
            ) : undefined
          }
        />
      </group>

      {/* World pickups (dropped weapons, Sniper Rifle, ammo & healing supplies) */}
      <WeaponPickupsLayer drops={weaponDrops} />
      <SupplyPickupsLayer items={supplies} />

      <mesh ref={shadowDiscRef} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.62, 18]} />
        <meshBasicMaterial color="#0b1a26" transparent opacity={0.35} depthWrite={false} />
      </mesh>

      <instancedMesh
        ref={dustMeshRef}
        args={[puffGeo, puffMat, MAX_PUFFS]}
        frustumCulled={false}
      />
    </group>
  );
}
