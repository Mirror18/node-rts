import { COMMANDER_SKILLS_CONFIG, DOCTRINES_CONFIG, FACTION_COLORS, FLEET_CONFIG, NODE_CONFIG, SPHERE_CONSTRUCTION_CONFIG } from '../constants.ts';
import { sound } from '../audio.ts';
import type {
  ActionForecast,
  BuildSphereType,
  CombatEffect,
  CommanderSkill,
  CommanderSkillId,
  DoctrineId,
  Faction,
  Fleet,
  FloaterText,
  GameNode,
  GameStats,
  MissionDef,
  ShipParticle,
} from '../types.ts';

export class GameEngine {
  public nodes: Map<string, GameNode> = new Map();
  public fleets: Fleet[] = [];
  public effects: CombatEffect[] = [];
  public floaters: FloaterText[] = [];

  public selectedNodeIds: Set<string> = new Set();
  public dispatchRatio: number = 0.5; // 0.25, 0.5, 1.0
  public activeDoctrine: DoctrineId = 'blitz';
  public doctrineLocked: boolean = false;

  // Sphere Construction Mode
  public buildMode: boolean = false;
  public selectedBuildType: BuildSphereType = 'core';
  private nextConstructedId: number = 1;

  public skills: Record<CommanderSkillId, CommanderSkill> = {
    overdrive: {
      id: 'overdrive',
      name: '量子超频',
      hotkey: 'Q',
      icon: '⚡',
      description: '单星生产暴增 3.5x 并获护盾 (8秒)',
      cooldown: COMMANDER_SKILLS_CONFIG.overdrive.cooldown,
      currentCooldown: 0,
      ready: true,
      targetMode: 'friendly_node',
    },
    ion_strike: {
      id: 'ion_strike',
      name: '轨道离子炮',
      hotkey: 'W',
      icon: '☄️',
      description: '全图定点轰炸，轰杀范围内大批敌军',
      cooldown: COMMANDER_SKILLS_CONFIG.ion_strike.cooldown,
      currentCooldown: 0,
      ready: true,
      targetMode: 'ground_target',
    },
    emp_blast: {
      id: 'emp_blast',
      name: '全域电磁脉冲',
      hotkey: 'E',
      icon: '🌐',
      description: '瞬发全图冲击波，冻结所有敌方舰队 (5秒)',
      cooldown: COMMANDER_SKILLS_CONFIG.emp_blast.cooldown,
      currentCooldown: 0,
      ready: true,
      targetMode: 'instant',
    },
  };

  public status: 'briefing' | 'running' | 'victory' | 'defeat' | 'paused' = 'briefing';
  public currentMission!: MissionDef;
  public stats: GameStats = {
    elapsedTime: 0,
    shipsDispatched: 0,
    nodesCaptured: 0,
    enemyFleetsIntercepted: 0,
    nodesLost: 0,
    spheresConstructed: 0,
  };

  private aiCooldowns: Record<string, number> = {};
  private aiSkillCooldowns: Record<string, { strike: number; overdrive: number; emp: number }> = {
    ai1: { strike: 16, overdrive: 10, emp: 26 },
    ai2: { strike: 22, overdrive: 14, emp: 20 },
  };
  private nextFleetId: number = 1;
  private nextEffectId: number = 1;
  private nextFloaterId: number = 1;

  constructor(mission: MissionDef) {
    this.loadMission(mission);
  }

  public loadMission(mission: MissionDef) {
    this.currentMission = mission;
    this.nodes.clear();
    this.fleets = [];
    this.effects = [];
    this.floaters = [];
    this.selectedNodeIds.clear();
    this.status = 'briefing';
    this.doctrineLocked = false;
    sound.restoreBgm();

    // Reset skill cooldowns
    for (const s of Object.values(this.skills)) {
      s.currentCooldown = 0;
      s.ready = true;
    }
    this.stats = {
      elapsedTime: 0,
      shipsDispatched: 0,
      nodesCaptured: 0,
      enemyFleetsIntercepted: 0,
      nodesLost: 0,
      spheresConstructed: 0,
    };
    this.buildMode = false;
    this.selectedBuildType = 'core';
    this.nextConstructedId = 1;
    this.aiCooldowns = { ai1: 1.5, ai2: 2.0 };
    this.aiSkillCooldowns = {
      ai1: { strike: 16, overdrive: 10, emp: 26 },
      ai2: { strike: 22, overdrive: 14, emp: 20 },
    };

    for (const n of mission.nodes) {
      const radius = NODE_CONFIG.baseRadius[n.level] || 32;
      const maxUnits = NODE_CONFIG.capacity[n.level] || 65;
      const productionRate = NODE_CONFIG.baseProductionRate[n.type][n.level] || 1.5;

      this.nodes.set(n.id, {
        id: n.id,
        x: n.x,
        y: n.y,
        radius,
        owner: n.owner,
        units: n.units,
        maxUnits,
        level: n.level,
        type: n.type,
        productionRate,
        pulsePhase: Math.random(),
        turretAngle: 0,
        lastTurretFireTime: 0,
        underAttackTimer: 0,
      });
    }

    // Auto select first player node
    const firstPlayerNode = Array.from(this.nodes.values()).find((n) => n.owner === 'player');
    if (firstPlayerNode) {
      this.selectedNodeIds.add(firstPlayerNode.id);
    }
  }

  public startBattle(doctrineId: DoctrineId) {
    this.activeDoctrine = doctrineId;
    this.doctrineLocked = true;
    this.status = 'running';
    const doc = DOCTRINES_CONFIG[this.activeDoctrine];
    this.addFloater(520, 360, `🚀 跃迁完毕！全域进入交战状态！[${doc.icon} ${doc.name}]`, '#00e5ff');
    sound.playLaunch(true);
  }

  public setDoctrine(doctrineId: DoctrineId): boolean {
    if (this.doctrineLocked) {
      const current = DOCTRINES_CONFIG[this.activeDoctrine];
      this.addFloater(520, 360, `🔒 本局已锁定【${current.name}】，若需重选请重新开局！`, '#ff5252');
      sound.playError();
      return false;
    }
    this.activeDoctrine = doctrineId;
    this.doctrineLocked = true;
    const doc = DOCTRINES_CONFIG[this.activeDoctrine];
    this.addFloater(520, 360, `🔒 已确立核心学说: ${doc.icon} ${doc.name} (单局已锁定)!`, '#00e5ff');
    sound.playUpgrade();
    return true;
  }

