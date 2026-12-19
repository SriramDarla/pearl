import { useEffect, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { resolveCollidersXZ } from '../../../../world-engine/systems/collision';
import type { ColliderBox, ColliderCircle, InteractableItem, SpawnPose } from '../../../engine/types';
import { AVATAR_BODY_Y, BlankAvatar, type AvatarRefs } from './BlankAvatar';

interface ThirdPersonControllerProps {
  spawn: SpawnPose;
  getHeight: (x: number, z: number, currentY?: number) => number;
  /** Ceiling above the avatar when indoors (Infinity outdoors). Keeps the camera inside rooms. */
  getCeilingAt?: (x: number, z: number, y: number) => number;
  /** Point light that follows the avatar and fades in while indoors. */
  glowRef?: RefObject<THREE.PointLight>;
  isWalkable: (x: number, z: number) => boolean;
  circleColliders: ColliderCircle[];
  boxColliders: ColliderBox[];
  interactables: InteractableItem[];
  paused: boolean;
  introLockActive: boolean;
  onInspectChange?: (item: InteractableItem | null) => void;
  onInteract?: (item: InteractableItem) => void;
  onSavePose?: (pose: SpawnPose) => void;
  onPointerLockChange?: (locked: boolean) => void;
}

const PLAYER_RADIUS = 0.4;
const MAX_PITCH = 0.95;
const MIN_PITCH = -0.2;
const DEFAULT_PITCH = 0.42;
const GRAVITY = 20;
const JUMP_VELOCITY = 7.0;
const PIVOT_HEIGHT = 1.2;
const CAM_DISTANCE = 5.4;
const SHOULDER = 0.35;

/**
 * Simple point-inside-AABB-expanded helper for camera wall pull-in.
 */
function isBlockedCameraPoint(x: number, z: number, boxes: readonly ColliderBox[], pad = 0.35): boolean {
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (x >= b.minX - pad && x <= b.maxX + pad && z >= b.minZ - pad && z <= b.maxZ + pad) {
      return true;
    }
  }
  return false;
}

/**
 * Blank, featureless white humanoid avatar + over-the-shoulder third-person camera.
 * Keeps FirstPersonController and existing worlds completely untouched.
 */
