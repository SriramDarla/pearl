import type { RefObject } from 'react';
import type * as THREE from 'three';

/** Vertical offset of the hip pivot (body group origin) above the feet. */
export const AVATAR_BODY_Y = 0.46;

export interface AvatarRefs {
  body: RefObject<THREE.Group>;
  head: RefObject<THREE.Mesh>;
  leftArm: RefObject<THREE.Group>;
  rightArm: RefObject<THREE.Group>;
  leftLeg: RefObject<THREE.Group>;
  rightLeg: RefObject<THREE.Group>;
}

const SKIN = '#fbfbf9';
const SKIN_SHADE = '#f1f1ee';

/**
 * Blank chibi courier-proportioned avatar: oversized round head, small egg body,
 * stubby limbs, mitten hands, round boots. Completely featureless and white.
 * ~1.6 units tall with the head about 40% of the height.
 */
export function BlankAvatar({ refs }: { refs: AvatarRefs }) {
  return (
    <>
      {/* soft contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <circleGeometry args={[0.36, 24]} />
        <meshBasicMaterial color="#1a2028" transparent opacity={0.16} depthWrite={false} />
      </mesh>

      <group ref={refs.body} position={[0, AVATAR_BODY_Y, 0]}>
        {/* egg-shaped torso */}
        <mesh position={[0, 0.3, 0]} scale={[1.0, 1.18, 0.92]} castShadow receiveShadow>
          <sphereGeometry args={[0.27, 24, 18]} />
          <meshStandardMaterial color={SKIN} roughness={0.7} />
        </mesh>

        {/* oversized blank head */}
        <mesh ref={refs.head} position={[0, 0.84, 0]} scale={[1.0, 0.95, 1.0]} castShadow receiveShadow>
          <sphereGeometry args={[0.33, 32, 24]} />
          <meshStandardMaterial color={SKIN} roughness={0.62} />
        </mesh>

        {/* arms: stubby capsule + round mitten */}
        <group ref={refs.leftArm} position={[-0.3, 0.46, 0]} rotation={[0, 0, 0.12]}>
          <mesh position={[0, -0.16, 0]} castShadow>
            <capsuleGeometry args={[0.075, 0.2, 8, 12]} />
            <meshStandardMaterial color={SKIN_SHADE} roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.37, 0]} castShadow>
            <sphereGeometry args={[0.105, 16, 12]} />
            <meshStandardMaterial color={SKIN} roughness={0.7} />
          </mesh>
        </group>
        <group ref={refs.rightArm} position={[0.3, 0.46, 0]} rotation={[0, 0, -0.12]}>
          <mesh position={[0, -0.16, 0]} castShadow>
            <capsuleGeometry args={[0.075, 0.2, 8, 12]} />
            <meshStandardMaterial color={SKIN_SHADE} roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.37, 0]} castShadow>
            <sphereGeometry args={[0.105, 16, 12]} />
            <meshStandardMaterial color={SKIN} roughness={0.7} />
          </mesh>
        </group>

        {/* legs: short thick capsule + round boot */}
        <group ref={refs.leftLeg} position={[-0.13, 0.02, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.1, 0.18, 8, 12]} />
            <meshStandardMaterial color={SKIN_SHADE} roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.39, 0.05]} scale={[1.0, 0.68, 1.4]} castShadow>
            <sphereGeometry args={[0.13, 16, 12]} />
            <meshStandardMaterial color={SKIN} roughness={0.7} />
          </mesh>
        </group>
        <group ref={refs.rightLeg} position={[0.13, 0.02, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.1, 0.18, 8, 12]} />
            <meshStandardMaterial color={SKIN_SHADE} roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.39, 0.05]} scale={[1.0, 0.68, 1.4]} castShadow>
            <sphereGeometry args={[0.13, 16, 12]} />
            <meshStandardMaterial color={SKIN} roughness={0.7} />
          </mesh>
        </group>
      </group>
    </>
  );
}