  public togglePause(): boolean {
    if (this.status === 'briefing' || this.status === 'victory' || this.status === 'defeat') return false;
    if (this.status === 'paused') {
      this.status = 'running';
      sound.playResume();
      return false;
    } else {
      this.status = 'paused';
      sound.playPause();
      return true;
    }
  }

  public setPaused(paused: boolean): boolean {
    if (this.status === 'victory' || this.status === 'defeat') return false;
    if (paused && this.status === 'running') {
      this.status = 'paused';
      sound.playPause();
      return true;
    } else if (!paused && this.status === 'paused') {
      this.status = 'running';
      sound.playResume();
      return false;
    }
    return this.status === 'paused';
  }

  public update(dt: number) {
    if (this.status !== 'running') return;

    this.stats.elapsedTime += dt;

    // 0. Commander Skills Cooldowns
    const ownsAnomaly = Array.from(this.nodes.values()).some((n) => n.owner === 'player' && n.type === 'anomaly');
    const rechargeMultiplier = ownsAnomaly ? NODE_CONFIG.anomaly.cooldownRechargeBoost : 1.0;

    for (const skill of Object.values(this.skills)) {
      if (skill.currentCooldown > 0) {
        skill.currentCooldown = Math.max(0, skill.currentCooldown - dt * rechargeMultiplier);
        skill.ready = skill.currentCooldown <= 0;
      }
    }

    // 1. Node Production & Timers
    for (const node of this.nodes.values()) {
      node.pulsePhase = (node.pulsePhase + dt * 0.8) % 1;

      if (node.underAttackTimer > 0) {
        node.underAttackTimer = Math.max(0, node.underAttackTimer - dt);
      }
      if (node.overdriveTimer && node.overdriveTimer > 0) {
        node.overdriveTimer = Math.max(0, node.overdriveTimer - dt);
      }
      if (node.empStunTimer && node.empStunTimer > 0) {
        node.empStunTimer = Math.max(0, node.empStunTimer - dt);
      }

      // Neutral or EMP stunned nodes do not passively produce
      if (node.owner !== 'neutral' && (!node.empStunTimer || node.empStunTimer <= 0)) {
        if (node.units < node.maxUnits) {
          const mult = (node.overdriveTimer && node.overdriveTimer > 0) ? COMMANDER_SKILLS_CONFIG.overdrive.multiplier : 1.0;
          node.units = Math.min(node.maxUnits, node.units + node.productionRate * mult * dt);
        }
      }

      // Bastion Turret Defense (disabled if EMP stunned)
      if (node.type === 'bastion' && node.owner !== 'neutral' && (!node.empStunTimer || node.empStunTimer <= 0)) {
        this.updateBastionTurret(node, dt);
      }

      // Dyson Megastructure Periodic Radiation Wave
      if (node.type === 'dyson' && node.owner !== 'neutral' && (!node.empStunTimer || node.empStunTimer <= 0)) {
        node.dysonPulseTimer = (node.dysonPulseTimer || 0) + dt;
        if (node.dysonPulseTimer >= NODE_CONFIG.dyson.pulseInterval) {
          node.dysonPulseTimer = 0;
          this.triggerDysonPulse(node);
        }
      }
    }

    // 2. Fleet Movement & Mid-flight Dogfights
    this.updateFleets(dt);

    // 3. Update Visual Effects & Floaters
    this.updateEffects(dt);

    // 4. AI Decision Ticks
    this.updateAI(dt);

    // 5. Check Victory / Defeat
    this.checkGameEnd();
  }

  private updateBastionTurret(node: GameNode, dt: number) {
    node.lastTurretFireTime += dt;
    const isPlayer = node.owner === 'player';
    const isBastionDoctrine = isPlayer && this.activeDoctrine === 'bastion';
    const range = isBastionDoctrine ? NODE_CONFIG.bastion.turretRange * 1.35 : NODE_CONFIG.bastion.turretRange;
    const cooldown = NODE_CONFIG.bastion.turretCooldown;
    const damagePerShot = isBastionDoctrine ? NODE_CONFIG.bastion.turretDamage + 1 : NODE_CONFIG.bastion.turretDamage;

    // Find nearest hostile fleet within range
    let nearestFleet: Fleet | null = null;
    let nearestDist = Infinity;

    for (const fleet of this.fleets) {
      if (fleet.owner === node.owner) continue;

      // Current fleet world position
      const fx = fleet.startX + (fleet.targetX - fleet.startX) * fleet.progress;
      const fy = fleet.startY + (fleet.targetY - fleet.startY) * fleet.progress;

      const dist = Math.hypot(fx - node.x, fy - node.y);
      if (dist < range && dist < nearestDist) {
        nearestDist = dist;
        nearestFleet = fleet;
      }
    }

    if (nearestFleet) {
      const fx = nearestFleet.startX + (nearestFleet.targetX - nearestFleet.startX) * nearestFleet.progress;
      const fy = nearestFleet.startY + (nearestFleet.targetY - nearestFleet.startY) * nearestFleet.progress;
      node.turretAngle = Math.atan2(fy - node.y, fx - node.x);

      if (node.lastTurretFireTime >= cooldown) {
        node.lastTurretFireTime = 0;
        nearestFleet.currentShips = Math.max(0, nearestFleet.currentShips - damagePerShot);

        this.addLaserEffect(node.x, node.y, fx, fy, '#00e5ff');
        sound.playTurretShot();

        if (nearestFleet.currentShips <= 0) {
          this.addExplosionEffect(fx, fy, '#ff1744', 18);
        }
      }
    }
  }

