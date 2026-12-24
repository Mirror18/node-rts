import type { MissionDef, NodeType } from '../types.ts';

export const MISSIONS: MissionDef[] = [
  {
    id: 'mission_1',
    name: '星际拓荒 (Frontier Orbit)',
    subtitle: '第一关：基础出兵与中立占领',
    description: '熟悉舰队调度机制：选中你的星球并拖拽航线前往中立节点。击溃红色先锋夺取全星系！',
    factions: ['player', 'ai1', 'neutral'],
    aiPersonalities: {
      ai1: 'balanced',
    },
    nodes: [
      // Player starting cluster (Left)
      { id: 'p1', x: 220, y: 360, owner: 'player', units: 40, level: 2, type: 'core' },
      { id: 'p2', x: 180, y: 520, owner: 'player', units: 25, level: 1, type: 'core' },

      // Neutral expansion zone (Center)
      { id: 'n1', x: 480, y: 260, owner: 'neutral', units: 15, level: 1, type: 'core' },
      { id: 'n2', x: 500, y: 440, owner: 'neutral', units: 20, level: 1, type: 'core' },
      { id: 'n3', x: 520, y: 620, owner: 'neutral', units: 12, level: 1, type: 'core' },

      // Enemy AI cluster (Right)
      { id: 'e1', x: 820, y: 380, owner: 'ai1', units: 35, level: 2, type: 'core' },
      { id: 'e2', x: 860, y: 540, owner: 'ai1', units: 20, level: 1, type: 'core' },
    ],
  },
  {
    id: 'mission_2',
    name: '要塞海峡 (Fortress Chokepoint)',
    subtitle: '第二关：要塞炮台与阻截攻防',
    description: '中央枢纽是坚固的【要塞堡垒（Bastion）】，自带主动防御激光炮并减免伤害。善用集结突破！',
    factions: ['player', 'ai1', 'neutral'],
    aiPersonalities: {
      ai1: 'aggressive',
    },
    nodes: [
      // Player side
      { id: 'p1', x: 200, y: 300, owner: 'player', units: 50, level: 2, type: 'core' },
      { id: 'p2', x: 180, y: 540, owner: 'player', units: 35, level: 1, type: 'core' },

      // Central Chokepoint Bastions
      { id: 'c1', x: 520, y: 320, owner: 'neutral', units: 30, level: 2, type: 'bastion' },
      { id: 'c2', x: 520, y: 520, owner: 'neutral', units: 30, level: 2, type: 'bastion' },

      // Side resource nodes
      { id: 'n1', x: 520, y: 140, owner: 'neutral', units: 15, level: 1, type: 'core' },
      { id: 'n2', x: 520, y: 700, owner: 'neutral', units: 15, level: 1, type: 'core' },

      // Enemy AI side
      { id: 'e1', x: 840, y: 300, owner: 'ai1', units: 45, level: 2, type: 'core' },
      { id: 'e2', x: 860, y: 540, owner: 'ai1', units: 35, level: 1, type: 'core' },
    ],
  },
  {
    id: 'mission_3',
    name: '三国争雄 (Tri-Star Hegemony)',
    subtitle: '第三关：三方混战与拉扯博弈',
    description: '面对红色先锋与黄色极星蜂群的两线夹击。在他们互相消耗时趁虚而入，围魏救赵！',
    factions: ['player', 'ai1', 'ai2', 'neutral'],
    aiPersonalities: {
      ai1: 'aggressive',
      ai2: 'economic',
    },
    nodes: [
      // Player (Bottom Center)
      { id: 'p1', x: 520, y: 680, owner: 'player', units: 55, level: 2, type: 'core' },
      { id: 'p2', x: 360, y: 620, owner: 'player', units: 30, level: 1, type: 'core' },
      { id: 'p3', x: 680, y: 620, owner: 'player', units: 30, level: 1, type: 'core' },

      // AI 1 Red (Top Left)
      { id: 'e1', x: 220, y: 220, owner: 'ai1', units: 50, level: 2, type: 'core' },
      { id: 'e2', x: 380, y: 180, owner: 'ai1', units: 30, level: 1, type: 'bastion' },

      // AI 2 Yellow (Top Right)
      { id: 'y1', x: 820, y: 220, owner: 'ai2', units: 50, level: 2, type: 'core' },
      { id: 'y2', x: 660, y: 180, owner: 'ai2', units: 30, level: 1, type: 'bastion' },

      // Central Core & Neutrals
      { id: 'mid', x: 520, y: 380, owner: 'neutral', units: 40, level: 3, type: 'core' },
      { id: 'n1', x: 320, y: 400, owner: 'neutral', units: 20, level: 1, type: 'relay' },
      { id: 'n2', x: 720, y: 400, owner: 'neutral', units: 20, level: 1, type: 'relay' },
    ],
  },
  {
    id: 'mission_4',
    name: '曲率闪击 (Warp Velocity)',
    subtitle: '第四关：折跃中继与极速突袭',
    description: '通过【折跃节点（Relay）】调遣的舰队拥有超高航速。多点开花，建立无缝折跃运输网络！',
    factions: ['player', 'ai1', 'neutral'],
    aiPersonalities: {
      ai1: 'aggressive',
    },
    nodes: [
      // Player
      { id: 'p1', x: 180, y: 420, owner: 'player', units: 60, level: 2, type: 'core' },
      { id: 'pr1', x: 320, y: 260, owner: 'player', units: 25, level: 1, type: 'relay' },
      { id: 'pr2', x: 320, y: 580, owner: 'player', units: 25, level: 1, type: 'relay' },

      // Central Relays & Forts
      { id: 'cr1', x: 520, y: 420, owner: 'neutral', units: 35, level: 2, type: 'bastion' },
      { id: 'cn1', x: 520, y: 180, owner: 'neutral', units: 20, level: 1, type: 'relay' },
      { id: 'cn2', x: 520, y: 660, owner: 'neutral', units: 20, level: 1, type: 'relay' },

      // Enemy AI
      { id: 'er1', x: 720, y: 260, owner: 'ai1', units: 25, level: 1, type: 'relay' },
      { id: 'er2', x: 720, y: 580, owner: 'ai1', units: 25, level: 1, type: 'relay' },
      { id: 'e1', x: 860, y: 420, owner: 'ai1', units: 60, level: 2, type: 'core' },
    ],
  },
  {
    id: 'mission_5',
    name: '奇点无畏 (Singularity & Dreadnought)',
    subtitle: '第五关：深空奇点与无畏旗舰造船厂',
    description: '争夺星系中央的【引力奇点（Anomaly）】获取冷却急速充能！占领【母舰造船厂（Forge）】发射重型无畏旗舰护航编队！配合指挥官技能（Q/W/E）终结敌人！',
    factions: ['player', 'ai1', 'ai2', 'neutral'],
    aiPersonalities: {
      ai1: 'aggressive',
      ai2: 'balanced',
    },
    nodes: [
      // Player
      { id: 'p1', x: 180, y: 420, owner: 'player', units: 65, level: 2, type: 'core' },
      { id: 'p_forge', x: 300, y: 260, owner: 'player', units: 35, level: 2, type: 'forge' },
      { id: 'p_relay', x: 300, y: 580, owner: 'player', units: 30, level: 1, type: 'relay' },

      // Central Cosmic Singularity Anomaly
      { id: 'anomaly_mid', x: 520, y: 420, owner: 'neutral', units: 45, level: 3, type: 'anomaly' },
      { id: 'mid_bastion1', x: 520, y: 200, owner: 'neutral', units: 30, level: 2, type: 'bastion' },
      { id: 'mid_bastion2', x: 520, y: 640, owner: 'neutral', units: 30, level: 2, type: 'bastion' },

      // Enemy AI 1 Red
      { id: 'e1', x: 860, y: 280, owner: 'ai1', units: 60, level: 2, type: 'core' },
      { id: 'e_forge', x: 740, y: 180, owner: 'ai1', units: 35, level: 2, type: 'forge' },

      // Enemy AI 2 Yellow
      { id: 'y1', x: 860, y: 560, owner: 'ai2', units: 60, level: 2, type: 'core' },
      { id: 'y_relay', x: 740, y: 660, owner: 'ai2', units: 30, level: 2, type: 'relay' },
    ],
  },
  {
    id: 'mission_6',
    name: '双子星峡 (Binary Twin Nebulae)',
    subtitle: '第六关：双星峡谷与折跃廊道',
    description: '星系被一道虚空大峡谷分割为南北两片星区。夺取连接南北的两条折跃廊道，构筑双线合围！',
    factions: ['player', 'ai1', 'ai2', 'neutral'],
    aiPersonalities: {
      ai1: 'aggressive',
      ai2: 'economic',
    },
    nodes: [
      // Northern Cluster
      { id: 'p_north', x: 200, y: 220, owner: 'player', units: 50, level: 2, type: 'core' },
      { id: 'p_forge1', x: 340, y: 160, owner: 'player', units: 30, level: 1, type: 'forge' },
      { id: 'mid_north', x: 520, y: 200, owner: 'neutral', units: 25, level: 2, type: 'relay' },
      { id: 'ai1_north', x: 700, y: 160, owner: 'ai1', units: 30, level: 1, type: 'forge' },
      { id: 'ai1_base', x: 840, y: 220, owner: 'ai1', units: 55, level: 2, type: 'core' },

      // Central Chokepoints
      { id: 'choke_w', x: 380, y: 420, owner: 'neutral', units: 35, level: 2, type: 'bastion' },
      { id: 'choke_mid', x: 520, y: 420, owner: 'neutral', units: 40, level: 2, type: 'anomaly' },
      { id: 'choke_e', x: 660, y: 420, owner: 'neutral', units: 35, level: 2, type: 'bastion' },

      // Southern Cluster
      { id: 'p_south', x: 200, y: 620, owner: 'player', units: 50, level: 2, type: 'core' },
      { id: 'p_relay2', x: 340, y: 680, owner: 'player', units: 25, level: 1, type: 'relay' },
      { id: 'mid_south', x: 520, y: 640, owner: 'neutral', units: 25, level: 2, type: 'relay' },
      { id: 'ai2_relay', x: 700, y: 680, owner: 'ai2', units: 25, level: 1, type: 'relay' },
      { id: 'ai2_base', x: 840, y: 620, owner: 'ai2', units: 55, level: 2, type: 'core' },
    ],
  },
  {
    id: 'mission_7',
    name: '风暴熔炉 (Solar Radiation Crucible)',
    subtitle: '第七关：超能核心与两翼夹击',
    description: '星系中央矗立着产能惊人的 Lv.3 超能巨星【Solar Apex】，夺取它可获得源源不断的战机海！小心双侧敌军争抢！',
    factions: ['player', 'ai1', 'ai2', 'neutral'],
    aiPersonalities: {
      ai1: 'aggressive',
      ai2: 'aggressive',
    },
    nodes: [
      // Player Base (Left)
      { id: 'p1', x: 180, y: 420, owner: 'player', units: 60, level: 2, type: 'core' },
      { id: 'p_relay', x: 280, y: 280, owner: 'player', units: 30, level: 1, type: 'relay' },
      { id: 'p_forge', x: 280, y: 560, owner: 'player', units: 30, level: 1, type: 'forge' },

      // Super Apex Center
      { id: 'solar_apex', x: 520, y: 420, owner: 'neutral', units: 50, level: 3, type: 'core' },
      { id: 'orbit_n', x: 520, y: 220, owner: 'neutral', units: 25, level: 2, type: 'bastion' },
      { id: 'orbit_s', x: 520, y: 620, owner: 'neutral', units: 25, level: 2, type: 'bastion' },

      // Enemy AI 1 Top-Right
      { id: 'e1', x: 840, y: 260, owner: 'ai1', units: 55, level: 2, type: 'core' },
      { id: 'e_forge', x: 720, y: 220, owner: 'ai1', units: 30, level: 2, type: 'forge' },

      // Enemy AI 2 Bottom-Right
      { id: 'y1', x: 840, y: 580, owner: 'ai2', units: 55, level: 2, type: 'core' },
      { id: 'y_relay', x: 720, y: 620, owner: 'ai2', units: 30, level: 2, type: 'relay' },
    ],
  },
  {
    id: 'mission_8',
    name: '铁幕总塞 (The Iron Citadel)',
    subtitle: '第八关：先锋铁壁总要塞攻坚',
    description: '敌方建立了一座环形防护总要塞【Citadel】，两侧由重炮要塞扼守。利用轨道离子炮 [W] 与电磁脉冲 [E] 撕开缺口！',
    factions: ['player', 'ai1', 'neutral'],
    aiPersonalities: {
      ai1: 'aggressive',
    },
    nodes: [
      // Player Fleet Staging Area
      { id: 'p1', x: 160, y: 420, owner: 'player', units: 70, level: 2, type: 'core' },
      { id: 'p2', x: 240, y: 240, owner: 'player', units: 40, level: 2, type: 'forge' },
      { id: 'p3', x: 240, y: 600, owner: 'player', units: 40, level: 2, type: 'relay' },

      // Staging Islands
      { id: 'island_t', x: 440, y: 200, owner: 'neutral', units: 20, level: 1, type: 'relay' },
      { id: 'island_m', x: 440, y: 420, owner: 'neutral', units: 30, level: 2, type: 'anomaly' },
      { id: 'island_b', x: 440, y: 640, owner: 'neutral', units: 20, level: 1, type: 'relay' },

      // Enemy Citadel Fortress Ring
      { id: 'c_guard_top', x: 680, y: 240, owner: 'ai1', units: 45, level: 2, type: 'bastion' },
      { id: 'c_guard_bot', x: 680, y: 600, owner: 'ai1', units: 45, level: 2, type: 'bastion' },
      { id: 'c_forge', x: 740, y: 420, owner: 'ai1', units: 40, level: 2, type: 'forge' },
      { id: 'citadel_core', x: 880, y: 420, owner: 'ai1', units: 90, level: 3, type: 'core' },
    ],
  },
  {
    id: 'mission_9',
    name: '折跃群岛 (Abyssal Archipelago)',
    subtitle: '第九关：深渊孤岛与闪电空投',
    description: '深渊孤岛全线依靠【折跃中继】与【黑洞奇点】连接。航速极快、瞬息万变，极其考验微操与预判截击！',
    factions: ['player', 'ai1', 'ai2', 'neutral'],
    aiPersonalities: {
      ai1: 'aggressive',
      ai2: 'economic',
    },
    nodes: [
      // Player
      { id: 'p1', x: 180, y: 300, owner: 'player', units: 50, level: 2, type: 'core' },
      { id: 'p2', x: 180, y: 540, owner: 'player', units: 45, level: 2, type: 'relay' },

      // Archipelago Rings
      { id: 'ring_1', x: 360, y: 220, owner: 'neutral', units: 20, level: 1, type: 'relay' },
      { id: 'ring_2', x: 360, y: 420, owner: 'neutral', units: 35, level: 2, type: 'anomaly' },
      { id: 'ring_3', x: 360, y: 620, owner: 'neutral', units: 20, level: 1, type: 'forge' },

      { id: 'mid_1', x: 520, y: 160, owner: 'neutral', units: 25, level: 2, type: 'bastion' },
      { id: 'mid_2', x: 520, y: 420, owner: 'neutral', units: 45, level: 3, type: 'core' },
      { id: 'mid_3', x: 520, y: 680, owner: 'neutral', units: 25, level: 2, type: 'bastion' },

      { id: 'ring_4', x: 680, y: 220, owner: 'neutral', units: 20, level: 1, type: 'relay' },
      { id: 'ring_5', x: 680, y: 420, owner: 'neutral', units: 35, level: 2, type: 'anomaly' },
      { id: 'ring_6', x: 680, y: 620, owner: 'neutral', units: 20, level: 1, type: 'forge' },

      // Enemies
      { id: 'e1', x: 860, y: 260, owner: 'ai1', units: 55, level: 2, type: 'core' },
      { id: 'y1', x: 860, y: 580, owner: 'ai2', units: 55, level: 2, type: 'core' },
    ],
  },
  {
    id: 'mission_10',
    name: '欧米茄终局 (Omega Singularity: Final War)',
    subtitle: '第十关：全域全要素终局巅峰决战',
    description: '涵盖所有要素的终极银河对决：双黑洞奇点、双造船厂、重装要塞与三方全图超限武器混战！征服星系，登顶传奇指挥官！',
    factions: ['player', 'ai1', 'ai2', 'neutral'],
    aiPersonalities: {
      ai1: 'aggressive',
      ai2: 'aggressive',
    },
    nodes: [
      // Player Alliance (West)
      { id: 'p_capital', x: 160, y: 420, owner: 'player', units: 75, level: 3, type: 'core' },
      { id: 'p_forge', x: 260, y: 240, owner: 'player', units: 40, level: 2, type: 'forge' },
      { id: 'p_relay', x: 260, y: 600, owner: 'player', units: 40, level: 2, type: 'relay' },

      // Neutral Outer Rim
      { id: 'rim_nw', x: 400, y: 160, owner: 'neutral', units: 25, level: 1, type: 'relay' },
      { id: 'rim_sw', x: 400, y: 680, owner: 'neutral', units: 25, level: 1, type: 'relay' },

      // Central Dual Singularities
      { id: 'anomaly_north', x: 460, y: 320, owner: 'neutral', units: 40, level: 2, type: 'anomaly' },
      { id: 'anomaly_south', x: 460, y: 520, owner: 'neutral', units: 40, level: 2, type: 'anomaly' },
      { id: 'bastion_center', x: 560, y: 420, owner: 'neutral', units: 55, level: 3, type: 'bastion' },
      { id: 'forge_center', x: 640, y: 420, owner: 'neutral', units: 45, level: 2, type: 'forge' },

      // Neutral East Rim
      { id: 'rim_ne', x: 700, y: 160, owner: 'neutral', units: 25, level: 1, type: 'relay' },
      { id: 'rim_se', x: 700, y: 680, owner: 'neutral', units: 25, level: 1, type: 'relay' },

      // Red Vanguard (North-East)
      { id: 'e_capital', x: 880, y: 240, owner: 'ai1', units: 75, level: 3, type: 'core' },
      { id: 'e_forge', x: 780, y: 280, owner: 'ai1', units: 40, level: 2, type: 'forge' },

      // Yellow Swarm (South-East)
      { id: 'y_capital', x: 880, y: 600, owner: 'ai2', units: 75, level: 3, type: 'core' },
      { id: 'y_relay', x: 780, y: 560, owner: 'ai2', units: 40, level: 2, type: 'relay' },
    ],
  },
  {
    id: 'mission_11',
    name: '深空创世纪 (Genesis Void: The Bridge Builders)',
    subtitle: '第十一关：绝对虚空断崖与深空人工筑球',
    description: '星系中间横亘着 600 光年的绝对虚空断崖！常规航线无法直接跨越。按下【B】键开启球体建造模式，在虚空中央筑造【折跃信标】与【人工星核】，建立深空跳板突袭敌方总基地！',
    factions: ['player', 'ai1', 'neutral'],
    aiPersonalities: {
      ai1: 'aggressive',
    },
    nodes: [
      // Player Base (West)
      { id: 'p_core', x: 180, y: 420, owner: 'player', units: 65, level: 2, type: 'core' },
      { id: 'p_top', x: 260, y: 260, owner: 'player', units: 35, level: 2, type: 'core' },
      { id: 'p_bot', x: 260, y: 580, owner: 'player', units: 35, level: 2, type: 'forge' },

      // Outer flanking islands (North & South)
      { id: 'north_island', x: 520, y: 160, owner: 'neutral', units: 25, level: 1, type: 'bastion' },
      { id: 'south_island', x: 520, y: 680, owner: 'neutral', units: 25, level: 1, type: 'relay' },

      // Enemy Vanguard Base (East)
      { id: 'e_core', x: 860, y: 420, owner: 'ai1', units: 70, level: 2, type: 'core' },
      { id: 'e_bastion', x: 780, y: 260, owner: 'ai1', units: 40, level: 2, type: 'bastion' },
      { id: 'e_forge', x: 780, y: 580, owner: 'ai1', units: 40, level: 2, type: 'forge' },
    ],
  },
  {
    id: 'mission_12',
    name: '戴森巨构 (Dyson Megastructure: Solar Cradle)',
    subtitle: '第十二关：恒星戴森球与能量狂潮',
    description: '中央矗立着失落远古文明留下的【戴森天体巨构 (Dyson Sphere)】，每隔 7 秒向全星系辐射能量脉冲波！两翼赤红先锋与极星蜂群正全军扑向戴森球，通过建造星垒球体阻截敌军，夺取戴森球实现战力暴涨！',
    factions: ['player', 'ai1', 'ai2', 'neutral'],
    aiPersonalities: {
      ai1: 'aggressive',
      ai2: 'aggressive',
    },
    nodes: [
      // Player Base (Left)
      { id: 'p1', x: 180, y: 420, owner: 'player', units: 60, level: 2, type: 'core' },
      { id: 'p_relay', x: 280, y: 240, owner: 'player', units: 35, level: 2, type: 'relay' },
      { id: 'p_forge', x: 280, y: 600, owner: 'player', units: 35, level: 2, type: 'forge' },

      // Central Great Dyson Sphere
      { id: 'dyson_prime', x: 520, y: 420, owner: 'neutral', units: 50, level: 3, type: 'dyson' },
      { id: 'dyson_guard_n', x: 520, y: 220, owner: 'neutral', units: 30, level: 2, type: 'bastion' },
      { id: 'dyson_guard_s', x: 520, y: 620, owner: 'neutral', units: 30, level: 2, type: 'bastion' },

      // Red Vanguard (North-East)
      { id: 'e1', x: 860, y: 240, owner: 'ai1', units: 65, level: 2, type: 'core' },
      { id: 'e_forge', x: 740, y: 180, owner: 'ai1', units: 35, level: 2, type: 'forge' },

      // Yellow Swarm (South-East)
      { id: 'y1', x: 860, y: 600, owner: 'ai2', units: 65, level: 2, type: 'core' },
      { id: 'y_relay', x: 740, y: 660, owner: 'ai2', units: 35, level: 2, type: 'relay' },
    ],
  },
  {
    id: 'mission_13',
    name: '无星荒漠 (Barren Expanse: Custom Topology)',
    subtitle: '第十三关：荒芜虚空与自由星图拓扑',
    description: '深空荒芜死寂，仅有零星中立残骸。战略的破局之法是【深空自由创生】——在开阔空域自由建造你的要塞堡垒网与戴森球群，完全自定义你的星图拓扑防御线，迎击双向来犯的敌人！',
    factions: ['player', 'ai1', 'ai2', 'neutral'],
    aiPersonalities: {
      ai1: 'economic',
      ai2: 'aggressive',
    },
    nodes: [
      // Player Capital
      { id: 'p_capital', x: 200, y: 420, owner: 'player', units: 75, level: 3, type: 'core' },

      // Barren Outposts
      { id: 'barren_nw', x: 380, y: 240, owner: 'neutral', units: 15, level: 1, type: 'core' },
      { id: 'barren_sw', x: 380, y: 600, owner: 'neutral', units: 15, level: 1, type: 'core' },
      { id: 'barren_center', x: 520, y: 420, owner: 'neutral', units: 25, level: 1, type: 'anomaly' },

      // AI 1 (Top East)
      { id: 'e_capital', x: 840, y: 240, owner: 'ai1', units: 70, level: 2, type: 'core' },
      { id: 'e_bastion', x: 680, y: 180, owner: 'ai1', units: 30, level: 1, type: 'bastion' },

      // AI 2 (Bottom East)
      { id: 'y_capital', x: 840, y: 600, owner: 'ai2', units: 70, level: 2, type: 'core' },
      { id: 'y_relay', x: 680, y: 660, owner: 'ai2', units: 30, level: 1, type: 'relay' },
    ],
  },
  {
    id: 'mission_14',
    name: '终焉天体海 (Omega Celestial Horizon: Grand War)',
    subtitle: '第十四关：银河终焉宏构诸神黄昏决战',
    description: '银河战役最高殿堂：双黑洞奇点、戴森超能巨构、重装工业星坞与全域自由筑球体系交汇！三方全图超限火力对决，利用建造球体构筑战略纵深，以雷霆万钧之势征服全星系！',
    factions: ['player', 'ai1', 'ai2', 'neutral'],
    aiPersonalities: {
      ai1: 'aggressive',
      ai2: 'aggressive',
    },
    nodes: [
      // Player Citadel
      { id: 'p_throne', x: 160, y: 420, owner: 'player', units: 85, level: 3, type: 'core' },
      { id: 'p_forge', x: 260, y: 220, owner: 'player', units: 45, level: 2, type: 'forge' },
      { id: 'p_relay', x: 260, y: 620, owner: 'player', units: 45, level: 2, type: 'relay' },

      // Central Megastructures
      { id: 'omega_dyson', x: 520, y: 420, owner: 'neutral', units: 60, level: 3, type: 'dyson' },
      { id: 'omega_singularity_1', x: 440, y: 260, owner: 'neutral', units: 35, level: 2, type: 'anomaly' },
      { id: 'omega_singularity_2', x: 440, y: 580, owner: 'neutral', units: 35, level: 2, type: 'anomaly' },
      { id: 'omega_bastion_top', x: 600, y: 260, owner: 'neutral', units: 40, level: 2, type: 'bastion' },
      { id: 'omega_bastion_bot', x: 600, y: 580, owner: 'neutral', units: 40, level: 2, type: 'bastion' },

      // Red Super Vanguard
      { id: 'e_throne', x: 880, y: 220, owner: 'ai1', units: 80, level: 3, type: 'core' },
      { id: 'e_forge', x: 780, y: 160, owner: 'ai1', units: 45, level: 2, type: 'forge' },

      // Yellow Hive Imperium
      { id: 'y_throne', x: 880, y: 620, owner: 'ai2', units: 80, level: 3, type: 'core' },
      { id: 'y_relay', x: 780, y: 680, owner: 'ai2', units: 45, level: 2, type: 'relay' },
    ],
  },
];

