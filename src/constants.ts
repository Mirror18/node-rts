import type { Faction, NodeType } from './types.ts';

export const FACTION_COLORS: Record<Faction, { main: string; glow: string; dark: string; name: string }> = {
  player: {
    main: '#00e5ff',
    glow: 'rgba(0, 229, 255, 0.4)',
    dark: '#00363a',
    name: '蓝光同盟 (Player)',
  },
  ai1: {
    main: '#ff1744',
    glow: 'rgba(255, 23, 68, 0.4)',
    dark: '#3e000c',
    name: '先锋掠食者 (Red AI)',
  },
  ai2: {
    main: '#ffd600',
    glow: 'rgba(255, 214, 0, 0.4)',
    dark: '#3e3200',
    name: '极星蜂群 (Yellow AI)',
  },
  neutral: {
    main: '#90a4ae',
    glow: 'rgba(144, 164, 174, 0.25)',
    dark: '#263238',
    name: '中立卫戍',
  },
};

export const NODE_CONFIG = {
  baseRadius: {
    1: 30,
    2: 42,
    3: 56,
  } as Record<number, number>,
  capacity: {
    1: 65,
    2: 130,
    3: 220,
  } as Record<number, number>,
  upgradeCost: {
    1: 25, // cost from 1 to 2
    2: 50, // cost from 2 to 3
  } as Record<number, number>,
  baseProductionRate: {
    core: { 1: 1.8, 2: 2.8, 3: 4.2 },
    bastion: { 1: 0.9, 2: 1.5, 3: 2.4 },
    relay: { 1: 1.3, 2: 2.0, 3: 3.0 },
    forge: { 1: 1.2, 2: 1.8, 3: 2.6 },
    anomaly: { 1: 0.6, 2: 1.0, 3: 1.6 },
    dyson: { 1: 3.2, 2: 4.8, 3: 6.8 },
  } as Record<NodeType, Record<number, number>>,
  bastion: {
    turretRange: 160,
    turretCooldown: 0.25, // seconds between shots
    turretDamage: 1, // ships destroyed per shot
    defenseMultiplier: 0.75, // takes 75% incoming damage (25% reduction)
  },
  relay: {
    speedMultiplier: 1.85, // fleets launched from or passing relay fly faster
  },
  forge: {
    flagshipBonusHp: 40,
    flagshipRailgunRange: 75,
  },
  anomaly: {
    gravitySlingshotRange: 135,
    cooldownRechargeBoost: 1.75,
  },
  dyson: {
    pulseInterval: 7.0, // seconds between energy radiation waves
    pulseRadius: 280, // radius to recharge friendly nodes and fleets
    reinforceAmount: 8, // units injected per pulse
  },
};

export const SPHERE_CONSTRUCTION_CONFIG = {
  minDistance: 110, // minimum distance from any other celestial node
  types: {
    core: {
      id: 'core' as const,
      name: '人工星核',
      icon: '🪐',
      cost: 20,
      desc: '人造微型星核，稳定产兵，深空战略跳板',
    },
    bastion: {
      id: 'bastion' as const,
      name: '要塞星垒',
      icon: '🛡️',
      cost: 28,
      desc: '自带主动激光防御炮塔与 25% 减伤护盾',
    },
    relay: {
      id: 'relay' as const,
      name: '折跃信标',
      icon: '⚡',
      cost: 22,
      desc: '构建超光速中继网络，赋予出发舰队 1.85x 航速',
    },
    dyson: {
      id: 'dyson' as const,
      name: '戴森球体',
      icon: '☀️',
      cost: 38,
      desc: '天体能量巨构，极速产兵并周期辐射补给周围星群',
    },
  },
};

export const COMMANDER_SKILLS_CONFIG = {
  overdrive: {
    id: 'overdrive' as const,
    name: '量子超频',
    hotkey: 'Q',
    icon: '⚡',
    description: '单星生产暴增 3.5x 并获得离子护盾 (8秒)',
    cooldown: 18,
    targetMode: 'friendly_node' as const,
    duration: 8,
    multiplier: 3.5,
  },
  ion_strike: {
    id: 'ion_strike' as const,
    name: '轨道离子炮',
    hotkey: 'W',
    icon: '☄️',
    description: '全图任意定点轰炸，轰杀范围内大批敌军与驻军',
    cooldown: 22,
    targetMode: 'ground_target' as const,
    damageRadius: 120,
    nodeDamagePercent: 0.45, // takes 45% of garrison
    maxFleetDamage: 60,
  },
  emp_blast: {
    id: 'emp_blast' as const,
    name: '全域电磁脉冲',
    hotkey: 'E',
    icon: '🌐',
    description: '瞬发全图冲击波，冻结所有敌方舰队并瘫痪防空炮台 (5秒)',
    cooldown: 28,
    targetMode: 'instant' as const,
    duration: 5,
  },
};

export const DOCTRINES_CONFIG = {
  blitz: {
    id: 'blitz' as const,
    name: '曲率闪击',
    icon: '⚡',
    desc: '舰队航速 +35%, 超频冷却 -25%',
  },
  bastion: {
    id: 'bastion' as const,
    name: '重装要塞',
    icon: '🛡️',
    desc: '要塞射程+35% 伤害+1, 己方受伤 -15%',
  },
  orbital: {
    id: 'orbital' as const,
    name: '天基灭绝',
    icon: '☄️',
    desc: '离子炮半径 +40%, EMP冻结延长至 7秒',
  },
};

export const FLEET_CONFIG = {
  baseSpeed: 115, // pixels per second
  warpSpeed: 215,
  dogfightRange: 24, // distance in pixels to trigger mid-space intercept
  dogfightRate: 14, // ships per second destroyed in intercept
  swarmVisualFactor: 0.35, // ship swarm radius expansion based on count
};