  private updateFleets(dt: number) {
    // 1. Mid-flight Dogfight Interception
    for (let i = 0; i < this.fleets.length; i++) {
      const f1 = this.fleets[i];
      if (f1.currentShips <= 0) continue;

      const f1x = f1.startX + (f1.targetX - f1.startX) * f1.progress;
      const f1y = f1.startY + (f1.targetY - f1.startY) * f1.progress;

      for (let j = i + 1; j < this.fleets.length; j++) {
        const f2 = this.fleets[j];
        if (f2.currentShips <= 0 || f1.owner === f2.owner) continue;

        const f2x = f2.startX + (f2.targetX - f2.startX) * f2.progress;
        const f2y = f2.startY + (f2.targetY - f2.startY) * f2.progress;

        const dist = Math.hypot(f1x - f2x, f1y - f2y);
        if (dist < FLEET_CONFIG.dogfightRange) {
          // Mutual dogfight attrition
          const damage = FLEET_CONFIG.dogfightRate * dt;
          f1.currentShips = Math.max(0, f1.currentShips - damage);
          f2.currentShips = Math.max(0, f2.currentShips - damage);

          if (Math.random() < 0.25) {
            this.addDogfightEffect((f1x + f2x) / 2, (f1y + f2y) / 2);
            sound.playDogfight();
          }

          if (f1.owner === 'player' || f2.owner === 'player') {
            this.stats.enemyFleetsIntercepted++;
          }
        }
      }
    }

    // 2. Move fleets & handle arrivals
    const arrivedFleets: Fleet[] = [];

    for (const fleet of this.fleets) {
      if (fleet.currentShips <= 0) continue;

      // EMP freeze check
      if (fleet.stunTimer && fleet.stunTimer > 0) {
        fleet.stunTimer = Math.max(0, fleet.stunTimer - dt);
        continue; // Frozen in space
      }

      // Gravitational Slingshot near Anomaly Singularity
      for (const node of this.nodes.values()) {
        if (node.type === 'anomaly') {
          const fx = fleet.startX + (fleet.targetX - fleet.startX) * fleet.progress;
          const fy = fleet.startY + (fleet.targetY - fleet.startY) * fleet.progress;
          const dist = Math.hypot(fx - node.x, fy - node.y);
          if (dist < NODE_CONFIG.anomaly.gravitySlingshotRange && fleet.speed < FLEET_CONFIG.warpSpeed + 70) {
            fleet.speed += 90 * dt;
          }
        }
      }

      const distTotal = Math.hypot(fleet.targetX - fleet.startX, fleet.targetY - fleet.startY);
      if (distTotal <= 0) {
        fleet.progress = 1;
      } else {
        const stepProgress = (fleet.speed * dt) / distTotal;
        fleet.progress = Math.min(1, fleet.progress + stepProgress);
      }

      if (fleet.progress >= 1) {
        arrivedFleets.push(fleet);
      }
    }

    // Resolve arrivals
    for (const fleet of arrivedFleets) {
      this.resolveFleetArrival(fleet);
    }

    // Remove dead and arrived fleets
    this.fleets = this.fleets.filter((f) => f.progress < 1 && f.currentShips > 0);
  }

  private resolveFleetArrival(fleet: Fleet) {
    // Constructor Fleet deployment check
    if (fleet.isConstructor && fleet.constructTargetPos) {
      this.resolveConstructorArrival(fleet);
      return;
    }

    const target = this.nodes.get(fleet.targetId);
    if (!target) return;

    const ships = Math.round(fleet.currentShips);
    if (ships <= 0) return;

    if (target.owner === fleet.owner) {
      // Reinforce
      target.units = Math.min(target.maxUnits, target.units + ships);
      this.addFloater(target.x, target.y - target.radius, `+${ships}`, '#00e5ff');
      sound.playHit();
    } else {
      // Assault
      target.underAttackTimer = 0.25;
      if (target.owner === 'player') {
        sound.playAlert();
      }

      // Defense bonus if target is a Bastion or if player has Bastion Doctrine
      let incomingDamage = target.type === 'bastion' ? ships * NODE_CONFIG.bastion.defenseMultiplier : ships;
      if (target.owner === 'player' && this.activeDoctrine === 'bastion') {
        incomingDamage *= 0.85; // 15% extra damage reduction
      }

      if (target.units >= incomingDamage) {
        // Defender holds
        target.units -= incomingDamage;
        this.addFloater(target.x, target.y - target.radius, `-${Math.round(incomingDamage)}`, '#ff5252');
        this.addExplosionEffect(target.x, target.y, '#ff1744', target.radius * 0.8);
        sound.playHit();
      } else {
        // Defender crushed & node captured!
        const surplus = (incomingDamage - target.units) / (target.type === 'bastion' ? NODE_CONFIG.bastion.defenseMultiplier : 1);
        const previousOwner = target.owner;
        target.owner = fleet.owner;
        target.units = Math.max(1, Math.round(surplus));

        this.addShockwaveEffect(target.x, target.y, fleet.owner === 'player' ? '#00e5ff' : '#ff1744', target.radius * 2.2);
        this.addFloater(target.x, target.y - target.radius - 12, 'CAPTURED!', fleet.owner === 'player' ? '#00e5ff' : '#ff1744');
        sound.playCapture(fleet.owner === 'player');

        if (fleet.owner === 'player') {
          this.stats.nodesCaptured++;
        } else if (previousOwner === 'player') {
          this.stats.nodesLost++;
        }
      }
    }
  }

  private triggerDysonPulse(node: GameNode) {
    const cfg = NODE_CONFIG.dyson;
    this.effects.push({
      id: `eff_dyson_${this.nextEffectId++}`,
      x: node.x,
      y: node.y,
      type: 'dyson_pulse',
      color: '#ffd600',
      radius: 12,
      maxRadius: cfg.pulseRadius,
      life: 1.0,
      duration: 1.2,
    });

    if (node.owner === 'player') {
      sound.playDysonPulse();
    }

    // Radiate friendly nodes
    for (const other of this.nodes.values()) {
      if (other.id === node.id || other.owner !== node.owner) continue;
      const dist = Math.hypot(other.x - node.x, other.y - node.y);
      if (dist <= cfg.pulseRadius) {
        other.units = Math.min(other.maxUnits, other.units + cfg.reinforceAmount);
        this.addFloater(other.x, other.y - other.radius, `+${cfg.reinforceAmount} ⚡ 戴森充能`, '#ffd600');
      }
    }

    // Recharge friendly fleets in range
    for (const f of this.fleets) {
      if (f.owner !== node.owner) continue;
      const fx = f.startX + (f.targetX - f.startX) * f.progress;
      const fy = f.startY + (f.targetY - f.startY) * f.progress;
      if (Math.hypot(fx - node.x, fy - node.y) <= cfg.pulseRadius) {
        f.currentShips = Math.min(f.totalShips * 1.5, f.currentShips + 3);
      }
    }
  }

