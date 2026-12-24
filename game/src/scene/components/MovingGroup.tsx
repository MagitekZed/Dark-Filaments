import * as THREE from 'three'
import { KinematicsTracer } from './StellarKinematics'

// Moving Group — a coherent population of stars that formed together
// and still shares a common space-velocity vector, but has drifted
// apart enough that the group is no longer gravitationally bound.
// Real-world examples: the Ursa Major Moving Group (most of the Big
// Dipper stars), the Hyades Moving Group, the Beta Pictoris group.
//
// Visual signature is synchronized proper motion across a subset of
// otherwise unrelated-looking stars (neighbours.ts, MOVING_GROUP). Reuses
// the KinematicsTracer primitive with a shared direction so the group's
// parallel arrows pop out of the scene — especially against the
// random-direction Stellar Kinematics tracers when both are owned.

const DIRECTION: [number, number, number] = [0.6, 0.3, -0.5]
// Pale teal-green, distinct from Stellar Kinematics (pale blue) and Peculiar
// Velocity (warm magenta), and a little thicker than the former.
const COLOR = new THREE.Color(0.50, 0.88, 0.78)

/** One member's share of the common motion. Mount it inside the star's group. */
export function MovingGroupTracer({ starRadius }: { starRadius: number }) {
  return <KinematicsTracer direction={DIRECTION} length={5.5} radius={0.11} startOffset={starRadius} color={COLOR} />
}