export function ThirdPersonController({
  spawn,
  getHeight,
  getCeilingAt,
  glowRef,
  isWalkable,
  circleColliders,
  boxColliders,
  interactables,
  paused,
  introLockActive,
  onInspectChange,
  onInteract,
  onSavePose,
  onPointerLockChange,
}: ThirdPersonControllerProps) {
  const { camera, gl } = useThree();

  const avatarGroupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const avatarRefs = useRef<AvatarRefs>({
    body: bodyRef,
    head: headRef,
    leftArm: leftArmRef,
    rightArm: rightArmRef,
    leftLeg: leftLegRef,
    rightLeg: rightLegRef,
  });
  const glowLevel = useRef(0);

  const pos = useRef(new THREE.Vector3(spawn.position[0], getHeight(spawn.position[0], spawn.position[2]), spawn.position[2]));
  const vel = useRef(new THREE.Vector3());
  const camYaw = useRef(spawn.yaw);
  const camPitch = useRef(spawn.pitch || DEFAULT_PITCH);
  const avatarYaw = useRef(spawn.yaw);
  const onGround = useRef(true);
  const animPhase = useRef(0);
  const keys = useRef<Record<string, boolean>>({});
  const locked = useRef(false);
  const dragging = useRef(false);
  const lastMouse = useRef({ x: 0, y: 0 });
  const currentInspect = useRef<InteractableItem | null>(null);
  const lastSave = useRef(0);
  const lastSavedPose = useRef<{ x: number; y: number; z: number; yaw: number } | null>(null);
  const initializedRef = useRef(false);
  const smoothedCamPos = useRef(new THREE.Vector3());
  const smoothedLook = useRef(new THREE.Vector3());

  // Reusable scratch vectors (zero per-frame allocations / GC pressure)
  const forwardVec = useRef(new THREE.Vector3());
  const rightVec = useRef(new THREE.Vector3());
  const moveDirVec = useRef(new THREE.Vector3());
  const pivotVec = useRef(new THREE.Vector3());
  const desiredCamVec = useRef(new THREE.Vector3());
  const prevPosVec = useRef(new THREE.Vector3());

  // Initialize camera and avatar STRICTLY ONCE on mount (prevents backwards pose resets)
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const startY = getHeight(spawn.position[0], spawn.position[2]);
    pos.current.set(spawn.position[0], startY, spawn.position[2]);
    prevPosVec.current.copy(pos.current);
    camYaw.current = spawn.yaw;
    camPitch.current = spawn.pitch || DEFAULT_PITCH;
    avatarYaw.current = spawn.yaw;

    const camBack = CAM_DISTANCE;
    const shoulderRight = SHOULDER;
    const lookTarget = smoothedLook.current.set(
      pos.current.x + Math.cos(camYaw.current) * shoulderRight,
      pos.current.y + PIVOT_HEIGHT,
      pos.current.z - Math.sin(camYaw.current) * shoulderRight
    );
    smoothedCamPos.current.set(
      lookTarget.x + Math.sin(camYaw.current) * camBack,
      lookTarget.y + 1.4,
      lookTarget.z + Math.cos(camYaw.current) * camBack
    );
    camera.position.copy(smoothedCamPos.current);
    camera.lookAt(lookTarget);
  }, [camera, getHeight, spawn.position, spawn.yaw]);

  // Input listeners: pointer lock OR gentle drag-look fallback (mutually exclusive)
  useEffect(() => {
    const dom = gl.domElement;

    const onLockChange = () => {
      const isLocked = document.pointerLockElement === dom;
      locked.current = isLocked;
      if (isLocked) {
        dragging.current = false;
      }
      onPointerLockChange?.(isLocked);
    };

    const onMouseMove = (e: MouseEvent) => {
      if (paused || introLockActive) return;
      if (locked.current) {
        camYaw.current -= e.movementX * 0.0024;
        camPitch.current = Math.max(MIN_PITCH, Math.min(MAX_PITCH, camPitch.current + e.movementY * 0.002));
      } else if (dragging.current) {
        const dx = e.clientX - lastMouse.current.x;
        const dy = e.clientY - lastMouse.current.y;
        lastMouse.current = { x: e.clientX, y: e.clientY };
        camYaw.current -= dx * 0.004;
        camPitch.current = Math.max(MIN_PITCH, Math.min(MAX_PITCH, camPitch.current + dy * 0.003));
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (paused || introLockActive) return;
      dragging.current = true;
      lastMouse.current = { x: e.clientX, y: e.clientY };
      if (document.pointerLockElement !== dom) {
        dom.requestPointerLock?.();
      }
    };

    const onMouseUp = () => {
      dragging.current = false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      keys.current[e.code] = true;
      if (e.code === 'KeyE' && !paused && !introLockActive && currentInspect.current) {
        onInteract?.(currentInspect.current);
      }
      if (e.code === 'Space' && !paused && !introLockActive && onGround.current) {
        vel.current.y = JUMP_VELOCITY;
        onGround.current = false;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
    };

    document.addEventListener('pointerlockchange', onLockChange);
    document.addEventListener('mousemove', onMouseMove);
    dom.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      document.removeEventListener('pointerlockchange', onLockChange);
      document.removeEventListener('mousemove', onMouseMove);
      dom.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [gl.domElement, introLockActive, onInteract, onPointerLockChange, paused]);

  useEffect(() => {
    if (paused && document.pointerLockElement === gl.domElement) {
      document.exitPointerLock?.();
    }
  }, [gl.domElement, paused]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    // Movement input relative to camera yaw (reusing scratch vectors)
    const forward = forwardVec.current.set(-Math.sin(camYaw.current), 0, -Math.cos(camYaw.current));
    const right = rightVec.current.set(Math.cos(camYaw.current), 0, -Math.sin(camYaw.current));
    const moveDir = moveDirVec.current.set(0, 0, 0);

    if (!paused && !introLockActive) {
      if (keys.current['KeyW'] || keys.current['ArrowUp']) moveDir.add(forward);
      if (keys.current['KeyS'] || keys.current['ArrowDown']) moveDir.sub(forward);
      if (keys.current['KeyD'] || keys.current['ArrowRight']) moveDir.add(right);
      if (keys.current['KeyA'] || keys.current['ArrowLeft']) moveDir.sub(right);
    }

    const moving = moveDir.lengthSq() > 0;
    const running = Boolean(keys.current['ShiftLeft'] || keys.current['ShiftRight']);
    const targetSpeed = moving ? (running ? 6.8 : 3.9) : 0;

    if (moving) moveDir.normalize();
    const accel = moving ? 10 : 11;
    vel.current.x = THREE.MathUtils.lerp(vel.current.x, moveDir.x * targetSpeed, Math.min(1, accel * dt));
    vel.current.z = THREE.MathUtils.lerp(vel.current.z, moveDir.z * targetSpeed, Math.min(1, accel * dt));

    let nextX = pos.current.x + vel.current.x * dt;
    let nextZ = pos.current.z + vel.current.z * dt;

    if (!isWalkable(nextX, nextZ)) {
      if (isWalkable(nextX, pos.current.z)) {
        nextZ = pos.current.z;
        vel.current.z = 0;
      } else if (isWalkable(pos.current.x, nextZ)) {
        nextX = pos.current.x;
        vel.current.x = 0;
      } else {
        nextX = pos.current.x;
        nextZ = pos.current.z;
        vel.current.x = 0;
        vel.current.z = 0;
      }
    }

    // Reuse World Engine deterministic circle + AABB collision resolver
    const resolved = resolveCollidersXZ(nextX, nextZ, PLAYER_RADIUS, circleColliders, boxColliders);
    nextX = resolved.x;
    nextZ = resolved.z;

    // Vertical gravity & multi-elevation ground following
    const groundY = getHeight(nextX, nextZ, pos.current.y);
    vel.current.y -= GRAVITY * dt;
    let nextY = pos.current.y + vel.current.y * dt;
    if (nextY <= groundY) {
      nextY = groundY;
      vel.current.y = 0;
      onGround.current = true;
    } else if (nextY - groundY < 0.38 && vel.current.y <= 0 && onGround.current) {
      // Stick smoothly descending stairs
      nextY = groundY;
      vel.current.y = 0;
    }

    pos.current.set(nextX, nextY, nextZ);

    // Smooth avatar yaw turning toward movement direction
    const horizSpeed = Math.hypot(vel.current.x, vel.current.z);
    if (moving) {
      const targetYaw = Math.atan2(moveDir.x, moveDir.z);
      let diff = targetYaw - avatarYaw.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      avatarYaw.current += diff * Math.min(1, 11 * dt);
    }

    if (avatarGroupRef.current) {
      avatarGroupRef.current.position.copy(pos.current);
      avatarGroupRef.current.rotation.y = avatarYaw.current;
    }

    // === Smooth procedural mannequin animation (idle, walk, run, jump) ===
    if (!onGround.current) {
      if (leftLegRef.current) leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0.35, 0.18);
      if (rightLegRef.current) rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, -0.35, 0.18);
      if (leftArmRef.current) leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -0.5, 0.18);
      if (rightArmRef.current) rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -0.5, 0.18);
    } else if (horizSpeed > 0.25) {
      animPhase.current += dt * (running ? 11.5 : 7.8);
      const swing = Math.sin(animPhase.current) * (running ? 0.72 : 0.48);
      const bob = Math.abs(Math.sin(animPhase.current)) * (running ? 0.08 : 0.045);

      if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;
      if (leftArmRef.current) leftArmRef.current.rotation.x = -swing * 0.75;
      if (rightArmRef.current) rightArmRef.current.rotation.x = swing * 0.75;
      if (bodyRef.current) {
        bodyRef.current.position.y = AVATAR_BODY_Y + bob;
        bodyRef.current.rotation.x = running ? 0.08 : 0.03;
      }
    } else {
      // Soft idle breathing
      const breathe = Math.sin(t * 1.9) * 0.014;
      if (leftLegRef.current) leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0, 0.16);
      if (rightLegRef.current) rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, 0.16);
      if (leftArmRef.current) leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, breathe * 1.5, 0.14);
      if (rightArmRef.current) rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -breathe * 1.5, 0.14);
      if (bodyRef.current) {
        bodyRef.current.position.y = AVATAR_BODY_Y + breathe;
        bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, 0, 0.14);
      }
    }

    // Dev-only anomaly detector (silent in production)
    if ((import.meta as { env?: { DEV?: boolean } }).env?.DEV) {
      const stepDist = pos.current.distanceTo(prevPosVec.current);
      if (stepDist > 1.5) {
        console.warn('[WhiteCity] Large position delta detected:', stepDist.toFixed(2), 'dt=', rawDelta.toFixed(3));
      }
      prevPosVec.current.copy(pos.current);
    }

    // === Over-the-shoulder third-person camera with smooth collision pull-in ===
    const shoulderOffset = SHOULDER;
    const pivot = pivotVec.current.set(
      pos.current.x + Math.cos(camYaw.current) * shoulderOffset,
      pos.current.y + PIVOT_HEIGHT,
      pos.current.z - Math.sin(camYaw.current) * shoulderOffset
    );

    const maxDist = CAM_DISTANCE;
    const pitchCos = Math.cos(camPitch.current);
    const dirX = Math.sin(camYaw.current) * pitchCos;
    const dirY = Math.sin(camPitch.current);
    const dirZ = Math.cos(camYaw.current) * pitchCos;

    // March backward along camera ray to stop before walls
    let safeDist = maxDist;
    const steps = 10;
    for (let s = 1; s <= steps; s++) {
      const d = (s / steps) * maxDist;
      const tx = pivot.x + dirX * d;
      const tz = pivot.z + dirZ * d;
      if (isBlockedCameraPoint(tx, tz, boxColliders, 0.4)) {
        safeDist = Math.max(1.4, ((s - 1) / steps) * maxDist);
        break;
      }
    }

    let camY = Math.max(
      getHeight(pivot.x + dirX * safeDist, pivot.z + dirZ * safeDist) + 0.55,
      pivot.y + dirY * safeDist + 0.5
    );
    // Indoors: never let the camera climb through the ceiling
    const ceiling = getCeilingAt ? getCeilingAt(pos.current.x, pos.current.z, pos.current.y) : Infinity;
    const indoors = Number.isFinite(ceiling);
    if (indoors) camY = Math.min(camY, ceiling - 0.3);
    const desiredCamPos = desiredCamVec.current.set(pivot.x + dirX * safeDist, camY, pivot.z + dirZ * safeDist);

    // Warm interior glow follows the avatar only while indoors (light count never changes)
    glowLevel.current = THREE.MathUtils.lerp(glowLevel.current, indoors ? 1 : 0, Math.min(1, 6 * dt));
    if (glowRef?.current) {
      glowRef.current.intensity = glowLevel.current * 7;
      glowRef.current.position.set(pos.current.x, pos.current.y + (indoors ? Math.min(2.4, ceiling - 0.8) : 2.2), pos.current.z);
    }

    const camLerp = Math.min(1, 10.0 * dt);
    smoothedCamPos.current.lerp(desiredCamPos, camLerp);
    smoothedLook.current.lerp(pivot, camLerp);
    camera.position.copy(smoothedCamPos.current);
    camera.lookAt(smoothedLook.current);

    // Check interactable proximity around avatar
    let found: InteractableItem | null = null;
    let best = Infinity;
    for (let i = 0; i < interactables.length; i++) {
      const item = interactables[i];
      const d = Math.hypot(
        item.position[0] - pos.current.x,
        item.position[1] - (pos.current.y + 1.0),
        item.position[2] - pos.current.z
      );
      if (d <= item.radius && d < best) {
        best = d;
        found = item;
      }
    }
    if (found?.id !== currentInspect.current?.id) {
      currentInspect.current = found;
      onInspectChange?.(found);
    }

    // Periodic pose persistence only when player actually moved (avoids needless React/localStorage churn)
    if (t - lastSave.current > 3.0) {
      const prev = lastSavedPose.current;
      const moved =
        !prev ||
        Math.hypot(pos.current.x - prev.x, pos.current.z - prev.z) > 0.25 ||
        Math.abs(pos.current.y - prev.y) > 0.1 ||
        Math.abs(camYaw.current - prev.yaw) > 0.08;
      if (moved) {
        lastSave.current = t;
        lastSavedPose.current = {
          x: pos.current.x,
          y: pos.current.y,
          z: pos.current.z,
          yaw: camYaw.current,
        };
        onSavePose?.({
          position: [pos.current.x, pos.current.y, pos.current.z],
          yaw: camYaw.current,
          pitch: camPitch.current,
        });
      }
    }
  });

  return (
    <group ref={avatarGroupRef} name="white-city-player-avatar">
      <BlankAvatar refs={avatarRefs.current} />
    </group>
  );
}