  private resolveConstructorArrival(fleet: Fleet) {
    if (!fleet.constructTargetPos) return;
    const { x, y } = fleet.constructTargetPos;
    const buildType = fleet.constructType || 'core';
    const cfg = SPHERE_CONSTRUCTION_CONFIG.types[buildType];
    const newNodeId = `constructed_${this.nextConstructedId++}`;

    const radius = NODE_CONFIG.baseRadius[1] || 30;
    const maxUnits = NODE_CONFIG.capacity[1] || 65;
    const productionRate = NODE_CONFIG.baseProductionRate[buildType]?.[1] || 1.8;

    const newNode: GameNode = {
      id: newNodeId,
      x,
      y,
      radius,
      owner: fleet.owner,
      units: Math.max(8, Math.floor(fleet.currentShips * 0.45)),
      maxUnits,
      level: 1,
      type: buildType,
      productionRate,
      pulsePhase: Math.random(),
      turretAngle: 0,
      lastTurretFireTime: 0,
      underAttackTimer: 0,
      isConstructed: true,
      dysonPulseTimer: 0,
    };

    this.nodes.set(newNodeId, newNode);

    const col = FACTION_COLORS[fleet.owner].main;
    this.effects.push({
      id: `eff_spawn_${this.nextEffectId++}`,
      x,
      y,
      type: 'sphere_spawn',
      color: col,
      radius: 6,
      maxRadius: radius * 3.5,
      life: 1.0,
      duration: 0.9,
    });

    this.addFloater(x, y - radius - 14, `✨ 球体创生完成: ${cfg.name}!`, col);
    sound.playConstructComplete();

    if (fleet.owner === 'player') {
      this.stats.spheresConstructed++;
    }
  }

  public toggleBuildMode(type?: BuildSphereType) {
    if (type) {
      if (this.buildMode && this.selectedBuildType === type) {
        this.buildMode = false;
      } else {
        this.buildMode = true;
        this.selectedBuildType = type;
      }
    } else {
      this.buildMode = !this.buildMode;
    }
    sound.playSelect();
  }

  public setBuildType(type: BuildSphereType) {
    this.selectedBuildType = type;
    this.buildMode = true;
    sound.playSelect();
  }

  public cycleBuildType() {
    const types: BuildSphereType[] = ['core', 'bastion', 'relay', 'dyson'];
    const idx = types.indexOf(this.selectedBuildType);
    this.selectedBuildType = types[(idx + 1) % types.length];
    this.buildMode = true;
    sound.playSelect();
  }

  public canBuildAt(worldX: number, worldY: number): { ok: boolean; reason?: string } {
    for (const node of this.nodes.values()) {
      const dist = Math.hypot(worldX - node.x, worldY - node.y);
      if (dist < SPHERE_CONSTRUCTION_CONFIG.minDistance) {
        return { ok: false, reason: `距离现有天体过近 (<${SPHERE_CONSTRUCTION_CONFIG.minDistance}px)` };
      }
    }
    // Infinite Galaxy: No artificial boundary limitations
    return { ok: true };
  }

  public requestBuildSphere(sourceNodeId: string, targetX: number, targetY: number, buildType: BuildSphereType): boolean {
    const source = this.nodes.get(sourceNodeId);
    if (!source || source.owner === 'neutral') return false;

    const cfg = SPHERE_CONSTRUCTION_CONFIG.types[buildType];
    const cost = cfg.cost;

    if (source.units < cost + 4) {
      this.addFloater(source.x, source.y - source.radius, `⚠️ 兵力不足! 建造需 ${cost} 战机`, '#ff5252');
      sound.playError();
      return false;
    }

    const check = this.canBuildAt(targetX, targetY);
    if (!check.ok) {
      this.addFloater(targetX, targetY, `⚠️ ${check.reason}`, '#ff5252');
      sound.playError();
      return false;
    }

    source.units -= cost;

    const particles: ShipParticle[] = [];
    const count = Math.min(22, Math.max(8, Math.floor(cost * 0.5)));
    for (let i = 0; i < count; i++) {
      particles.push({
        offsetX: (Math.random() - 0.5) * 22,
        offsetY: (Math.random() - 0.5) * 22,
        wobbleSpeed: 2 + Math.random() * 3,
        wobblePhase: Math.random() * Math.PI * 2,
      });
    }

    this.fleets.push({
      id: `fleet_const_${this.nextFleetId++}`,
      owner: source.owner,
      sourceId: source.id,
      targetId: '__construct__',
      startX: source.x,
      startY: source.y,
      targetX,
      targetY,
      totalShips: cost,
      currentShips: cost,
      progress: 0,
      speed: FLEET_CONFIG.baseSpeed * 1.15,
      isWarp: source.type === 'relay',
      particles,
      isConstructor: true,
      constructType: buildType,
      constructTargetPos: { x: targetX, y: targetY },
    });

    const col = FACTION_COLORS[source.owner].main;
    this.addFloater(source.x, source.y - source.radius, `🛠️ 创世工程队起航 [${cfg.name}]`, col);
    sound.playConstructStart();
    return true;
  }

