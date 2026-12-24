import { Camera } from './render/camera.ts';
import { GameEngine } from './game/engine.ts';
import { GameRenderer } from './render/canvas.ts';
import { HUD } from './ui/hud.ts';
import { MISSIONS, generateSkirmishMap } from './game/maps.ts';
import { sound } from './audio.ts';
import type { CommanderSkillId } from './types.ts';

class App {
  private canvas: HTMLCanvasElement;
  private camera: Camera;
  private engine: GameEngine;
  private renderer: GameRenderer;
  private hud: HUD;

  // Interaction state
  private dragStartNodeId: string | null = null;
  private dragWorldPos: { x: number; y: number } | null = null;
  private boxSelectStart: { x: number; y: number } | null = null;
  private boxSelectCurrent: { x: number; y: number } | null = null;
  private hoveredNodeId: string | null = null;
  private activeTargetingSkill: CommanderSkillId | null = null;
  private lastMouseWorldPos = { x: 0, y: 0 };

  private isPanning = false;
  private panStart = { x: 0, y: 0 };
  private touchPanStart: { x: number; y: number } | null = null;
  private initialPinchDist: number = 0;
  private initialPinchZoom: number = 1;
  private isPinching: boolean = false;
  private lastTime = performance.now();

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.camera = new Camera(520, 420, 1.0);
    this.engine = new GameEngine(MISSIONS[0]);
    this.renderer = new GameRenderer(this.canvas);
    this.hud = new HUD(this.engine);

    this.hud.setCallbacks(
      (missionIdx) => this.loadMissionByIndex(missionIdx),
      () => this.restartCurrentMission(),
      (skillId) => this.handleSkillTrigger(skillId),
      () => {
        this.renderer.radarVisible = !this.renderer.radarVisible;
        return this.renderer.radarVisible;
      }
    );

