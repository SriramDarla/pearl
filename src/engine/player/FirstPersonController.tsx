import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { ColliderCircle, InteractableItem, SpawnPose } from '../types';

interface FirstPersonControllerProps {
  spawn: SpawnPose;
  getHeight: (x: number, z: number) => number;
  isWalkable: (x: number, z: number) => boolean;
  colliders: ColliderCircle[];
  interactables: InteractableItem[];
  paused: boolean;
  introLockActive: boolean;
  eyeHeight?: number;
  walkSpeed?: number;
  sprintSpeed?: number;
  onStep?: (x: number, z: number, height: number) => void;
  onPositionUpdate?: (x: number, y: number, z: number) => void;
  onInspectChange?: (item: InteractableItem | null) => void;
  onInteract?: (item: InteractableItem) => void;
  onSavePose?: (pose: SpawnPose) => void;
  onPointerLockChange?: (locked: boolean) => void;
}

const MAX_PITCH = Math.PI * 0.44;
const PLAYER_RADIUS = 0.55;

export function FirstPersonController({
  spawn,
  getHeight,
  isWalkable,
  colliders,
  interactables,
  paused,
  introLockActive,
  eyeHeight = 1.72,
  walkSpeed = 4.1,
  sprintSpeed = 6.9,
  onStep,
  onPositionUpdate,
  onInspectChange,
  onInteract,
  onSavePose,
  onPointerLockChange,
}: FirstPersonControllerProps) {
  const { camera, gl } = useThree();
  const keys = useRef<Record<string, boolean>>({});
  const velocity = useRef(new THREE.Vector3());
  const yaw = useRef(spawn.yaw);
  const pitch = useRef(spawn.pitch);
  const locked = useRef(false);
  const bobPhase = useRef(0);
  const stepAccum = useRef(0);
  const lastSaveTime = useRef(0);
  const currentInspect = useRef<InteractableItem | null>(null);
  const euler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));
  const forward = useRef(new THREE.Vector3());
  const right = useRef(new THREE.Vector3());
  const moveDir = useRef(new THREE.Vector3());
  const upVec = useRef(new THREE.Vector3(0, 1, 0));
  const introTimer = useRef(0);

  // Set initial camera pose once on mount
  useEffect(() => {
    const groundY = getHeight(spawn.position[0], spawn.position[2]);
    camera.position.set(spawn.position[0], Math.max(groundY + eyeHeight, spawn.position[1]), spawn.position[2]);
    yaw.current = spawn.yaw;
    pitch.current = spawn.pitch;
    euler.current.set(pitch.current, yaw.current, 0, 'YXZ');
    camera.quaternion.setFromEuler(euler.current);
  }, [camera, eyeHeight, getHeight, spawn.pitch, spawn.position, spawn.yaw]);

  // Pointer lock & keyboard handlers
  useEffect(() => {
    const dom = gl.domElement;

    const handlePointerLockChange = () => {
      const isLocked = document.pointerLockElement === dom;
      locked.current = isLocked;
      onPointerLockChange?.(isLocked);
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!locked.current || paused || introLockActive) return;
      const sensitivity = 0.0021;
      yaw.current -= e.movementX * sensitivity;
      pitch.current = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch.current - e.movementY * sensitivity));
    };

    const handleClick = () => {
      if (paused || introLockActive) return;
      if (document.pointerLockElement !== dom) {
        dom.requestPointerLock?.();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      keys.current[e.code] = true;
      if (e.code === 'KeyE' && !paused && !introLockActive && currentInspect.current) {
        onInteract?.(currentInspect.current);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
    };

    document.addEventListener('pointerlockchange', handlePointerLockChange);
    document.addEventListener('mousemove', handleMouseMove);
    dom.addEventListener('click', handleClick);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      document.removeEventListener('pointerlockchange', handlePointerLockChange);
      document.removeEventListener('mousemove', handleMouseMove);
      dom.removeEventListener('click', handleClick);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gl.domElement, introLockActive, onInteract, onPointerLockChange, paused]);

  // Release pointer lock when paused
  useEffect(() => {
    if (paused && document.pointerLockElement === gl.domElement) {
      document.exitPointerLock?.();
    }
  }, [gl.domElement, paused]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);

    // Subtle cinematic breathing sway during the opening vista
    if (introLockActive) {
      introTimer.current += dt;
      const swayYaw = Math.sin(introTimer.current * 0.45) * 0.012;
      const swayPitch = Math.sin(introTimer.current * 0.3) * 0.008;
      euler.current.set(pitch.current + swayPitch, yaw.current + swayYaw, 0, 'YXZ');
      camera.quaternion.setFromEuler(euler.current);
      return;
    }

    euler.current.set(pitch.current, yaw.current, 0, 'YXZ');
    camera.quaternion.setFromEuler(euler.current);

    if (paused) {
      velocity.current.multiplyScalar(0.85);
      return;
    }

    // Horizontal look basis
    forward.current.set(0, 0, -1).applyAxisAngle(upVec.current, yaw.current);
    right.current.set(1, 0, 0).applyAxisAngle(upVec.current, yaw.current);

    moveDir.current.set(0, 0, 0);
    if (keys.current['KeyW'] || keys.current['ArrowUp']) moveDir.current.add(forward.current);
    if (keys.current['KeyS'] || keys.current['ArrowDown']) moveDir.current.sub(forward.current);
    if (keys.current['KeyD'] || keys.current['ArrowRight']) moveDir.current.add(right.current);
    if (keys.current['KeyA'] || keys.current['ArrowLeft']) moveDir.current.sub(right.current);

    const isMoving = moveDir.current.lengthSq() > 0;
    if (isMoving) moveDir.current.normalize();

    const sprinting = Boolean(keys.current['ShiftLeft'] || keys.current['ShiftRight']);
    const targetSpeed = isMoving ? (sprinting ? sprintSpeed : walkSpeed) : 0;

    const targetVx = moveDir.current.x * targetSpeed;
    const targetVz = moveDir.current.z * targetSpeed;
    const accel = isMoving ? 9.5 : 10.5;
    velocity.current.x = THREE.MathUtils.lerp(velocity.current.x, targetVx, Math.min(1, accel * dt));
    velocity.current.z = THREE.MathUtils.lerp(velocity.current.z, targetVz, Math.min(1, accel * dt));

    let nextX = camera.position.x + velocity.current.x * dt;
    let nextZ = camera.position.z + velocity.current.z * dt;

    // Terrain walkability / coastline guard
    if (!isWalkable(nextX, nextZ)) {
      if (isWalkable(nextX, camera.position.z)) {
        nextZ = camera.position.z;
        velocity.current.z = 0;
      } else if (isWalkable(camera.position.x, nextZ)) {
        nextX = camera.position.x;
        velocity.current.x = 0;
      } else {
        nextX = camera.position.x;
        nextZ = camera.position.z;
        velocity.current.set(0, 0, 0);
      }
    }

    // Circle colliders (boulders, lighthouse, cottage)
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      const dx = nextX - c.x;
      const dz = nextZ - c.z;
      const minDist = c.radius + PLAYER_RADIUS;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist && distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = minDist - dist;
        nextX += (dx / dist) * push;
        nextZ += (dz / dist) * push;
      }
    }

    const groundY = getHeight(nextX, nextZ);
    const speed = Math.hypot(velocity.current.x, velocity.current.z);

    // Natural head-bob and footstep trigger
    let bobY = 0;
    if (speed > 0.35) {
      bobPhase.current += dt * (sprinting ? 10.2 : 6.8);
      bobY = Math.sin(bobPhase.current) * (sprinting ? 0.055 : 0.032);
      stepAccum.current += speed * dt;
      const stride = sprinting ? 2.15 : 1.75;
      if (stepAccum.current >= stride) {
        stepAccum.current = 0;
        onStep?.(nextX, nextZ, groundY);
      }
    } else {
      bobY = Math.sin(state.clock.elapsedTime * 1.1) * 0.006;
    }

    camera.position.x = nextX;
    camera.position.z = nextZ;
    const targetY = groundY + eyeHeight + bobY;
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, Math.min(1, 14 * dt));

    onPositionUpdate?.(nextX, camera.position.y, nextZ);

    // Check interactable proximity & facing angle
    let found: InteractableItem | null = null;
    let bestScore = Infinity;
    const lookDir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    for (let i = 0; i < interactables.length; i++) {
      const item = interactables[i];
      const dx = item.position[0] - camera.position.x;
      const dy = item.position[1] - camera.position.y;
      const dz = item.position[2] - camera.position.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist <= item.radius) {
        const dot = (dx * lookDir.x + dy * lookDir.y + dz * lookDir.z) / Math.max(0.001, dist);
        if (dot > 0.35 && dist < bestScore) {
          bestScore = dist;
          found = item;
        }
      }
    }

    if (found?.id !== currentInspect.current?.id) {
      currentInspect.current = found;
      onInspectChange?.(found);
    }

    // Periodically save player pose
    if (state.clock.elapsedTime - lastSaveTime.current > 2.5) {
      lastSaveTime.current = state.clock.elapsedTime;
      onSavePose?.({
        position: [nextX, camera.position.y, nextZ],
        yaw: yaw.current,
        pitch: pitch.current,
      });
    }
  });

  return null;
}