  private updateEffects(dt: number) {
    for (const eff of this.effects) {
      eff.life -= dt / eff.duration;
      eff.radius = eff.maxRadius * (1 - eff.life);
    }
    this.effects = this.effects.filter((e) => e.life > 0);

    for (const flt of this.floaters) {
      flt.life -= dt / flt.duration;
      flt.y -= dt * 26; // float upward
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }

  // --- Actions ---

  public selectNode(id: string, multiSelect: boolean = false) {
    const node = this.nodes.get(id);
    if (!node) return;

    sound.playSelect();

    if (multiSelect) {
      if (this.selectedNodeIds.has(id)) {
        this.selectedNodeIds.delete(id);
      } else {
        this.selectedNodeIds.add(id);
      }
    } else {
      this.selectedNodeIds.clear();
      this.selectedNodeIds.add(id);
    }
  }

  public selectAllOwned() {
    this.selectedNodeIds.clear();
    for (const node of this.nodes.values()) {
      if (node.owner === 'player') {
        this.selectedNodeIds.add(node.id);
      }
    }
    sound.playSelect();
  }

  public boxSelect(minX: number, minY: number, maxX: number, maxY: number) {
    this.selectedNodeIds.clear();
    for (const node of this.nodes.values()) {
      if (node.owner === 'player') {
        if (node.x >= minX && node.x <= maxX && node.y >= minY && node.y <= maxY) {
          this.selectedNodeIds.add(node.id);
        }
      }
    }
    if (this.selectedNodeIds.size > 0) {
      sound.playSelect();
    }
  }

  public clearSelection() {
    this.selectedNodeIds.clear();
  }

  public dispatchFleet(sourceIds: string[], targetId: string, customRatio?: number): boolean {
    const target = this.nodes.get(targetId);
    if (!target) return false;

    const ratio = customRatio ?? this.dispatchRatio;
    let anyDispatched = false;
    let hasWarp = false;

    for (const srcId of sourceIds) {
      if (srcId === targetId) continue;
      const source = this.nodes.get(srcId);
      if (!source || source.owner !== 'player') continue;

      const available = Math.floor(source.units);
      const sendCount = Math.floor(available * ratio);
      if (sendCount < 1) continue;

      source.units -= sendCount;
      const isWarp = source.type === 'relay';
      if (isWarp) hasWarp = true;

      this.spawnFleet(source, target, sendCount, isWarp);
      this.stats.shipsDispatched += sendCount;
      anyDispatched = true;
    }

    if (anyDispatched) {
      sound.playLaunch(hasWarp);
    }

    return anyDispatched;
  }

  private spawnFleet(source: GameNode, target: GameNode, count: number, isWarp: boolean) {
    const particles: ShipParticle[] = [];
    const particleCount = Math.min(24, Math.max(4, Math.floor(Math.sqrt(count) * 2.5)));

    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = (Math.random() * Math.sqrt(count) * 2.2);
      particles.push({
        offsetX: Math.cos(angle) * dist,
        offsetY: Math.sin(angle) * dist,
        wobbleSpeed: 2 + Math.random() * 4,
        wobblePhase: Math.random() * Math.PI * 2,
      });
    }

    let speed = isWarp ? FLEET_CONFIG.warpSpeed : FLEET_CONFIG.baseSpeed;
    if (source.owner === 'player' && this.activeDoctrine === 'blitz') {
      speed *= 1.35; // Blitzkrieg speed bonus
    }
    const hasFlagship = source.type === 'forge' || source.level >= 3;

    this.fleets.push({
      id: `fleet_${this.nextFleetId++}`,
      owner: source.owner,
      sourceId: source.id,
      targetId: target.id,
      startX: source.x,
      startY: source.y,
      targetX: target.x,
      targetY: target.y,
      totalShips: count,
      currentShips: count,
      progress: 0,
      speed,
      isWarp,
      particles,
      hasFlagship,
      flagshipHp: hasFlagship ? NODE_CONFIG.forge.flagshipBonusHp : undefined,
    });
  }

  public upgradeNode(nodeId: string): boolean {
    const node = this.nodes.get(nodeId);
    if (!node || node.owner !== 'player' || node.level >= 3) return false;

    const cost = NODE_CONFIG.upgradeCost[node.level];
    if (node.units < cost) {
      this.addFloater(node.x, node.y - node.radius, `需要 ${cost} 战机!`, '#ff5252');
      sound.playError();
      return false;
    }

    node.units -= cost;
    node.level += 1;
    node.radius = NODE_CONFIG.baseRadius[node.level] || 40;
    node.maxUnits = NODE_CONFIG.capacity[node.level] || 120;
    node.productionRate = NODE_CONFIG.baseProductionRate[node.type][node.level] || 2.5;

    this.addShockwaveEffect(node.x, node.y, '#00e5ff', node.radius * 2.4);
    this.addFloater(node.x, node.y - node.radius - 12, `LEVEL ${node.level} UPGRADED!`, '#ffd600');
    sound.playUpgrade();
    return true;
  }

  // --- Commander Tactical Skills ---

