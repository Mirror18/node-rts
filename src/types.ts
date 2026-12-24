export type Faction = 'player' | 'neutral' | 'ai1' | 'ai2';

export type NodeType = 'core' | 'bastion' | 'relay' | 'forge' | 'anomaly' | 'dyson';

export type BuildSphereType = 'core' | 'bastion' | 'relay' | 'dyson';

export interface GameNode {
  id: string;
  x: number;
  y: number;
  radius: number;
  owner: Faction;
  units: number;
  maxUnits: number;
  level: number; // 1, 2, 3
  type: NodeType;
  productionRate: number; // units per second
  pulsePhase: number; // 0..1 for pulsing production ring
  turretAngle: number; // radians, for bastion defense turret
  lastTurretFireTime: number;
  underAttackTimer: number; // visual blink when taking damage
  overdriveTimer?: number; // active quantum overdrive duration
  empStunTimer?: number; // active EMP shutdown duration
  isConstructed?: boolean; // artificially constructed sphere
  dysonPulseTimer?: number; // periodic pulse timer for dyson spheres
}

export interface ShipParticle {
  offsetX: number;
  offsetY: number;
  wobbleSpeed: number;
  wobblePhase: number;
}

export interface Fleet {
  id: string;
  owner: Faction;
  sourceId: string;
  targetId: string;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  totalShips: number;
  currentShips: number;
  progress: number; // 0..1
  speed: number; // world units per second
  isWarp: boolean; // boosted by relay node
  particles: ShipParticle[];
  hasFlagship?: boolean; // Dreadnought escort
  flagshipHp?: number;
  stunTimer?: number; // EMP freeze
  isConstructor?: boolean; // Genesis constructor fleet deploying new sphere
  constructType?: BuildSphereType;
  constructTargetPos?: { x: number; y: number };
}

export interface CombatEffect {
  id: string;
  x: number;
  y: number;
  type: 'explosion' | 'shockwave' | 'laser' | 'dogfight' | 'ion_beam' | 'emp_wave' | 'sphere_spawn' | 'dyson_pulse';
  color: string;
  radius: number;
  maxRadius: number;
  life: number; // 0..1
  duration: number; // seconds
  targetX?: number; // for lasers
  targetY?: number;
}

export interface FloaterText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number; // 0..1
  duration: number;
}

export interface MissionDef {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  nodes: {
    id: string;
    x: number;
    y: number;
    owner: Faction;
    units: number;
    level: number;
    type: NodeType;
  }[];
  factions: Faction[];
  aiPersonalities: Record<string, 'aggressive' | 'economic' | 'balanced'>;
}

export type DoctrineId = 'blitz' | 'bastion' | 'orbital';

export interface ActionForecast {
  sourceNodeIds: string[];
  targetNodeId: string;
  totalSent: number;
  targetCurrentUnits: number;
  targetOwner: Faction;
  isReinforce: boolean;
  predictedOutcome: 'win' | 'lose' | 'reinforce';
  remainingUnits: number;
  description: string;
  estimatedTravelTime: number; // seconds
}

export type CommanderSkillId = 'overdrive' | 'ion_strike' | 'emp_blast';

export interface CommanderSkill {
  id: CommanderSkillId;
  name: string;
  hotkey: string;
  icon: string;
  description: string;
  cooldown: number; // total cooldown in seconds
  currentCooldown: number; // seconds remaining
  ready: boolean;
  targetMode: 'friendly_node' | 'ground_target' | 'instant';
}

export interface GameStats {
  elapsedTime: number;
  shipsDispatched: number;
  nodesCaptured: number;
  enemyFleetsIntercepted: number;
  nodesLost: number;
  spheresConstructed: number;
}
