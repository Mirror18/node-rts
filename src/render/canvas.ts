import { FACTION_COLORS, NODE_CONFIG, SPHERE_CONSTRUCTION_CONFIG } from '../constants.ts';
import type { GameEngine } from '../game/engine.ts';
import type { Camera } from './camera.ts';
import type { GameNode, Fleet, CommanderSkillId } from '../types.ts';

interface Star {
  x: number;
  y: number;
  size: number;
  alpha: number;
  twinkleSpeed: number;
  twinklePhase: number;
  color: string;
  hasSpike?: boolean;
}

interface NebulaCloud {
  x: number;
  y: number;
  radius: number;
  colorInner: string;
  colorOuter: string;
}

export class GameRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private stars: Star[] = [];
  private nebulae: NebulaCloud[] = [];
  private time: number = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.initNebulae();
    this.initStars();
  }

  private initNebulae() {
    this.nebulae = [
      { x: -380, y: -240, radius: 820, colorInner: 'rgba(6, 78, 120, 0.20)', colorOuter: 'rgba(2, 16, 32, 0)' },
      { x: 440, y: 200, radius: 900, colorInner: 'rgba(76, 29, 149, 0.17)', colorOuter: 'rgba(12, 5, 28, 0)' },
      { x: -460, y: 380, radius: 740, colorInner: 'rgba(131, 24, 67, 0.14)', colorOuter: 'rgba(20, 4, 15, 0)' },
      { x: 320, y: -420, radius: 780, colorInner: 'rgba(30, 58, 138, 0.16)', colorOuter: 'rgba(4, 10, 26, 0)' },
      { x: 60, y: 60, radius: 600, colorInner: 'rgba(14, 116, 144, 0.12)', colorOuter: 'rgba(2, 22, 34, 0)' },
      { x: -120, y: 160, radius: 500, colorInner: 'rgba(180, 83, 9, 0.09)', colorOuter: 'rgba(20, 10, 2, 0)' },
    ];
  }

  private initStars() {
    this.stars = [];
    const starColors = [
      'rgba(240, 249, 255, ',
      'rgba(219, 234, 254, ',
      'rgba(254, 240, 138, ',
      'rgba(233, 213, 255, ',
      'rgba(186, 230, 253, ',
    ];

    for (let i = 0; i < 380; i++) {
      const isBright = i < 20;
      const baseColor = starColors[Math.floor(Math.random() * starColors.length)];
      this.stars.push({
        x: (Math.random() - 0.5) * 3200,
        y: (Math.random() - 0.5) * 2400,
        size: isBright ? Math.random() * 1.5 + 1.8 : Math.random() * 1.4 + 0.4,
        alpha: isBright ? Math.random() * 0.4 + 0.6 : Math.random() * 0.6 + 0.25,
        twinkleSpeed: Math.random() * 1.8 + 0.8,
        twinklePhase: Math.random() * Math.PI * 2,
        color: baseColor,
        hasSpike: isBright,
      });
    }
  }

  public render(
    engine: GameEngine,
    camera: Camera,
    dragStartNodeId: string | null,
    dragWorldPos: { x: number; y: number } | null,
    boxSelectStart: { x: number; y: number } | null,
    boxSelectCurrent: { x: number; y: number } | null,
    hoveredNodeId: string | null,
    dt: number,
    targetingSkill?: CommanderSkillId | null,
    targetingWorldPos?: { x: number; y: number } | null
  ) {
    this.time += dt;
    const { width, height } = this.canvas;
    const ctx = this.ctx;

    // 1. Clear background
    ctx.save();
    ctx.fillStyle = '#03060c';
    ctx.fillRect(0, 0, width, height);

    // Deep cosmic radial vignette
    const bgGrad = ctx.createRadialGradient(width / 2, height / 2, 60, width / 2, height / 2, Math.max(width, height) * 0.75);
    bgGrad.addColorStop(0, '#0a1122');
    bgGrad.addColorStop(0.65, '#040710');
    bgGrad.addColorStop(1, '#020306');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Camera Transform
    ctx.translate(width / 2, height / 2);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    // 3. Render Interstellar Nebulae, Stars & Tactical Grid
    this.renderNebulae(ctx, camera);
    this.renderStarfield(ctx, camera, width, height);
    this.renderTacticalGrid(ctx, camera, width, height);

    // 4. Render Drag Vector / Targeting Lines
    if (dragStartNodeId && dragWorldPos) {
      this.renderDragVector(ctx, engine, dragStartNodeId, dragWorldPos, hoveredNodeId);
    }

    // 5. Render Node Connections / Orbits
    this.renderNodeLinks(ctx, engine);

    // 6. Render Nodes
    for (const node of engine.nodes.values()) {
      const isSelected = engine.selectedNodeIds.has(node.id);
      const isHovered = hoveredNodeId === node.id;
      this.renderNode(ctx, node, isSelected, isHovered);
    }

    // 7. Render Fleets (Swarm)
    for (const fleet of engine.fleets) {
      this.renderFleet(ctx, fleet);
    }

    // 8. Render Combat Effects & Lasers
    this.renderEffects(ctx, engine);

    // 9. Render Floating Texts
    this.renderFloaters(ctx, engine);

    // 9.5 Render Targeting Reticle if Commander Skill active
    if (targetingSkill && targetingWorldPos) {
      this.renderSkillTargetingReticle(ctx, targetingSkill, targetingWorldPos);
    }

    // 9.6 Render Sphere Construction Ghost
    if (engine.buildMode && targetingWorldPos) {
      this.renderBuildGhost(ctx, engine, targetingWorldPos);
    }

    ctx.restore();

    // 10. Screen space overlays: Box Selection
    if (boxSelectStart && boxSelectCurrent) {
      this.renderSelectionBox(ctx, boxSelectStart, boxSelectCurrent);
    }

    // 11. Screen space overlay: Holographic Tactical Radar (Mini-Map)
    this.renderMiniMapRadar(ctx, engine, camera, width, height);

    // 12. Screen space overlay: Tactical Pause
    if (engine.status === 'paused') {
      this.renderPauseOverlay(ctx, width, height);
    }
  }

  private renderNebulae(ctx: CanvasRenderingContext2D, camera: Camera) {
    ctx.save();
    const rangeX = 5200;
    const rangeY = 4000;

    for (const neb of this.nebulae) {
      const nx = ((neb.x - camera.x * 0.1) % rangeX + rangeX) % rangeX + (camera.x - rangeX / 2);
      const ny = ((neb.y - camera.y * 0.1) % rangeY + rangeY) % rangeY + (camera.y - rangeY / 2);

      const grad = ctx.createRadialGradient(nx, ny, neb.radius * 0.08, nx, ny, neb.radius);
      grad.addColorStop(0, neb.colorInner);
      grad.addColorStop(0.55, neb.colorInner.replace(/[\d.]+\)$/, '0.06)'));
      grad.addColorStop(1, neb.colorOuter);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(nx, ny, neb.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderStarfield(ctx: CanvasRenderingContext2D, camera: Camera, _width: number, _height: number) {
    ctx.save();
    const rangeX = 3600;
    const rangeY = 2800;

    for (const star of this.stars) {
      const sx = ((star.x - camera.x * 0.25) % rangeX + rangeX) % rangeX + (camera.x - rangeX / 2);
      const sy = ((star.y - camera.y * 0.25) % rangeY + rangeY) % rangeY + (camera.y - rangeY / 2);

      const alpha = star.alpha * (0.65 + 0.35 * Math.sin(this.time * star.twinkleSpeed + star.twinklePhase));
      ctx.fillStyle = `${star.color}${alpha.toFixed(2)})`;

      ctx.beginPath();
      ctx.arc(sx, sy, star.size, 0, Math.PI * 2);
      ctx.fill();

      // Bright navigational star cross diffraction spikes
      if (star.hasSpike && alpha > 0.6) {
        ctx.strokeStyle = `${star.color}${(alpha * 0.45).toFixed(2)})`;
        ctx.lineWidth = 0.8;
        const arm = star.size * 3.5;
        ctx.beginPath();
        ctx.moveTo(sx - arm, sy);
        ctx.lineTo(sx + arm, sy);
        ctx.moveTo(sx, sy - arm);
        ctx.lineTo(sx, sy + arm);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private renderTacticalGrid(ctx: CanvasRenderingContext2D, camera: Camera, width: number, height: number) {
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.035)';
    ctx.lineWidth = 1;
    const gridSize = 140;

    const viewW = width / camera.zoom;
    const viewH = height / camera.zoom;
    const startX = Math.floor((camera.x - viewW / 2) / gridSize) * gridSize - gridSize;
    const endX = Math.ceil((camera.x + viewW / 2) / gridSize) * gridSize + gridSize;
    const startY = Math.floor((camera.y - viewH / 2) / gridSize) * gridSize - gridSize;
    const endY = Math.ceil((camera.y + viewH / 2) / gridSize) * gridSize + gridSize;

    ctx.beginPath();
    for (let x = startX; x <= endX; x += gridSize) {
      ctx.moveTo(x, startY);
      ctx.lineTo(x, endY);
    }
    for (let y = startY; y <= endY; y += gridSize) {
      ctx.moveTo(startX, y);
      ctx.lineTo(endX, y);
    }
    ctx.stroke();

    // Major tactical intersection crosshairs
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const majorStep = gridSize * 2;
    const mStartX = Math.floor(startX / majorStep) * majorStep;
    const mStartY = Math.floor(startY / majorStep) * majorStep;
    for (let x = mStartX; x <= endX; x += majorStep) {
      for (let y = mStartY; y <= endY; y += majorStep) {
        ctx.moveTo(x - 5, y);
        ctx.lineTo(x + 5, y);
        ctx.moveTo(x, y - 5);
        ctx.lineTo(x, y + 5);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  private renderNodeLinks(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 10]);

    const nodes = Array.from(engine.nodes.values());
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const n1 = nodes[i];
        const n2 = nodes[j];
        const dist = Math.hypot(n1.x - n2.x, n1.y - n2.y);
        if (dist < 260) {
          ctx.beginPath();
          ctx.moveTo(n1.x, n1.y);
          ctx.lineTo(n2.x, n2.y);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  private renderNode(ctx: CanvasRenderingContext2D, node: GameNode, isSelected: boolean, isHovered: boolean) {
    const colors = FACTION_COLORS[node.owner];
    ctx.save();
    ctx.translate(node.x, node.y);

    // 1. Under attack red flash or selected cyan glow
    if (node.underAttackTimer > 0) {
      ctx.fillStyle = 'rgba(255, 23, 68, 0.25)';
      ctx.beginPath();
      ctx.arc(0, 0, node.radius * 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (isSelected) {
      ctx.fillStyle = 'rgba(0, 229, 255, 0.15)';
      ctx.beginPath();
      ctx.arc(0, 0, node.radius * 1.45, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Production pulse ripple ring
    if (node.owner !== 'neutral') {
      const pulseR = node.radius + (node.pulsePhase * node.radius * 0.45);
      const pulseAlpha = Math.max(0, 1 - node.pulsePhase) * 0.4;
      ctx.strokeStyle = colors.main;
      ctx.globalAlpha = pulseAlpha;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1.0;
    }

    // 3. Outer orbiting segmented ring
    const rotSpeed = node.type === 'relay' ? 1.2 : 0.4;
    const ringAngle = this.time * rotSpeed;
    ctx.save();
    ctx.rotate(ringAngle);
    ctx.strokeStyle = colors.main;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, node.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 4. Level 2 & 3 extra fortification rings
    if (node.level >= 2) {
      ctx.save();
      ctx.rotate(-ringAngle * 0.7);
      ctx.strokeStyle = colors.main;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([16, 20]);
      ctx.beginPath();
      ctx.arc(0, 0, node.radius + 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (node.level >= 3) {
      ctx.save();
      ctx.rotate(ringAngle * 0.5);
      ctx.strokeStyle = '#ffd600';
      ctx.lineWidth = 2;
      ctx.setLineDash([24, 16]);
      ctx.beginPath();
      ctx.arc(0, 0, node.radius + 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4.5 Atmospheric Corona Rim Light
    const coronaGrad = ctx.createRadialGradient(0, 0, node.radius * 0.65, 0, 0, node.radius * 1.5);
    coronaGrad.addColorStop(0, colors.main + '26');
    coronaGrad.addColorStop(0.55, colors.main + '10');
    coronaGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = coronaGrad;
    ctx.beginPath();
    ctx.arc(0, 0, node.radius * 1.5, 0, Math.PI * 2);
    ctx.fill();

    // 5. Node Core Body (3D Spherical Light)
    const grad = ctx.createRadialGradient(-node.radius * 0.28, -node.radius * 0.28, 2, 0, 0, node.radius);
    grad.addColorStop(0, colors.main);
    grad.addColorStop(0.68, colors.dark);
    grad.addColorStop(1, '#02050b');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, node.radius, 0, Math.PI * 2);
    ctx.fill();

    // Crescent shadow for celestial depth
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, node.radius, 0, Math.PI * 2);
    ctx.clip();
    const shadowGrad = ctx.createRadialGradient(node.radius * 0.45, node.radius * 0.45, 2, node.radius * 0.2, node.radius * 0.2, node.radius * 1.15);
    shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
    shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.fillRect(-node.radius, -node.radius, node.radius * 2, node.radius * 2);
    ctx.restore();

    ctx.strokeStyle = colors.main;
    ctx.lineWidth = isHovered ? 3.5 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, node.radius, 0, Math.PI * 2);
    ctx.stroke();

    // 6. Node Type Icons / Turret
    if (node.type === 'bastion') {
      // Draw rotating defense turret barrel
      ctx.save();
      ctx.rotate(node.turretAngle);
      ctx.fillStyle = colors.main;
      ctx.fillRect(0, -3, node.radius + 14, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(node.radius + 8, -2, 4, 4);
      ctx.restore();
    } else if (node.type === 'relay') {
      // Draw warp chevron wings
      ctx.save();
      ctx.strokeStyle = colors.main;
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + this.time;
        const wx = Math.cos(a) * (node.radius + 4);
        const wy = Math.sin(a) * (node.radius + 4);
        ctx.beginPath();
        ctx.arc(wx, wy, 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (node.type === 'forge') {
      // Dreadnought Shipyard: Industrial orbital gantries
      ctx.save();
      ctx.strokeStyle = '#ffd600';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + this.time * 0.4;
        const gx = Math.cos(a) * (node.radius + 6);
        const gy = Math.sin(a) * (node.radius + 6);
        ctx.strokeRect(gx - 4, gy - 4, 8, 8);
      }
      ctx.restore();
    } else if (node.type === 'anomaly') {
      // Cosmic Singularity: Event horizon accretion disk
      ctx.save();
      ctx.rotate(-this.time * 0.9);
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, node.radius + 12, (node.radius + 12) * 0.38, Math.PI / 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (node.type === 'dyson') {
      // Dyson Megastructure: Golden solar collectors and spinning rings
      ctx.save();
      ctx.rotate(this.time * 0.6);
      ctx.strokeStyle = '#ffd600';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, node.radius + 16, (node.radius + 16) * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(Math.PI / 2 + this.time * 0.25);
      ctx.strokeStyle = '#ffab00';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, node.radius + 12, (node.radius + 12) * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + this.time * 1.2;
        const cx = Math.cos(a) * (node.radius + 14);
        const cy = Math.sin(a) * (node.radius + 14) * 0.42;
        ctx.fillStyle = '#ffea00';
        ctx.beginPath();
        ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Overdrive active energy barrier
    if (node.overdriveTimer && node.overdriveTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#00e5ff';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(0, 0, node.radius + 8 + Math.sin(this.time * 12) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // EMP Stun electric arcs
    if (node.empStunTimer && node.empStunTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + this.time * 8;
        const r1 = node.radius + 2;
        const r2 = node.radius + 14;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a + 0.3) * (r1 + r2) / 2, Math.sin(a + 0.3) * (r1 + r2) / 2);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 7. Center Garrison Number
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.round(node.radius * 0.58)}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 4;
    ctx.fillText(`${Math.round(node.units)}`, 0, 0);
    ctx.shadowBlur = 0;

    // 8. Node Type & Level Badge
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillStyle = node.owner === 'player' ? '#80deea' : '#b0bec5';
    let typeName = '核心';
    if (node.type === 'bastion') typeName = '堡垒';
    if (node.type === 'relay') typeName = '折跃';
    if (node.type === 'forge') typeName = '造船厂';
    if (node.type === 'anomaly') typeName = '奇点';
    if (node.type === 'dyson') typeName = '戴森球';
    if (node.isConstructed) typeName = '🛠️ ' + typeName;
    const stars = '★'.repeat(node.level);
    ctx.fillText(`${typeName} ${stars}`, 0, node.radius + 24);

    // 9. Selected Brackets
    if (isSelected) {
      this.renderSelectedBrackets(ctx, node.radius + 14);
    }

    ctx.restore();
  }

  private renderSelectedBrackets(ctx: CanvasRenderingContext2D, r: number) {
    ctx.save();
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 2.5;
    const len = 12;

    // Top-left
    ctx.beginPath();
    ctx.moveTo(-r, -r + len);
    ctx.lineTo(-r, -r);
    ctx.lineTo(-r + len, -r);
    ctx.stroke();

    // Top-right
    ctx.beginPath();
    ctx.moveTo(r - len, -r);
    ctx.lineTo(r, -r);
    ctx.lineTo(r, -r + len);
    ctx.stroke();

    // Bottom-left
    ctx.beginPath();
    ctx.moveTo(-r, r - len);
    ctx.lineTo(-r, r);
    ctx.lineTo(-r + len, r);
    ctx.stroke();

    // Bottom-right
    ctx.beginPath();
    ctx.moveTo(r - len, r);
    ctx.lineTo(r, r);
    ctx.lineTo(r, r - len);
    ctx.stroke();

    ctx.restore();
  }

  private renderFleet(ctx: CanvasRenderingContext2D, fleet: Fleet) {
    const colors = FACTION_COLORS[fleet.owner];
    const fx = fleet.startX + (fleet.targetX - fleet.startX) * fleet.progress;
    const fy = fleet.startY + (fleet.targetY - fleet.startY) * fleet.progress;
    const angle = Math.atan2(fleet.targetY - fleet.startY, fleet.targetX - fleet.startX);

    ctx.save();
    ctx.translate(fx, fy);

    // Warp trail effect
    if (fleet.isWarp) {
      ctx.save();
      ctx.rotate(angle);
      const trailGrad = ctx.createLinearGradient(-35, 0, 0, 0);
      trailGrad.addColorStop(0, 'rgba(0, 229, 255, 0)');
      trailGrad.addColorStop(1, 'rgba(0, 229, 255, 0.45)');
      ctx.fillStyle = trailGrad;
      ctx.fillRect(-35, -8, 35, 16);
      ctx.restore();
    }

    // Dreadnought Flagship escort
    if (fleet.hasFlagship) {
      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#ffd600';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-9, -8);
      ctx.lineTo(-5, 0);
      ctx.lineTo(-9, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Shield ring
      ctx.strokeStyle = 'rgba(255, 214, 0, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Genesis Constructor Platform
    if (fleet.isConstructor) {
      ctx.save();
      ctx.rotate(angle);
      // Hexagonal construction lattice projection
      ctx.strokeStyle = colors.main;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ha = (i * Math.PI) / 3;
        const hx = Math.cos(ha) * 18;
        const hy = Math.sin(ha) * 18;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);

      // Central Genesis core
      ctx.fillStyle = colors.main;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();

      // Forward construction laser emitter
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4, -1.5, 8, 3);
      ctx.restore();
    }

    // EMP Stunned electric crackles
    if (fleet.stunTimer && fleet.stunTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-10 + Math.random() * 20, -10 + Math.random() * 20);
        ctx.lineTo(-10 + Math.random() * 20, -10 + Math.random() * 20);
        ctx.stroke();
      }
      ctx.restore();
    }
    for (const p of fleet.particles) {
      const wobble = Math.sin(this.time * p.wobbleSpeed + p.wobblePhase) * 2.5;
      const px = p.offsetX + Math.cos(angle + Math.PI / 2) * wobble;
      const py = p.offsetY + Math.sin(angle + Math.PI / 2) * wobble;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angle);

      // Ship triangle
      ctx.fillStyle = colors.main;
      ctx.beginPath();
      ctx.moveTo(4, 0);
      ctx.lineTo(-3, -2.5);
      ctx.lineTo(-1.5, 0);
      ctx.lineTo(-3, 2.5);
      ctx.closePath();
      ctx.fill();

      // Engine glow dot
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -0.75, 1.5, 1.5);

      ctx.restore();
    }

    // Ship count badge
    ctx.fillStyle = 'rgba(6, 12, 22, 0.85)';
    ctx.strokeStyle = colors.main;
    ctx.lineWidth = 1;
    const shipText = `${Math.round(fleet.currentShips)}`;
    ctx.font = 'bold 11px system-ui, sans-serif';
    const textW = ctx.measureText(shipText).width;

    ctx.beginPath();
    ctx.roundRect(-textW / 2 - 5, -22, textW + 10, 15, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = colors.main;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(shipText, 0, -14);

    ctx.restore();
  }

  private renderDragVector(
    ctx: CanvasRenderingContext2D,
    engine: GameEngine,
    dragStartNodeId: string,
    dragWorldPos: { x: number; y: number },
    hoveredNodeId: string | null
  ) {
    const sourceNode = engine.nodes.get(dragStartNodeId);
    if (!sourceNode) return;

    // Draw dispatch line from all selected nodes to drag position
    const activeSources = engine.selectedNodeIds.has(dragStartNodeId)
      ? Array.from(engine.selectedNodeIds)
      : [dragStartNodeId];

    for (const srcId of activeSources) {
      const src = engine.nodes.get(srcId);
      if (!src) continue;

      ctx.save();
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -this.time * 24;

      ctx.beginPath();
      ctx.moveTo(src.x, src.y);
      ctx.lineTo(dragWorldPos.x, dragWorldPos.y);
      ctx.stroke();
      ctx.restore();
    }

    // Target crosshair at drag position
    ctx.save();
    ctx.translate(dragWorldPos.x, dragWorldPos.y);
    ctx.strokeStyle = hoveredNodeId ? '#00e5ff' : 'rgba(0, 229, 255, 0.6)';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.arc(0, 0, hoveredNodeId ? 28 : 16, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(-8, 0);
    ctx.moveTo(8, 0);
    ctx.lineTo(22, 0);
    ctx.moveTo(0, -22);
    ctx.lineTo(0, -8);
    ctx.moveTo(0, 8);
    ctx.lineTo(0, 22);
    ctx.stroke();

    ctx.restore();
  }

  private renderEffects(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    ctx.save();
    for (const eff of engine.effects) {
      ctx.globalAlpha = Math.max(0, eff.life);

      if (eff.type === 'shockwave') {
        ctx.strokeStyle = eff.color;
        ctx.lineWidth = 3 * eff.life;
        ctx.beginPath();
        ctx.arc(eff.x, eff.y, eff.radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (eff.type === 'explosion') {
        ctx.fillStyle = eff.color;
        ctx.beginPath();
        ctx.arc(eff.x, eff.y, eff.radius, 0, Math.PI * 2);
        ctx.fill();
      } else if (eff.type === 'laser' && eff.targetX !== undefined && eff.targetY !== undefined) {
        ctx.strokeStyle = eff.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(eff.x, eff.y);
        ctx.lineTo(eff.targetX, eff.targetY);
        ctx.stroke();
      } else if (eff.type === 'dogfight') {
        ctx.fillStyle = '#ffd600';
        ctx.fillRect(eff.x - 2, eff.y - 2, 4, 4);
      } else if (eff.type === 'ion_beam' && eff.targetX !== undefined && eff.targetY !== undefined) {
        // Colossal orbital particle beam
        const alpha = Math.max(0, eff.life);
        ctx.save();
        ctx.globalAlpha = alpha;
        const beamGrad = ctx.createLinearGradient(eff.x - 20, eff.y, eff.x + 20, eff.y);
        beamGrad.addColorStop(0, 'rgba(0, 229, 255, 0)');
        beamGrad.addColorStop(0.5, '#ffffff');
        beamGrad.addColorStop(1, 'rgba(0, 229, 255, 0)');

        ctx.fillStyle = beamGrad;
        ctx.fillRect(eff.targetX - 22, eff.y, 44, eff.targetY - eff.y);

        // Target blast ring
        ctx.strokeStyle = '#00e5ff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(eff.targetX, eff.targetY, eff.maxRadius * (1 - alpha * 0.4), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (eff.type === 'emp_wave') {
        const alpha = Math.max(0, eff.life);
        ctx.save();
        ctx.globalAlpha = alpha * 0.7;
        ctx.strokeStyle = '#00e5ff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(eff.x, eff.y, eff.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (eff.type === 'sphere_spawn') {
        const alpha = Math.max(0, eff.life);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = eff.color;
        ctx.lineWidth = 4 * alpha;
        ctx.beginPath();
        ctx.arc(eff.x, eff.y, eff.radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const ha = (i * Math.PI) / 3 + (1 - alpha) * 2;
          const hx = eff.x + Math.cos(ha) * eff.radius * 0.8;
          const hy = eff.y + Math.sin(ha) * eff.radius * 0.8;
          if (i === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      } else if (eff.type === 'dyson_pulse') {
        const alpha = Math.max(0, eff.life);
        ctx.save();
        ctx.globalAlpha = alpha * 0.75;
        ctx.strokeStyle = '#ffd600';
        ctx.lineWidth = 3.5 * alpha;
        ctx.beginPath();
        ctx.arc(eff.x, eff.y, eff.radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 171, 0, 0.4)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(eff.x, eff.y, eff.radius * 0.75, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private renderFloaters(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    ctx.save();
    ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const flt of engine.floaters) {
      ctx.globalAlpha = Math.max(0, flt.life);
      ctx.fillStyle = flt.color;
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 4;
      ctx.fillText(flt.text, flt.x, flt.y);
    }
    ctx.restore();
  }

  private renderSelectionBox(
    ctx: CanvasRenderingContext2D,
    start: { x: number; y: number },
    curr: { x: number; y: number }
  ) {
    const x = Math.min(start.x, curr.x);
    const y = Math.min(start.y, curr.y);
    const w = Math.abs(curr.x - start.x);
    const h = Math.abs(curr.y - start.y);

    ctx.save();
    ctx.fillStyle = 'rgba(0, 229, 255, 0.12)';
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);

    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }

  private renderSkillTargetingReticle(
    ctx: CanvasRenderingContext2D,
    skillId: CommanderSkillId,
    pos: { x: number; y: number }
  ) {
    ctx.save();
    ctx.translate(pos.x, pos.y);

    const isIon = skillId === 'ion_strike';
    const radius = isIon ? 120 : 45;
    const color = isIon ? '#ff1744' : '#00e5ff';

    // Target circle
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating crosshair
    ctx.setLineDash([]);
    ctx.save();
    ctx.rotate(this.time * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-radius - 8, 0);
    ctx.lineTo(-radius + 12, 0);
    ctx.moveTo(radius - 12, 0);
    ctx.lineTo(radius + 8, 0);
    ctx.moveTo(0, -radius - 8);
    ctx.lineTo(0, -radius + 12);
    ctx.moveTo(0, radius - 12);
    ctx.lineTo(0, radius + 8);
    ctx.stroke();
    ctx.restore();

    // Label
    ctx.fillStyle = color;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const label = isIon ? '☄️ 点击发动轨道离子打击 [W]' : '⚡ 点击己方星球注入量子超频 [Q]';
    ctx.fillText(label, 0, radius + 22);

    ctx.restore();
  }

  private renderPauseOverlay(ctx: CanvasRenderingContext2D, width: number, height: number) {
    ctx.save();

    // Semi-transparent tactical dark scrim
    ctx.fillStyle = 'rgba(4, 8, 16, 0.42)';
    ctx.fillRect(0, 0, width, height);

    // Center Tactical Glass Panel
    const panelW = Math.min(440, width - 40);
    const panelH = 104;
    const x = (width - panelW) / 2;
    const y = (height - panelH) / 2;

    // Glowing border and background
    ctx.shadowColor = 'rgba(255, 214, 0, 0.45)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = 'rgba(10, 18, 32, 0.94)';
    ctx.strokeStyle = '#ffd600';
    ctx.lineWidth = 1.8;

    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x, y, panelW, panelH, 10);
    } else {
      ctx.rect(x, y, panelW, panelH);
    }
    ctx.fill();
    ctx.stroke();

    // Corner bracket accents
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 2.5;
    const corner = 12;
    // Top-left
    ctx.beginPath();
    ctx.moveTo(x - 4, y + corner);
    ctx.lineTo(x - 4, y - 4);
    ctx.lineTo(x + corner, y - 4);
    ctx.stroke();
    // Top-right
    ctx.beginPath();
    ctx.moveTo(x + panelW + 4 - corner, y - 4);
    ctx.lineTo(x + panelW + 4, y - 4);
    ctx.lineTo(x + panelW + 4, y + corner);
    ctx.stroke();
    // Bottom-left
    ctx.beginPath();
    ctx.moveTo(x - 4, y + panelH - corner);
    ctx.lineTo(x - 4, y + panelH + 4);
    ctx.lineTo(x + corner, y + panelH + 4);
    ctx.stroke();
    // Bottom-right
    ctx.beginPath();
    ctx.moveTo(x + panelW + 4 - corner, y + panelH + 4);
    ctx.lineTo(x + panelW + 4, y + panelH + 4);
    ctx.lineTo(x + panelW + 4, y + panelH - corner);
    ctx.stroke();

    // Title
    ctx.fillStyle = '#ffd600';
    ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⏸  战术暂停中 (TACTICAL PAUSE)', width / 2, y + 38);

    // Subtitle instructions
    ctx.fillStyle = '#b0bec5';
    ctx.font = '13px system-ui, -apple-system, sans-serif';
    ctx.fillText('按 [ 空格键 Space ] 或点击顶部按钮继续作战', width / 2, y + 70);

    ctx.restore();
  }

  public static readonly RADAR_W = 150;
  public static readonly RADAR_H = 115;

  public radarVisible: boolean = typeof window !== 'undefined' ? window.innerWidth > 900 : true;

  public static getRadarBounds(canvasWidth: number) {
    const isMobile = canvasWidth < 900;
    const scale = isMobile ? 0.75 : 1.0;
    const rw = GameRenderer.RADAR_W * scale;
    const rh = GameRenderer.RADAR_H * scale;
    const rx = isMobile ? 10 : 18;
    const ry = isMobile ? 50 : 72;
    return { rx, ry, rw, rh };
  }

  private renderMiniMapRadar(
    ctx: CanvasRenderingContext2D,
    engine: GameEngine,
    camera: Camera,
    width: number,
    height: number
  ) {
    if (!this.radarVisible) return;

    const { rx, ry, rw, rh } = GameRenderer.getRadarBounds(width);

    ctx.save();
    // Glassmorphic radar panel
    ctx.fillStyle = 'rgba(4, 9, 20, 0.85)';
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.4)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(rx, ry, rw, rh, 8);
    } else {
      ctx.rect(rx, ry, rw, rh);
    }
    ctx.fill();
    ctx.stroke();

    // Radar Header
    ctx.fillStyle = '#00e5ff';
    ctx.font = 'bold 9px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText('◈ SECTOR RADAR', rx + 8, ry + 12);

    // Compute galaxy bounds
    const nodes = Array.from(engine.nodes.values());
    if (nodes.length === 0) {
      ctx.restore();
      return;
    }

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const n of nodes) {
      if (n.x < minX) minX = n.x;
      if (n.x > maxX) maxX = n.x;
      if (n.y < minY) minY = n.y;
      if (n.y > maxY) maxY = n.y;
    }

    // Include camera viewport bounds so the radar always frames the explorer
    const viewW = width / camera.zoom;
    const viewH = height / camera.zoom;
    minX = Math.min(minX, camera.x - viewW / 2);
    maxX = Math.max(maxX, camera.x + viewW / 2);
    minY = Math.min(minY, camera.y - viewH / 2);
    maxY = Math.max(maxY, camera.y + viewH / 2);

    const pad = 120;
    minX -= pad; maxX += pad;
    minY -= pad; maxY += pad;
    const worldW = Math.max(1, maxX - minX);
    const worldH = Math.max(1, maxY - minY);

    const mapX = (wx: number) => rx + 8 + ((wx - minX) / worldW) * (rw - 16);
    const mapY = (wy: number) => ry + 18 + ((wy - minY) / worldH) * (rh - 24);

    // Grid lines
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.08)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(rx + 8, ry + rh / 2);
    ctx.lineTo(rx + rw - 8, ry + rh / 2);
    ctx.moveTo(rx + rw / 2, ry + 16);
    ctx.lineTo(rx + rw / 2, ry + rh - 8);
    ctx.stroke();

    // Moving fleets on radar
    for (const fleet of engine.fleets) {
      const fx = fleet.startX + (fleet.targetX - fleet.startX) * fleet.progress;
      const fy = fleet.startY + (fleet.targetY - fleet.startY) * fleet.progress;
      ctx.fillStyle = FACTION_COLORS[fleet.owner].main;
      ctx.beginPath();
      ctx.arc(mapX(fx), mapY(fy), 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Nodes on radar
    for (const node of nodes) {
      ctx.fillStyle = FACTION_COLORS[node.owner].main;
      ctx.beginPath();
      ctx.arc(mapX(node.x), mapY(node.y), node.radius * 0.11 + 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Camera Viewport on radar
    const vMinX = camera.x - viewW / 2;
    const vMaxX = camera.x + viewW / 2;
    const vMinY = camera.y - viewH / 2;
    const vMaxY = camera.y + viewH / 2;

    const vx1 = Math.max(rx + 8, Math.min(rx + rw - 8, mapX(vMinX)));
    const vy1 = Math.max(ry + 18, Math.min(ry + rh - 8, mapY(vMinY)));
    const vx2 = Math.max(rx + 8, Math.min(rx + rw - 8, mapX(vMaxX)));
    const vy2 = Math.max(ry + 18, Math.min(ry + rh - 8, mapY(vMaxY)));

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(vx1, vy1, vx2 - vx1, vy2 - vy1);

    ctx.restore();
  }

  private renderBuildGhost(ctx: CanvasRenderingContext2D, engine: GameEngine, pos: { x: number; y: number }) {
    const buildType = engine.selectedBuildType;
    const cfg = SPHERE_CONSTRUCTION_CONFIG.types[buildType];
    const check = engine.canBuildAt(pos.x, pos.y);
    const isValid = check.ok;
    const col = isValid ? '#00e5ff' : '#ff1744';
    const radius = NODE_CONFIG.baseRadius[1] || 30;

    ctx.save();
    ctx.translate(pos.x, pos.y);

    // Minimum distance safety boundary preview
    ctx.strokeStyle = isValid ? 'rgba(0, 229, 255, 0.22)' : 'rgba(255, 23, 68, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, SPHERE_CONSTRUCTION_CONFIG.minDistance, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Ghost sphere core
    ctx.fillStyle = isValid ? 'rgba(0, 229, 255, 0.18)' : 'rgba(255, 23, 68, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    // Ghost rotating ring
    ctx.save();
    ctx.rotate(this.time * 1.5);
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Center icon
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(cfg.icon, 0, 0);

    // Placement status card
    ctx.font = 'bold 11px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = col;
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 4;
    ctx.fillText(`[${cfg.name}] 建造消耗: ${cfg.cost} 战机`, 0, radius + 20);

    if (!isValid && check.reason) {
      ctx.fillStyle = '#ff5252';
      ctx.fillText(`⚠️ ${check.reason}`, 0, radius + 34);
    } else {
      ctx.fillStyle = '#cfd8dc';
      ctx.fillText(`点击在空域启动建造 [Esc取消/B切换]`, 0, radius + 34);
    }
    ctx.shadowBlur = 0;

    ctx.restore();

    // Connect line to currently selected player node (if any)
    const firstSelectedId = Array.from(engine.selectedNodeIds)[0];
    const srcNode = firstSelectedId ? engine.nodes.get(firstSelectedId) : null;
    if (srcNode && srcNode.owner === 'player') {
      ctx.save();
      ctx.strokeStyle = isValid ? 'rgba(0, 229, 255, 0.45)' : 'rgba(255, 23, 68, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(srcNode.x, srcNode.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      ctx.restore();
    }
  }
}