  public activateSkill(
    skillId: CommanderSkillId,
    targetX?: number,
    targetY?: number,
    targetNodeId?: string
  ): boolean {
    const skill = this.skills[skillId];
    if (!skill || !skill.ready) {
      sound.playError();
      return false;
    }

    if (skillId === 'overdrive') {
      let targetNode = targetNodeId ? this.nodes.get(targetNodeId) : null;
      if (!targetNode && this.selectedNodeIds.size > 0) {
        const firstId = Array.from(this.selectedNodeIds)[0];
        const candidate = this.nodes.get(firstId);
        if (candidate && candidate.owner === 'player') {
          targetNode = candidate;
        }
      }

      if (!targetNode || targetNode.owner !== 'player') {
        this.addFloater(520, 360, '请选择己方星球超频!', '#ff5252');
        sound.playError();
        return false;
      }

      targetNode.overdriveTimer = COMMANDER_SKILLS_CONFIG.overdrive.duration;
      this.addShockwaveEffect(targetNode.x, targetNode.y, '#00e5ff', targetNode.radius * 2.8);
      this.addFloater(targetNode.x, targetNode.y - targetNode.radius - 16, '⚡ QUANTUM OVERDRIVE (3.5x)!', '#00e5ff');
      sound.playOverdrive();

      skill.currentCooldown = this.activeDoctrine === 'blitz' ? skill.cooldown * 0.75 : skill.cooldown;
      skill.ready = false;
      return true;
    }

    if (skillId === 'ion_strike') {
      if (targetX === undefined || targetY === undefined) {
        sound.playError();
        return false;
      }

      const radius = this.activeDoctrine === 'orbital'
        ? Math.round(COMMANDER_SKILLS_CONFIG.ion_strike.damageRadius * 1.4)
        : COMMANDER_SKILLS_CONFIG.ion_strike.damageRadius;

      // Ion beam effect descending from deep orbit
      this.effects.push({
        id: `eff_${this.nextEffectId++}`,
        x: targetX,
        y: targetY - 600,
        targetX,
        targetY,
        type: 'ion_beam',
        color: '#00e5ff',
        radius: 16,
        maxRadius: radius,
        life: 1.0,
        duration: 0.65,
      });

      this.addShockwaveEffect(targetX, targetY, '#00e5ff', radius * 1.8);
      this.addExplosionEffect(targetX, targetY, '#ffffff', radius * 0.85);
      this.addFloater(targetX, targetY - 24, '☄️ ORBITAL ION IMPACT!', '#00e5ff');
      sound.playIonStrike();

      // Damage hostile / neutral nodes in blast radius
      for (const node of this.nodes.values()) {
        const dist = Math.hypot(node.x - targetX, node.y - targetY);
        if (dist <= radius + node.radius) {
          if (node.owner !== 'player') {
            const damage = Math.round(node.units * COMMANDER_SKILLS_CONFIG.ion_strike.nodeDamagePercent);
            node.units = Math.max(1, node.units - damage);
            node.underAttackTimer = 0.45;
            this.addFloater(node.x, node.y - node.radius, `-${damage} 离子重创`, '#ff5252');
          }
        }
      }

      // Obliterate in-flight enemy fleets in blast radius
      for (const fleet of this.fleets) {
        if (fleet.owner === 'player') continue;
        const fx = fleet.startX + (fleet.targetX - fleet.startX) * fleet.progress;
        const fy = fleet.startY + (fleet.targetY - fleet.startY) * fleet.progress;
        const dist = Math.hypot(fx - targetX, fy - targetY);
        if (dist <= radius) {
          const killCount = Math.min(fleet.currentShips, COMMANDER_SKILLS_CONFIG.ion_strike.maxFleetDamage);
          fleet.currentShips = Math.max(0, fleet.currentShips - killCount);
          this.addExplosionEffect(fx, fy, '#ff1744', 36);
        }
      }

      skill.currentCooldown = skill.cooldown;
      skill.ready = false;
      return true;
    }

    if (skillId === 'emp_blast') {
      const duration = this.activeDoctrine === 'orbital' ? 7.0 : COMMANDER_SKILLS_CONFIG.emp_blast.duration;

      this.effects.push({
        id: `eff_${this.nextEffectId++}`,
        x: 520,
        y: 420,
        type: 'emp_wave',
        color: '#00e5ff',
        radius: 10,
        maxRadius: 1800,
        life: 1.0,
        duration: 1.1,
      });

      // Freeze all enemy fleets in deep space
      for (const fleet of this.fleets) {
        if (fleet.owner !== 'player') {
          fleet.stunTimer = duration;
        }
      }

      // Disable enemy defensive turrets
      for (const node of this.nodes.values()) {
        if (node.owner !== 'player') {
          node.empStunTimer = duration;
          this.addFloater(node.x, node.y - node.radius, '⚡ EMP 瘫痪', '#00e5ff');
        }
      }

      sound.playEmpBlast();
      skill.currentCooldown = skill.cooldown;
      skill.ready = false;
      return true;
    }

    return false;
  }

  // Action Forecast calculation for intuitive preview on drag/hover
  public calculateForecast(sourceIds: string[], targetId: string): ActionForecast | null {
    const target = this.nodes.get(targetId);
    if (!target) return null;

    let totalSent = 0;
    let maxDist = 0;

    for (const id of sourceIds) {
      if (id === targetId) continue;
      const src = this.nodes.get(id);
      if (!src) continue;

      const sent = Math.floor(src.units * this.dispatchRatio);
      totalSent += sent;

      const d = Math.hypot(target.x - src.x, target.y - src.y);
      if (d > maxDist) maxDist = d;
    }

    if (totalSent === 0) return null;

    const isReinforce = target.owner === 'player';
    const travelTime = maxDist / FLEET_CONFIG.baseSpeed;

    if (isReinforce) {
      const remaining = Math.min(target.maxUnits, Math.round(target.units + totalSent));
      return {
        sourceNodeIds: sourceIds,
        targetNodeId: targetId,
        totalSent,
        targetCurrentUnits: Math.round(target.units),
        targetOwner: target.owner,
        isReinforce: true,
        predictedOutcome: 'reinforce',
        remainingUnits: remaining,
        description: `增援友方节点：注入 ${totalSent} 战机 (驻军增至 ${remaining})`,
        estimatedTravelTime: travelTime,
      };
    } else {
      const effectiveDamage = target.type === 'bastion' ? totalSent * NODE_CONFIG.bastion.defenseMultiplier : totalSent;
      const current = Math.round(target.units);

      if (effectiveDamage > current) {
        const surplus = Math.round((effectiveDamage - current) / (target.type === 'bastion' ? NODE_CONFIG.bastion.defenseMultiplier : 1));
        return {
          sourceNodeIds: sourceIds,
          targetNodeId: targetId,
          totalSent,
          targetCurrentUnits: current,
          targetOwner: target.owner,
          isReinforce: false,
          predictedOutcome: 'win',
          remainingUnits: surplus,
          description: `【必胜夺取】出击 ${totalSent} 架 -> 破防后占领并留守约 ${surplus} 架`,
          estimatedTravelTime: travelTime,
        };
      } else {
        const remainingDefenders = Math.round(current - effectiveDamage);
        return {
          sourceNodeIds: sourceIds,
          targetNodeId: targetId,
          totalSent,
          targetCurrentUnits: current,
          targetOwner: target.owner,
          isReinforce: false,
          predictedOutcome: 'lose',
          remainingUnits: remainingDefenders,
          description: `【兵力不足】削弱防守至 ${remainingDefenders} 架 (建议增派更多节点集结)`,
          estimatedTravelTime: travelTime,
        };
      }
    }
  }

  // --- AI Behavior Logic ---

  // --- AI Behavior Logic (Enhanced Strategic AI with Skills & Coordinated Tactics) ---

  private updateAI(dt: number) {
    const aiFactions: Faction[] = ['ai1', 'ai2'];

    for (const faction of aiFactions) {
      const myNodes = Array.from(this.nodes.values()).filter((n) => n.owner === faction);
      if (myNodes.length === 0) continue;

      // Anomaly Singularity Cooldown Boost
      const ownsAnomaly = myNodes.some((n) => n.type === 'anomaly');
      const rechargeMult = ownsAnomaly ? NODE_CONFIG.anomaly.cooldownRechargeBoost : 1.0;

      // 1. Tick AI Commander Skill Cooldowns
      if (!this.aiSkillCooldowns[faction]) {
        this.aiSkillCooldowns[faction] = { strike: 18, overdrive: 12, emp: 25 };
      }
      const cd = this.aiSkillCooldowns[faction];
      cd.strike = Math.max(0, cd.strike - dt * rechargeMult);
      cd.overdrive = Math.max(0, cd.overdrive - dt * rechargeMult);
      cd.emp = Math.max(0, cd.emp - dt * rechargeMult);

      // 2. Evaluate AI Commander Tactical Skills
      this.evaluateAISkills(faction, myNodes, cd);

      // 3. Regular AI Decision Turn
      if (!this.aiCooldowns[faction]) {
        this.aiCooldowns[faction] = 1.2 + Math.random() * 0.8;
      }
      this.aiCooldowns[faction] -= dt;

      if (this.aiCooldowns[faction] <= 0) {
        this.aiCooldowns[faction] = 1.5 + Math.random() * 0.8;
        this.performAITurn(faction);
      }
    }
  }