// Procedural Grand Galaxy Skirmish Map Generator (Infinite Expanse)
export function generateSkirmishMap(seed: number = Date.now()): MissionDef {
  const rng = (function (s) {
    return function () {
      s = Math.sin(s) * 10000;
      return s - Math.floor(s);
    };
  })(seed);

  const nodes: MissionDef['nodes'] = [];
  const minDistance = 160;

  // Tri-Faction or Dual-Faction Grand Expanse
  const isTriFaction = rng() > 0.35;

  const playerBase = { id: 'p_base', x: 260, y: 520, owner: 'player' as const, units: 65, level: 2, type: 'core' as NodeType };
  const ai1Base = { id: 'ai1_base', x: 1740, y: 320, owner: 'ai1' as const, units: 65, level: 2, type: 'core' as NodeType };
  nodes.push(playerBase, ai1Base);

  if (isTriFaction) {
    const ai2Base = { id: 'ai2_base', x: 1740, y: 920, owner: 'ai2' as const, units: 65, level: 2, type: 'core' as NodeType };
    nodes.push(ai2Base);
  }

  const nodeTypes: NodeType[] = ['core', 'core', 'bastion', 'relay', 'forge', 'anomaly', 'dyson'];

  // Generate 18 procedural deep space celestial nodes across wide cosmos
  for (let i = 0; i < 18; i++) {
    for (let attempts = 0; attempts < 45; attempts++) {
      const cx = 320 + rng() * 1380;
      const cy = 180 + rng() * 920;

      const isTooClose = nodes.some((n) => {
        const dx = n.x - cx;
        const dy = n.y - cy;
        return Math.sqrt(dx * dx + dy * dy) < minDistance;
      });

      if (!isTooClose) {
        const type = nodeTypes[Math.floor(rng() * nodeTypes.length)];
        const level = rng() > 0.6 ? 2 : (rng() > 0.9 ? 3 : 1);
        const units = 15 + Math.floor(rng() * 25);
        nodes.push({
          id: `celestial_${i + 1}`,
          x: Math.round(cx),
          y: Math.round(cy),
          owner: 'neutral',
          units,
          level,
          type,
        });
        break;
      }
    }
  }

  return {
    id: `skirmish_${seed}`,
    name: '宏观无界遭遇战 (Grand Galaxy Skirmish)',
    subtitle: '浩瀚星海：程序化超大星图对决',
    description: '辽阔深空多维星系！支持滚轮自由缩放镜头，可在任意空旷深空按下【B】建造球体建立太空堡垒！',
    factions: isTriFaction ? ['player', 'ai1', 'ai2', 'neutral'] : ['player', 'ai1', 'neutral'],
    aiPersonalities: {
      ai1: rng() > 0.5 ? 'aggressive' : 'balanced',
      ...(isTriFaction ? { ai2: rng() > 0.5 ? 'economic' : 'aggressive' } : {}),
    },
    nodes,
  };
}