    this.setupResize();
    this.setupEvents();
    this.fitCameraToNodes();
    sound.resume();
    this.hud.showBriefingModal();
    this.startLoop();
  }

  private setupResize() {
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      this.canvas.width = window.innerWidth * dpr;
      this.canvas.height = window.innerHeight * dpr;
      this.fitCameraToNodes();
    };
    window.addEventListener('resize', resize);
    resize();
  }

  private fitCameraToNodes() {
    const nodes = Array.from(this.engine.nodes.values());
    if (nodes.length === 0) return;

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const n of nodes) {
      if (n.x < minX) minX = n.x;
      if (n.x > maxX) maxX = n.x;
      if (n.y < minY) minY = n.y;
      if (n.y > maxY) maxY = n.y;
    }

    this.camera.fitBounds(minX, minY, maxX, maxY, this.canvas.width, this.canvas.height, 160);
  }

  private loadMissionByIndex(idx: number) {
    if (idx < MISSIONS.length) {
      this.engine.loadMission(MISSIONS[idx]);
    } else {
      this.engine.loadMission(generateSkirmishMap());
    }
    this.fitCameraToNodes();
    this.hud.updateRatioButtons();
    this.hud.showBriefingModal();
  }

  private restartCurrentMission() {
    this.engine.loadMission(this.engine.currentMission);
    this.fitCameraToNodes();
    this.hud.showBriefingModal();
  }

  private findNodeAt(worldX: number, worldY: number) {
    for (const node of this.engine.nodes.values()) {
      const dist = Math.hypot(worldX - node.x, worldY - node.y);
      if (dist <= node.radius + 8) {
        return node;
      }
    }
    return null;
  }

  private setupEvents() {
    // Unlock AudioContext on first user gesture
    const unlockAudio = () => {
      sound.resume();
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('keydown', unlockAudio);

    // Prevent context menu
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // Mouse Down
    this.canvas.addEventListener('mousedown', (e) => {
      const dpr = window.devicePixelRatio || 1;
      const screenX = e.clientX * dpr;
      const screenY = e.clientY * dpr;
      const world = this.camera.screenToWorld(screenX, screenY, this.canvas.width, this.canvas.height);

      if (e.button === 2 || e.button === 1) {
        // Right or middle click pan
        this.isPanning = true;
        this.panStart = { x: e.clientX, y: e.clientY };
        return;
      }

      if (e.button === 0) {
        // Check if clicked Mini-Map Radar (Top-Left corner)
        const { rx, ry, rw, rh } = GameRenderer.getRadarBounds(this.canvas.width);

        if (this.renderer.radarVisible && screenX >= rx && screenX <= rx + rw && screenY >= ry && screenY <= ry + rh) {
          const nodes = Array.from(this.engine.nodes.values());
          if (nodes.length > 0) {
            let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
            for (const n of nodes) {
              if (n.x < minX) minX = n.x;
              if (n.x > maxX) maxX = n.x;
              if (n.y < minY) minY = n.y;
              if (n.y > maxY) maxY = n.y;
            }
            const viewW = this.canvas.width / this.camera.zoom;
            const viewH = this.canvas.height / this.camera.zoom;
            minX = Math.min(minX, this.camera.x - viewW / 2);
            maxX = Math.max(maxX, this.camera.x + viewW / 2);
            minY = Math.min(minY, this.camera.y - viewH / 2);
            maxY = Math.max(maxY, this.camera.y + viewH / 2);

            const pad = 120;
            minX -= pad; maxX += pad;
            minY -= pad; maxY += pad;
            const worldW = Math.max(1, maxX - minX);
            const worldH = Math.max(1, maxY - minY);

            const normX = Math.max(0, Math.min(1, (screenX - rx - 8) / (rw - 16)));
            const normY = Math.max(0, Math.min(1, (screenY - ry - 18) / (rh - 24)));

            this.camera.x = minX + normX * worldW;
            this.camera.y = minY + normY * worldH;
            sound.playSelect();
            return;
          }
        }

        // If skill targeting is active, execute skill on click
        if (this.activeTargetingSkill) {
          if (this.activeTargetingSkill === 'ion_strike') {
            this.engine.activateSkill('ion_strike', world.x, world.y);
            this.activeTargetingSkill = null;
            return;
          }
          if (this.activeTargetingSkill === 'overdrive') {
            const hitNode = this.findNodeAt(world.x, world.y);
            if (hitNode && hitNode.owner === 'player') {
              this.engine.activateSkill('overdrive', world.x, world.y, hitNode.id);
            } else {
              sound.playError();
            }
            this.activeTargetingSkill = null;
            return;
          }
        }

        // Check if in sphere construction mode
        if (this.engine.buildMode) {
          const hitNode = this.findNodeAt(world.x, world.y);
          if (hitNode && hitNode.owner === 'player') {
            // Clicked friendly node: select it as constructor base
            this.engine.selectNode(hitNode.id, false);
            sound.playSelect();
            return;
          }

          // Clicked space: construct sphere
          let sourceId = Array.from(this.engine.selectedNodeIds).find(
            (id) => this.engine.nodes.get(id)?.owner === 'player'
          );

          if (!sourceId) {
            const playerNodes = Array.from(this.engine.nodes.values()).filter((n) => n.owner === 'player');
            if (playerNodes.length > 0) {
              playerNodes.sort((a, b) => b.units - a.units);
              sourceId = playerNodes[0].id;
              this.engine.selectNode(sourceId, false);
            }
          }

          if (sourceId) {
            const success = this.engine.requestBuildSphere(
              sourceId,
              Math.round(world.x),
              Math.round(world.y),
              this.engine.selectedBuildType
            );
            if (success) {
              this.engine.buildMode = false;
              this.hud.updateBuildUI();
            }
          } else {
            this.engine.addFloater(world.x, world.y, '⚠️ 暂无己方基地可派遣工程队', '#ff5252');
            sound.playError();
          }
          return;
        }

        const hitNode = this.findNodeAt(world.x, world.y);

        if (hitNode) {
          if (hitNode.owner === 'player') {
            if (e.shiftKey || e.ctrlKey) {
              this.engine.selectNode(hitNode.id, true);
            } else if (!this.engine.selectedNodeIds.has(hitNode.id)) {
              this.engine.selectNode(hitNode.id, false);
            }
            // Start drag from this node
            this.dragStartNodeId = hitNode.id;
            this.dragWorldPos = { x: world.x, y: world.y };
          } else {
            // Hit non-player node
            if (this.engine.selectedNodeIds.size > 0) {
              // Direct dispatch if already selected
              const srcIds = Array.from(this.engine.selectedNodeIds);
              this.engine.dispatchFleet(srcIds, hitNode.id);
            } else {
              this.engine.selectNode(hitNode.id, false);
            }
          }
        } else {
          // Clicked empty space -> start box select
          this.boxSelectStart = { x: screenX, y: screenY };
          this.boxSelectCurrent = { x: screenX, y: screenY };
        }
      }
    });

    // Mouse Move
    this.canvas.addEventListener('mousemove', (e) => {
      const dpr = window.devicePixelRatio || 1;
      const screenX = e.clientX * dpr;
      const screenY = e.clientY * dpr;
      const world = this.camera.screenToWorld(screenX, screenY, this.canvas.width, this.canvas.height);
      this.lastMouseWorldPos = { x: world.x, y: world.y };

      if (this.isPanning) {
        const dx = (e.clientX - this.panStart.x) * dpr;
        const dy = (e.clientY - this.panStart.y) * dpr;
        this.camera.x -= dx / this.camera.zoom;
        this.camera.y -= dy / this.camera.zoom;
        this.panStart = { x: e.clientX, y: e.clientY };
        return;
      }

      const hoveredNode = this.findNodeAt(world.x, world.y);
      this.hoveredNodeId = hoveredNode ? hoveredNode.id : null;

      if (this.engine.buildMode) {
        this.hud.hideActionForecast();
        return;
      }

      if (this.dragStartNodeId) {
        this.dragWorldPos = { x: world.x, y: world.y };

        if (hoveredNode && hoveredNode.id !== this.dragStartNodeId) {
          this.hud.showActionForecast(e.clientX, e.clientY, hoveredNode.id);
        } else {
          this.hud.hideActionForecast();
        }
      } else if (this.boxSelectStart) {
        this.boxSelectCurrent = { x: screenX, y: screenY };
        this.hud.hideActionForecast();
      } else {
        if (hoveredNode && this.engine.selectedNodeIds.size > 0 && !this.engine.selectedNodeIds.has(hoveredNode.id)) {
          this.hud.showActionForecast(e.clientX, e.clientY, hoveredNode.id);
        } else {
          this.hud.hideActionForecast();
        }
      }
    });

    // Mouse Wheel Zoom (Anchor toward mouse cursor)
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const dpr = window.devicePixelRatio || 1;
        const screenX = e.clientX * dpr;
        const screenY = e.clientY * dpr;

        const oldWorld = this.camera.screenToWorld(screenX, screenY, this.canvas.width, this.canvas.height);

        const zoomFactor = e.deltaY < 0 ? 1.15 : 0.87;
        const newZoom = Math.min(this.camera.maxZoom, Math.max(this.camera.minZoom, this.camera.zoom * zoomFactor));

        this.camera.zoom = newZoom;

        const newWorld = this.camera.screenToWorld(screenX, screenY, this.canvas.width, this.canvas.height);
        this.camera.x += oldWorld.x - newWorld.x;
        this.camera.y += oldWorld.y - newWorld.y;
      },
      { passive: false }
    );

    // Mouse Up
    window.addEventListener('mouseup', (e) => {
      if (this.isPanning) {
        this.isPanning = false;
      }

      if (this.dragStartNodeId) {
        const dpr = window.devicePixelRatio || 1;
        const screenX = e.clientX * dpr;
        const screenY = e.clientY * dpr;
        const world = this.camera.screenToWorld(screenX, screenY, this.canvas.width, this.canvas.height);
        const targetNode = this.findNodeAt(world.x, world.y);

        if (targetNode && targetNode.id !== this.dragStartNodeId) {
          const sources = this.engine.selectedNodeIds.has(this.dragStartNodeId)
            ? Array.from(this.engine.selectedNodeIds)
            : [this.dragStartNodeId];
          this.engine.dispatchFleet(sources, targetNode.id);
        }

        this.dragStartNodeId = null;
        this.dragWorldPos = null;
        this.hud.hideActionForecast();
      }

      if (this.boxSelectStart && this.boxSelectCurrent) {
        const p1 = this.camera.screenToWorld(this.boxSelectStart.x, this.boxSelectStart.y, this.canvas.width, this.canvas.height);
        const p2 = this.camera.screenToWorld(this.boxSelectCurrent.x, this.boxSelectCurrent.y, this.canvas.width, this.canvas.height);

        const dist = Math.hypot(this.boxSelectCurrent.x - this.boxSelectStart.x, this.boxSelectCurrent.y - this.boxSelectStart.y);
        if (dist > 16) {
          const minX = Math.min(p1.x, p2.x);
          const maxX = Math.max(p1.x, p2.x);
          const minY = Math.min(p1.y, p2.y);
          const maxY = Math.max(p1.y, p2.y);
          this.engine.boxSelect(minX, minY, maxX, maxY);
        }

        this.boxSelectStart = null;
        this.boxSelectCurrent = null;
      }
    });

    // Touch Support
    // Touch Support (Full Mobile Gestures: Pinch-Zoom, Pan & Drag-Dispatch)
    this.canvas.addEventListener(
      'touchstart',
      (e) => {
        const dpr = window.devicePixelRatio || 1;

        if (e.touches.length === 2) {
          // Pinch-to-zoom start
          this.isPinching = true;
          this.touchPanStart = null;
          this.dragStartNodeId = null;
          this.dragWorldPos = null;
          this.hud.hideActionForecast();
          const t1 = e.touches[0];
          const t2 = e.touches[1];
          this.initialPinchDist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
          this.initialPinchZoom = this.camera.zoom;
          e.preventDefault();
          return;
        }

        if (e.touches.length === 1) {
          this.isPinching = false;
          const t = e.touches[0];
          const screenX = t.clientX * dpr;
          const screenY = t.clientY * dpr;
          const world = this.camera.screenToWorld(screenX, screenY, this.canvas.width, this.canvas.height);

          // Check if touched Mini-Map Radar
          const { rx, ry, rw, rh } = GameRenderer.getRadarBounds(this.canvas.width);
          if (this.renderer.radarVisible && screenX >= rx && screenX <= rx + rw && screenY >= ry && screenY <= ry + rh) {
            const nodes = Array.from(this.engine.nodes.values());
            if (nodes.length > 0) {
              let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
              for (const n of nodes) {
                if (n.x < minX) minX = n.x;
                if (n.x > maxX) maxX = n.x;
                if (n.y < minY) minY = n.y;
                if (n.y > maxY) maxY = n.y;
              }
              const viewW = this.canvas.width / this.camera.zoom;
              const viewH = this.canvas.height / this.camera.zoom;
              minX = Math.min(minX, this.camera.x - viewW / 2);
              maxX = Math.max(maxX, this.camera.x + viewW / 2);
              minY = Math.min(minY, this.camera.y - viewH / 2);
              maxY = Math.max(maxY, this.camera.y + viewH / 2);
              const pad = 120;
              minX -= pad; maxX += pad;
              minY -= pad; maxY += pad;
              const worldW = Math.max(1, maxX - minX);
              const worldH = Math.max(1, maxY - minY);
              const normX = Math.max(0, Math.min(1, (screenX - rx - 8) / (rw - 16)));
              const normY = Math.max(0, Math.min(1, (screenY - ry - 18) / (rh - 24)));
              this.camera.x = minX + normX * worldW;
              this.camera.y = minY + normY * worldH;
              sound.playSelect();
              e.preventDefault();
              return;
            }
          }

          // If commander skill targeting is active, execute on touch!
          if (this.activeTargetingSkill) {
            if (this.activeTargetingSkill === 'ion_strike') {
              this.engine.activateSkill('ion_strike', world.x, world.y);
              this.activeTargetingSkill = null;
              e.preventDefault();
              return;
            }
            if (this.activeTargetingSkill === 'overdrive') {
              const hitNode = this.findNodeAt(world.x, world.y);
              if (hitNode && hitNode.owner === 'player') {
                this.engine.activateSkill('overdrive', world.x, world.y, hitNode.id);
              } else {
                sound.playError();
              }
              this.activeTargetingSkill = null;
              e.preventDefault();
              return;
            }
          }

          // If in sphere construction mode, tap to build!
          if (this.engine.buildMode) {
            const hitNode = this.findNodeAt(world.x, world.y);
            if (hitNode && hitNode.owner === 'player') {
              this.engine.selectNode(hitNode.id, false);
              sound.playSelect();
              e.preventDefault();
              return;
            }

            let sourceId = Array.from(this.engine.selectedNodeIds).find(
              (id) => this.engine.nodes.get(id)?.owner === 'player'
            );
            if (!sourceId) {
              const playerNodes = Array.from(this.engine.nodes.values()).filter((n) => n.owner === 'player');
              if (playerNodes.length > 0) {
                playerNodes.sort((a, b) => b.units - a.units);
                sourceId = playerNodes[0].id;
                this.engine.selectNode(sourceId, false);
              }
            }

            if (sourceId) {
              const success = this.engine.requestBuildSphere(
                sourceId,
                Math.round(world.x),
                Math.round(world.y),
                this.engine.selectedBuildType
              );
              if (success) {
                this.engine.buildMode = false;
                this.hud.updateBuildUI();
              }
            } else {
              this.engine.addFloater(world.x, world.y, '⚠️ 暂无己方基地可派遣工程队', '#ff5252');
              sound.playError();
            }
            e.preventDefault();
            return;
          }

          const hitNode = this.findNodeAt(world.x, world.y);
          if (hitNode) {
            if (hitNode.owner === 'player') {
              this.engine.selectNode(hitNode.id, false);
              this.dragStartNodeId = hitNode.id;
              this.dragWorldPos = { x: world.x, y: world.y };
            } else {
              if (this.engine.selectedNodeIds.size > 0) {
                const srcIds = Array.from(this.engine.selectedNodeIds);
                this.engine.dispatchFleet(srcIds, hitNode.id);
              } else {
                this.engine.selectNode(hitNode.id, false);
              }
            }
          } else {
            // Touched empty space -> Pan Camera
            this.touchPanStart = { x: t.clientX, y: t.clientY };
          }
          e.preventDefault();
        }
      },
      { passive: false }
    );

    this.canvas.addEventListener(
      'touchmove',
      (e) => {
        const dpr = window.devicePixelRatio || 1;

        if (this.isPinching && e.touches.length === 2) {
          const t1 = e.touches[0];
          const t2 = e.touches[1];
          const currentDist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
          if (this.initialPinchDist > 0) {
            const factor = currentDist / this.initialPinchDist;
            this.camera.zoom = Math.min(this.camera.maxZoom, Math.max(this.camera.minZoom, this.initialPinchZoom * factor));
          }
          e.preventDefault();
          return;
        }

        if (this.dragStartNodeId && e.touches.length === 1) {
          const t = e.touches[0];
          const screenX = t.clientX * dpr;
          const screenY = t.clientY * dpr;
          const world = this.camera.screenToWorld(screenX, screenY, this.canvas.width, this.canvas.height);
          this.dragWorldPos = { x: world.x, y: world.y };
          this.lastMouseWorldPos = { x: world.x, y: world.y };

          const hovered = this.findNodeAt(world.x, world.y);
          this.hoveredNodeId = hovered ? hovered.id : null;

          if (hovered && hovered.id !== this.dragStartNodeId) {
            this.hud.showActionForecast(t.clientX, t.clientY, hovered.id);
          } else {
            this.hud.hideActionForecast();
          }
          e.preventDefault();
          return;
        }

        if (this.touchPanStart && e.touches.length === 1) {
          const t = e.touches[0];
          const dx = (t.clientX - this.touchPanStart.x) * dpr;
          const dy = (t.clientY - this.touchPanStart.y) * dpr;
          this.camera.x -= dx / this.camera.zoom;
          this.camera.y -= dy / this.camera.zoom;
          this.touchPanStart = { x: t.clientX, y: t.clientY };
          e.preventDefault();
          return;
        }
      },
      { passive: false }
    );

    this.canvas.addEventListener(
      'touchend',
      (e) => {
        if (this.isPinching && e.touches.length < 2) {
          this.isPinching = false;
        }

        if (this.touchPanStart && e.touches.length === 0) {
          this.touchPanStart = null;
        }

        if (this.dragStartNodeId) {
          const t = e.changedTouches[0];
          const dpr = window.devicePixelRatio || 1;
          const screenX = t.clientX * dpr;
          const screenY = t.clientY * dpr;
          const world = this.camera.screenToWorld(screenX, screenY, this.canvas.width, this.canvas.height);
          const targetNode = this.findNodeAt(world.x, world.y);

          if (targetNode && targetNode.id !== this.dragStartNodeId) {
            const sources = this.engine.selectedNodeIds.has(this.dragStartNodeId)
              ? Array.from(this.engine.selectedNodeIds)
              : [this.dragStartNodeId];
            this.engine.dispatchFleet(sources, targetNode.id);
          }

          this.dragStartNodeId = null;
          this.dragWorldPos = null;
          this.hud.hideActionForecast();
          e.preventDefault();
        }
      },
      { passive: false }
    );

    // Keyboard Hotkeys
    window.addEventListener('keydown', (e) => {
      // If briefing modal is open, Enter deploys to battle!
      if (this.hud.isBriefingOpen()) {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.hud.deployBattle();
          return;
        }
      }

      const key = e.key.toLowerCase();

      if (key === '1') {
        this.engine.dispatchRatio = 0.25;
        this.hud.updateRatioButtons();
      } else if (key === '2') {
        this.engine.dispatchRatio = 0.5;
        this.hud.updateRatioButtons();
      } else if (key === '3') {
        this.engine.dispatchRatio = 1.0;
        this.hud.updateRatioButtons();
      } else if (key === 'a') {
        this.engine.selectAllOwned();
      } else if (key === 'u') {
        for (const id of this.engine.selectedNodeIds) {
          this.engine.upgradeNode(id);
        }
      } else if (key === 'q') {
        this.handleSkillTrigger('overdrive');
      } else if (key === 'w') {
        this.handleSkillTrigger('ion_strike');
      } else if (key === 'e') {
        this.handleSkillTrigger('emp_blast');
      } else if (key === 'b') {
        if (!this.engine.buildMode) {
          this.engine.buildMode = true;
        } else {
          this.engine.cycleBuildType();
        }
        this.hud.updateBuildUI();
      } else if (e.code === 'Space' || key === ' ') {
        e.preventDefault();
        this.engine.togglePause();
        this.hud.updatePauseButton();
      } else if (key === 'escape') {
        this.activeTargetingSkill = null;
        if (this.engine.buildMode) {
          this.engine.buildMode = false;
          this.hud.updateBuildUI();
        } else {
          this.engine.clearSelection();
          this.hud.hideActionForecast();
        }
      }
    });
  }

  private handleSkillTrigger(skillId: CommanderSkillId) {
    if (skillId === 'emp_blast') {
      this.engine.activateSkill('emp_blast');
      return;
    }

    if (skillId === 'overdrive') {
      // If a friendly node is already selected, cast directly on it!
      const firstId = Array.from(this.engine.selectedNodeIds)[0];
      const selected = firstId ? this.engine.nodes.get(firstId) : null;
      if (selected && selected.owner === 'player') {
        this.engine.activateSkill('overdrive', selected.x, selected.y, selected.id);
      } else {
        // Otherwise enter targeting mode
        this.activeTargetingSkill = this.activeTargetingSkill === 'overdrive' ? null : 'overdrive';
      }
      return;
    }

    if (skillId === 'ion_strike') {
      this.activeTargetingSkill = this.activeTargetingSkill === 'ion_strike' ? null : 'ion_strike';
      return;
    }
  }

  private startLoop() {
    const loop = (now: number) => {
      const dt = Math.min(0.08, (now - this.lastTime) / 1000);
      this.lastTime = now;

      this.engine.update(dt);

      this.renderer.render(
        this.engine,
        this.camera,
        this.dragStartNodeId,
        this.dragWorldPos,
        this.boxSelectStart,
        this.boxSelectCurrent,
        this.hoveredNodeId,
        dt,
        this.activeTargetingSkill,
        this.lastMouseWorldPos
      );

      this.hud.update();

      requestAnimationFrame(loop);
    };

    requestAnimationFrame(loop);
  }
}

// Start game once DOM is loaded
window.addEventListener('DOMContentLoaded', () => {
  new App();
});