  private evaluateAISkills(
    faction: Faction,
    myNodes: GameNode[],
    cd: { strike: number; overdrive: number; emp: number }
  ) {
    const factionColor = faction === 'ai1' ? '#ff1744' : '#ffd600';

    // A. AI Emergency Overdrive
    if (cd.overdrive <= 0) {
      for (const node of myNodes) {
        if (node.overdriveTimer && node.overdriveTimer > 0) continue;

        let incomingHostiles = 0;
        for (const fleet of this.fleets) {
          if (fleet.targetId === node.id && fleet.owner !== faction) {
            incomingHostiles += fleet.currentShips;
          }
        }

        if (incomingHostiles >= node.units * 0.65 || node.underAttackTimer > 0) {
          node.overdriveTimer = COMMANDER_SKILLS_CONFIG.overdrive.duration;
          this.addShockwaveEffect(node.x, node.y, factionColor, node.radius * 2.8);
          this.addFloater(node.x, node.y - node.radius - 18, `⚠️ 敌军启动应急超频 (3.5x)!`, factionColor);
          sound.playOverdrive();
          cd.overdrive = 22 + Math.random() * 8;
          break;
        }
      }
    }

    // B. AI Orbital Strike against player strongholds
    if (cd.strike <= 0) {
      const playerNodes = Array.from(this.nodes.values()).filter((n) => n.owner === 'player');
      if (playerNodes.length > 0) {
        playerNodes.sort((a, b) => b.units - a.units);
        const targetNode = playerNodes[0];

        if (targetNode && targetNode.units >= 22 && Math.random() < 0.75) {
          const radius = COMMANDER_SKILLS_CONFIG.ion_strike.damageRadius;

          this.effects.push({
            id: `eff_${this.nextEffectId++}`,
            x: targetNode.x,
            y: targetNode.y - 600,
            targetX: targetNode.x,
            targetY: targetNode.y,
            type: 'ion_beam',
            color: factionColor,
            radius: 16,
            maxRadius: radius,
            life: 1.0,
            duration: 0.65,
          });

          this.addShockwaveEffect(targetNode.x, targetNode.y, factionColor, radius * 1.8);
          this.addExplosionEffect(targetNode.x, targetNode.y, '#ffffff', radius * 0.85);
          this.addFloater(targetNode.x, targetNode.y - 25, `⚠️ 警告：侦测到敌方轨道打击!`, factionColor);
          sound.playIonStrike();

          const damage = Math.round(targetNode.units * COMMANDER_SKILLS_CONFIG.ion_strike.nodeDamagePercent);
          targetNode.units = Math.max(1, targetNode.units - damage);
          targetNode.underAttackTimer = 0.45;
          this.addFloater(targetNode.x, targetNode.y - targetNode.radius, `-${damage} 轨道轰炸`, '#ff5252');

          cd.strike = 26 + Math.random() * 10;
        }
      }
    }

    // C. AI EMP Pulse against player assault waves
    if (cd.emp <= 0) {
      const attackingPlayerFleets = this.fleets.filter(
        (f) => f.owner === 'player' && myNodes.some((n) => n.id === f.targetId)
      );

      let totalThreatShips = 0;
      for (const f of attackingPlayerFleets) totalThreatShips += f.currentShips;

      if (attackingPlayerFleets.length >= 2 || totalThreatShips >= 35) {
        const duration = COMMANDER_SKILLS_CONFIG.emp_blast.duration;

        this.effects.push({
          id: `eff_${this.nextEffectId++}`,
          x: 520,
          y: 420,
          type: 'emp_wave',
          color: factionColor,
          radius: 10,
          maxRadius: 1800,
          life: 1.0,
          duration: 1.1,
        });

        // Freeze player fleets
        for (const fleet of this.fleets) {
          if (fleet.owner === 'player') {
            fleet.stunTimer = duration;
          }
        }

        // Stun player bastions
        for (const node of this.nodes.values()) {
          if (node.owner === 'player') {
            node.empStunTimer = duration;
            this.addFloater(node.x, node.y - node.radius, '⚡ EMP 停滞', '#ff1744');
          }
        }

        this.addFloater(520, 380, '⚠️ 警告：敌方电磁脉冲压制，全军停滞!', '#38bdf8');
        sound.playEmpBlast();
        cd.emp = 30 + Math.random() * 10;
      }
    }
  }

  private performAITurn(faction: Faction) {
    const myNodes = Array.from(this.nodes.values()).filter((n) => n.owner === faction);
    if (myNodes.length === 0) return;

    const personality = this.currentMission.aiPersonalities[faction] || 'balanced';

    // 1. Tactical Defense & Emergency Reinforcements
    for (const node of myNodes) {
      let incomingHostiles = 0;
      for (const fleet of this.fleets) {
        if (fleet.targetId === node.id && fleet.owner !== faction) {
          incomingHostiles += fleet.currentShips;
        }
      }

      if (incomingHostiles > node.units * 0.6) {
        const helpers = myNodes.filter((n) => n.id !== node.id && n.units >= 18);
        if (helpers.length > 0) {
          helpers.sort((a, b) => b.units - a.units);
          const helper = helpers[0];
          const sendCount = Math.floor(helper.units * 0.5);
          if (sendCount >= 8) {
            helper.units -= sendCount;
            this.spawnFleet(helper, node, sendCount, helper.type === 'relay');
            this.addFloater(node.x, node.y - node.radius - 12, '紧急增援!', '#80d8ff');
            return;
          }
        }
      }
    }

    // 2. Intelligent Node Upgrades (all personalities upgrade when garrison is solid)
    const upgradable = myNodes.find((n) => n.level < 3 && n.units >= NODE_CONFIG.upgradeCost[n.level] + 12);
    if (upgradable && (personality === 'economic' || Math.random() < 0.45)) {
      const cost = NODE_CONFIG.upgradeCost[upgradable.level];
      upgradable.units -= cost;
      upgradable.level += 1;
      upgradable.radius = NODE_CONFIG.baseRadius[upgradable.level];
      upgradable.maxUnits = NODE_CONFIG.capacity[upgradable.level];
      upgradable.productionRate = NODE_CONFIG.baseProductionRate[upgradable.type][upgradable.level];
      this.addShockwaveEffect(upgradable.x, upgradable.y, faction === 'ai1' ? '#ff1744' : '#ffd600', upgradable.radius * 2);
      return;
    }

    // 2.5 AI Deep Space Sphere Construction
    if (Math.random() < 0.22 && myNodes.length <= 7) {
      const strongBase = myNodes.find((n) => n.units >= 48);
      const activeConstructors = this.fleets.filter((f) => f.owner === faction && f.isConstructor);
      if (strongBase && activeConstructors.length === 0) {
        const testAngles = [0, Math.PI / 3, (2 * Math.PI) / 3, Math.PI, -(Math.PI / 3), -(2 * Math.PI) / 3];
        for (const ang of testAngles) {
          const dist = 140 + Math.random() * 50;
          const tx = Math.round(strongBase.x + Math.cos(ang) * dist);
          const ty = Math.round(strongBase.y + Math.sin(ang) * dist);
          if (this.canBuildAt(tx, ty).ok) {
            const buildType: BuildSphereType = Math.random() < 0.35 ? 'bastion' : (Math.random() < 0.7 ? 'relay' : 'core');
            if (this.requestBuildSphere(strongBase.id, tx, ty, buildType)) {
              return;
            }
          }
        }
      }
    }

    // 3. Strategic Expansion & Aggressive Assault
    const otherNodes = Array.from(this.nodes.values()).filter((n) => n.owner !== faction);
    if (otherNodes.length === 0) return;

    const readySources = myNodes.filter((n) => n.units >= 14);
    if (readySources.length === 0) return;

    let bestTarget: GameNode | null = null;
    let bestScore = -Infinity;

    for (const target of otherNodes) {
      let minDist = Infinity;
      for (const src of readySources) {
        const d = Math.hypot(target.x - src.x, target.y - src.y);
        if (d < minDist) minDist = d;
      }

      let score = 0;

      // Strategic node values
      if (target.type === 'forge') score += 75; // AI prioritizes Dreadnought Shipyards
      if (target.type === 'anomaly') score += 65; // AI prioritizes Singularity Cooldowns
      if (target.type === 'bastion') score += 40;

      // Target Faction scoring
      if (target.owner === 'neutral') {
        score += 85 - target.units * 1.1;
      } else if (target.owner === 'player') {
        score += personality === 'aggressive' ? 105 : 75;
        // Backstab player vulnerability
        if (target.units <= 8) {
          score += 120;
        }
      } else {
        score += 45;
      }

      score -= minDist * 0.12;
      score -= target.units * 0.75;

      if (score > bestScore) {
        bestScore = score;
        bestTarget = target;
      }
    }

    if (!bestTarget) return;

    // 4. Coordinated Multi-Planet Wave Assault (up to 3 sources)
    const attackingSources = readySources
      .filter((n) => Math.hypot(n.x - bestTarget!.x, n.y - bestTarget!.y) < 520)
      .sort((a, b) => b.units - a.units)
      .slice(0, 3);

    const ratio = bestTarget.units > 35 ? 0.65 : 0.52;
    for (const src of attackingSources) {
      const sendCount = Math.floor(src.units * ratio);
      if (sendCount >= 6) {
        src.units -= sendCount;
        this.spawnFleet(src, bestTarget, sendCount, src.type === 'relay');
      }
    }
  }

  // --- Victory / Defeat Check ---

  private checkGameEnd() {
    const allNodes = Array.from(this.nodes.values());
    const playerNodes = allNodes.filter((n) => n.owner === 'player');
    const playerFleets = this.fleets.filter((f) => f.owner === 'player');

    // Defeat: Player has lost all nodes and has no remaining fleets
    if (playerNodes.length === 0 && playerFleets.length === 0) {
      this.status = 'defeat';
      sound.playDefeat();
      return;
    }

    // Victory: All hostile (AI) nodes and fleets are eliminated
    const hostileNodes = allNodes.filter((n) => n.owner === 'ai1' || n.owner === 'ai2');
    const hostileFleets = this.fleets.filter((f) => f.owner === 'ai1' || f.owner === 'ai2');

    if (hostileNodes.length === 0 && hostileFleets.length === 0) {
      this.status = 'victory';
      sound.playVictory();
    }
  }

  // --- Effects Helpers ---

  private addExplosionEffect(x: number, y: number, color: string, maxRadius: number) {
    this.effects.push({
      id: `eff_${this.nextEffectId++}`,
      x,
      y,
      type: 'explosion',
      color,
      radius: 4,
      maxRadius,
      life: 1,
      duration: 0.35,
    });
  }

  private addShockwaveEffect(x: number, y: number, color: string, maxRadius: number) {
    this.effects.push({
      id: `eff_${this.nextEffectId++}`,
      x,
      y,
      type: 'shockwave',
      color,
      radius: 6,
      maxRadius,
      life: 1,
      duration: 0.5,
    });
  }

  private addLaserEffect(x: number, y: number, targetX: number, targetY: number, color: string) {
    this.effects.push({
      id: `eff_${this.nextEffectId++}`,
      x,
      y,
      targetX,
      targetY,
      type: 'laser',
      color,
      radius: 2,
      maxRadius: 4,
      life: 1,
      duration: 0.12,
    });
  }

  private addDogfightEffect(x: number, y: number) {
    this.effects.push({
      id: `eff_${this.nextEffectId++}`,
      x,
      y,
      type: 'dogfight',
      color: '#ffd600',
      radius: 2,
      maxRadius: 12,
      life: 1,
      duration: 0.2,
    });
  }

  public addFloater(x: number, y: number, text: string, color: string) {
    this.floaters.push({
      id: `flt_${this.nextFloaterId++}`,
      x,
      y,
      text,
      color,
      life: 1,
      duration: 0.85,
    });
  }
}
