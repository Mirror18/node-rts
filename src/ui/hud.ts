import type { GameEngine } from '../game/engine.ts';
import { MISSIONS } from '../game/maps.ts';
import { DOCTRINES_CONFIG, NODE_CONFIG, SPHERE_CONSTRUCTION_CONFIG } from '../constants.ts';
import { sound } from '../audio.ts';
import type { CommanderSkillId, DoctrineId } from '../types.ts';

export class HUD {
  private engine: GameEngine;

  // Top Bar elements
  private missionTitleEl!: HTMLElement;
  private missionSubtitleEl!: HTMLElement;
  private timerEl!: HTMLElement;
  private powerPlayerEl!: HTMLElement;
  private powerAi1El!: HTMLElement;
  private powerAi2El!: HTMLElement;
  private powerNeutralEl!: HTMLElement;
  private pauseBtn!: HTMLElement;
  private doctrineBtn!: HTMLElement;

  // Volume elements
  private volumeBtn!: HTMLElement;
  private volumePopover!: HTMLElement;
  private bgmSlider!: HTMLInputElement;
  private sfxSlider!: HTMLInputElement;
  private bgmValEl!: HTMLElement;
  private sfxValEl!: HTMLElement;
  private muteToggleBtn!: HTMLElement;

  // Bottom Bar elements
  private selectionTitleEl!: HTMLElement;
  private selectionDetailsEl!: HTMLElement;
  private upgradeBtn!: HTMLButtonElement;
  private ratioBtns!: NodeListOf<HTMLButtonElement>;
  private skillBtns!: NodeListOf<HTMLButtonElement>;
  private buildSphereBtn!: HTMLButtonElement;
  private buildTypeBtns!: NodeListOf<HTMLButtonElement>;

  // Floating Action Forecast
  private forecastCardEl!: HTMLElement;
  private forecastHeaderEl!: HTMLElement;
  private forecastBodyEl!: HTMLElement;

  // Modals
  private briefingModalEl!: HTMLElement;
  private briefingMissionTitleEl!: HTMLElement;
  private briefingMissionSubtitleEl!: HTMLElement;
  private briefingMissionDescEl!: HTMLElement;
  private briefingDoctrineContainerEl!: HTMLElement;
  private briefingDeployBtn!: HTMLButtonElement;
  private briefingRulebookBtn!: HTMLButtonElement;
  private selectedBriefingDoctrine: DoctrineId = 'blitz';

  private missionModalEl!: HTMLElement;
  private rulebookModalEl!: HTMLElement;
  private doctrineModalEl!: HTMLElement;
  private gameEndModalEl!: HTMLElement;
  private endTitleEl!: HTMLElement;
  private endDescEl!: HTMLElement;
  private endStatsEl!: HTMLElement;

  private onSelectMissionCallback?: (index: number) => void;
  private onRestartCallback?: () => void;
  private onSkillTriggerCallback?: (skillId: CommanderSkillId) => void;
  private onToggleRadarCallback?: () => boolean;
  private radarToggleBtn!: HTMLElement;
  private mobileMenuModalEl!: HTMLElement;

  constructor(engine: GameEngine) {
    this.engine = engine;
    this.bindElements();
    this.bindEvents();
  }

  public setCallbacks(
    onSelectMission: (index: number) => void,
    onRestart: () => void,
    onSkillTrigger?: (skillId: CommanderSkillId) => void,
    onToggleRadar?: () => boolean
  ) {
    this.onSelectMissionCallback = onSelectMission;
    this.onRestartCallback = onRestart;
    this.onSkillTriggerCallback = onSkillTrigger;
    this.onToggleRadarCallback = onToggleRadar;
  }

  private bindElements() {
    this.missionTitleEl = document.getElementById('mission-title')!;
    this.missionSubtitleEl = document.getElementById('mission-subtitle')!;
    this.timerEl = document.getElementById('game-timer')!;
    this.powerPlayerEl = document.getElementById('power-player')!;
    this.powerAi1El = document.getElementById('power-ai1')!;
    this.powerAi2El = document.getElementById('power-ai2')!;
    this.powerNeutralEl = document.getElementById('power-neutral')!;
    this.pauseBtn = document.getElementById('pause-btn')!;
    this.doctrineBtn = document.getElementById('doctrine-btn')!;

    this.volumeBtn = document.getElementById('volume-btn')!;
    this.volumePopover = document.getElementById('volume-popover')!;
    this.bgmSlider = document.getElementById('bgm-slider') as HTMLInputElement;
    this.sfxSlider = document.getElementById('sfx-slider') as HTMLInputElement;
    this.bgmValEl = document.getElementById('bgm-val')!;
    this.sfxValEl = document.getElementById('sfx-val')!;
    this.muteToggleBtn = document.getElementById('mute-toggle-btn')!;

    this.updateVolumeUI();

    this.selectionTitleEl = document.getElementById('selection-title')!;
    this.selectionDetailsEl = document.getElementById('selection-details')!;
    this.upgradeBtn = document.getElementById('upgrade-btn') as HTMLButtonElement;
    this.ratioBtns = document.querySelectorAll('.ratio-btn');
    this.skillBtns = document.querySelectorAll('.skill-btn');
    this.buildSphereBtn = document.getElementById('build-sphere-btn') as HTMLButtonElement;
    this.buildTypeBtns = document.querySelectorAll('.build-type-btn');

    this.forecastCardEl = document.getElementById('action-forecast-card')!;
    this.forecastHeaderEl = document.getElementById('forecast-header')!;
    this.forecastBodyEl = document.getElementById('forecast-body')!;

    this.briefingModalEl = document.getElementById('briefing-modal')!;
    this.briefingMissionTitleEl = document.getElementById('briefing-mission-title')!;
    this.briefingMissionSubtitleEl = document.getElementById('briefing-mission-subtitle')!;
    this.briefingMissionDescEl = document.getElementById('briefing-mission-desc')!;
    this.briefingDoctrineContainerEl = document.getElementById('briefing-doctrine-container')!;
    this.briefingDeployBtn = document.getElementById('briefing-deploy-btn') as HTMLButtonElement;
    this.briefingRulebookBtn = document.getElementById('briefing-rulebook-btn') as HTMLButtonElement;

    this.missionModalEl = document.getElementById('mission-modal')!;
    this.rulebookModalEl = document.getElementById('rulebook-modal')!;
    this.doctrineModalEl = document.getElementById('doctrine-modal')!;
    this.gameEndModalEl = document.getElementById('game-end-modal')!;
    this.endTitleEl = document.getElementById('end-title')!;
    this.endDescEl = document.getElementById('end-desc')!;
    this.endStatsEl = document.getElementById('end-stats')!;
    this.radarToggleBtn = document.getElementById('radar-toggle-btn')!;
    this.mobileMenuModalEl = document.getElementById('mobile-menu-modal')!;
  }

  private bindEvents() {
    // Doctrine button
    this.doctrineBtn.addEventListener('click', () => {
      sound.playButtonClick();
      this.openDoctrineModal();
    });

    // Briefing deploy button
    this.briefingDeployBtn.addEventListener('click', () => {
      this.deployBattle();
    });

    // Briefing rulebook button
    this.briefingRulebookBtn.addEventListener('click', () => {
      sound.playButtonClick();
      this.rulebookModalEl.classList.remove('hidden');
    });

    // Close Doctrine Modal
    document.getElementById('close-doctrine-btn')?.addEventListener('click', () => {
      sound.playButtonClick();
      this.doctrineModalEl.classList.add('hidden');
    });

    // Pause button
    this.pauseBtn.addEventListener('click', () => {
      this.engine.togglePause();
      this.updatePauseButton();
    });

    // Skill buttons
    this.skillBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playButtonClick();
        const skillId = btn.dataset.skill as CommanderSkillId;
        this.onSkillTriggerCallback?.(skillId);
      });
    });

    // Ratio buttons
    this.ratioBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playButtonClick();
        const r = parseFloat(btn.dataset.ratio || '0.5');
        this.engine.dispatchRatio = r;
        this.updateRatioButtons();
      });
    });

    // Upgrade button
    this.upgradeBtn.addEventListener('click', () => {
      for (const id of this.engine.selectedNodeIds) {
        this.engine.upgradeNode(id);
      }
    });

    // Build Sphere Toggle
    this.buildSphereBtn?.addEventListener('click', () => {
      sound.playButtonClick();
      this.engine.toggleBuildMode();
      this.updateBuildUI();
    });

    // Build Sphere Type Selector
    this.buildTypeBtns?.forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playButtonClick();
        const type = btn.dataset.type as any;
        this.engine.setBuildType(type);
        this.updateBuildUI();
      });
    });

    // Select All
    document.getElementById('select-all-btn')?.addEventListener('click', () => {
      sound.playButtonClick();
      this.engine.selectAllOwned();
    });

    // Clear Selection
    document.getElementById('clear-select-btn')?.addEventListener('click', () => {
      sound.playButtonClick();
      this.engine.clearSelection();
    });

    // Level selector button
    document.getElementById('mission-btn')?.addEventListener('click', () => {
      sound.playButtonClick();
      this.openMissionModal();
    });

    // Rulebook button
    document.getElementById('rulebook-btn')?.addEventListener('click', () => {
      sound.playButtonClick();
      this.rulebookModalEl.classList.remove('hidden');
    });

    // Close Rulebook
    document.getElementById('close-rulebook-btn')?.addEventListener('click', () => {
      sound.playButtonClick();
      this.rulebookModalEl.classList.add('hidden');
    });

    // Close Mission Modal
    document.getElementById('close-mission-btn')?.addEventListener('click', () => {
      sound.playButtonClick();
      this.missionModalEl.classList.add('hidden');
    });

    // Restart button
    document.getElementById('restart-btn')?.addEventListener('click', () => {
      sound.playButtonClick();
      this.onRestartCallback?.();
    });

    // End modal restart
    document.getElementById('end-restart-btn')?.addEventListener('click', () => {
      sound.playButtonClick();
      this.gameEndModalEl.classList.add('hidden');
      this.onRestartCallback?.();
    });

    // End modal next mission
    document.getElementById('end-next-btn')?.addEventListener('click', () => {
      sound.playButtonClick();
      this.gameEndModalEl.classList.add('hidden');
      const currentIdx = MISSIONS.findIndex((m) => m.id === this.engine.currentMission.id);
      const nextIdx = (currentIdx + 1) % (MISSIONS.length + 1);
      this.onSelectMissionCallback?.(nextIdx);
    });

    // Volume Popover toggle
    this.volumeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.playButtonClick();
      this.volumePopover.classList.toggle('hidden');
    });

    // Radar Toggle Button
    this.radarToggleBtn?.addEventListener('click', () => {
      sound.playButtonClick();
      const isVisible = this.onToggleRadarCallback?.() ?? true;
      if (isVisible) {
        this.radarToggleBtn.classList.add('active');
      } else {
        this.radarToggleBtn.classList.remove('active');
      }
    });

    // Mobile Menu Drawer events
    document.getElementById('mobile-menu-btn')?.addEventListener('click', () => {
      sound.playButtonClick();
      this.mobileMenuModalEl?.classList.remove('hidden');
    });

    document.getElementById('close-mobile-menu-btn')?.addEventListener('click', () => {
      sound.playButtonClick();
      this.mobileMenuModalEl?.classList.add('hidden');
    });

    document.getElementById('mob-mission-btn')?.addEventListener('click', () => {
      sound.playButtonClick();
      this.mobileMenuModalEl?.classList.add('hidden');
      this.openMissionModal();
    });

    document.getElementById('mob-doctrine-btn')?.addEventListener('click', () => {
      sound.playButtonClick();
      this.mobileMenuModalEl?.classList.add('hidden');
      this.openDoctrineModal();
    });

    document.getElementById('mob-rulebook-btn')?.addEventListener('click', () => {
      sound.playButtonClick();
      this.mobileMenuModalEl?.classList.add('hidden');
      this.rulebookModalEl.classList.remove('hidden');
    });

    document.getElementById('mob-volume-btn')?.addEventListener('click', () => {
      sound.playButtonClick();
      this.mobileMenuModalEl?.classList.add('hidden');
      this.volumePopover.classList.toggle('hidden');
    });

    document.getElementById('mob-restart-btn')?.addEventListener('click', () => {
      sound.playButtonClick();
      this.mobileMenuModalEl?.classList.add('hidden');
      this.onRestartCallback?.();
    });

    // Close Volume Popover when clicking outside
    document.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (!this.volumePopover.contains(target) && target !== this.volumeBtn) {
        this.volumePopover.classList.add('hidden');
      }
    });

    // BGM Slider
    this.bgmSlider.addEventListener('input', () => {
      const vol = parseInt(this.bgmSlider.value, 10);
      this.bgmValEl.textContent = `${vol}%`;
      sound.setBgmVolume(vol / 100);
      if (sound.getMuted() && vol > 0) {
        sound.setMuted(false);
        this.updateVolumeUI();
      }
    });

    // SFX Slider
    this.sfxSlider.addEventListener('input', () => {
      const vol = parseInt(this.sfxSlider.value, 10);
      this.sfxValEl.textContent = `${vol}%`;
      sound.setSfxVolume(vol / 100);
      if (sound.getMuted() && vol > 0) {
        sound.setMuted(false);
        this.updateVolumeUI();
      }
    });

    this.sfxSlider.addEventListener('change', () => {
      sound.playButtonClick();
    });

    // Mute toggle button
    this.muteToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.playButtonClick();
      sound.toggleMute();
      this.updateVolumeUI();
    });
  }

  public updateVolumeUI() {
    const isMuted = sound.getMuted();
    const bgmPercent = Math.round(sound.getBgmVolume() * 100);
    const sfxPercent = Math.round(sound.getSfxVolume() * 100);

    this.bgmSlider.value = bgmPercent.toString();
    this.sfxSlider.value = sfxPercent.toString();
    this.bgmValEl.textContent = `${bgmPercent}%`;
    this.sfxValEl.textContent = `${sfxPercent}%`;

    if (isMuted) {
      this.volumeBtn.innerHTML = '🔇 静音';
      this.volumeBtn.classList.add('btn-warning');
      this.muteToggleBtn.innerHTML = '🔊 取消静音';
    } else {
      this.volumeBtn.innerHTML = `🔊 音量 (${bgmPercent}%)`;
      this.volumeBtn.classList.remove('btn-warning');
      this.muteToggleBtn.innerHTML = '🔇 一键静音';
    }
  }

  public updateRatioButtons() {
    this.ratioBtns.forEach((b) => {
      const r = parseFloat(b.dataset.ratio || '0.5');
      if (Math.abs(r - this.engine.dispatchRatio) < 0.01) {
        b.classList.add('active');
      } else {
        b.classList.remove('active');
      }
    });
  }

  public update() {
    // 1. Mission Title
    this.missionTitleEl.textContent = this.engine.currentMission.name;
    this.missionSubtitleEl.textContent = this.engine.currentMission.subtitle;

    // 2. Timer
    const secs = Math.floor(this.engine.stats.elapsedTime);
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    this.timerEl.textContent = `${m}:${s}`;

    // 3. Power Gauge
    this.updatePowerGauge();

    // 4. Selection Info & Upgrade Button
    this.updateSelectionInfo();

    // 5. Check Game End Modal
    this.checkGameEndModal();

    // 6. Update Pause Button
    this.updatePauseButton();

    // 7. Update Doctrine Button
    this.updateDoctrineButton();

    // 8. Update Commander Skills
    this.updateSkillsUI();

    // 9. Update Build Sphere UI
    this.updateBuildUI();
  }

  public updateBuildUI() {
    if (!this.buildSphereBtn) return;
    const cfg = SPHERE_CONSTRUCTION_CONFIG.types[this.engine.selectedBuildType];
    if (this.engine.buildMode) {
      this.buildSphereBtn.classList.add('build-active');
      this.buildSphereBtn.innerHTML = `🛠️ 建造中: ${cfg.name} [B]`;
    } else {
      this.buildSphereBtn.classList.remove('build-active');
      this.buildSphereBtn.innerHTML = `🛠️ 建造球体 [B]`;
    }

    this.buildTypeBtns?.forEach((b) => {
      if (b.dataset.type === this.engine.selectedBuildType) {
        b.classList.add('active');
      } else {
        b.classList.remove('active');
      }
    });
  }

  public isBriefingOpen(): boolean {
    return this.briefingModalEl && !this.briefingModalEl.classList.contains('hidden');
  }

  public showBriefingModal() {
    this.briefingMissionTitleEl.textContent = this.engine.currentMission.name;
    if (this.briefingMissionSubtitleEl) {
      this.briefingMissionSubtitleEl.textContent = this.engine.currentMission.subtitle;
    }
    this.briefingMissionDescEl.textContent = this.engine.currentMission.description;
    this.briefingModalEl.classList.remove('hidden');
    this.renderBriefingDoctrines();
  }

  public deployBattle() {
    this.engine.startBattle(this.selectedBriefingDoctrine);
    this.briefingModalEl.classList.add('hidden');
    this.updateDoctrineButton();
  }

  private renderBriefingDoctrines() {
    this.briefingDoctrineContainerEl.innerHTML = '';
    const list = Object.values(DOCTRINES_CONFIG);

    list.forEach((doc) => {
      const isSelected = this.selectedBriefingDoctrine === doc.id;
      const card = document.createElement('div');
      card.className = `doctrine-card ${isSelected ? 'selected' : ''}`;
      card.innerHTML = `
        <div class="doctrine-card-header">
          <div class="doctrine-card-title">${doc.icon} ${doc.name}</div>
          <span style="font-size: 11px; font-weight: bold; color: ${isSelected ? '#ffd600' : '#64748b'}">
            ${isSelected ? '✔ 已选择' : '点击选择'}
          </span>
        </div>
        <div class="doctrine-card-desc">${this.getDoctrineStrategyDesc(doc.id)}</div>
        <div class="doctrine-card-buffs">⚡ ${doc.desc}</div>
      `;

      card.addEventListener('click', () => {
        sound.playButtonClick();
        this.selectedBriefingDoctrine = doc.id;
        this.renderBriefingDoctrines();
      });

      this.briefingDoctrineContainerEl.appendChild(card);
    });
  }

  public updateDoctrineButton() {
    const doc = DOCTRINES_CONFIG[this.engine.activeDoctrine];
    if (this.engine.doctrineLocked) {
      this.doctrineBtn.innerHTML = `🔒 ${doc.icon} ${doc.name} [已锁定]`;
      this.doctrineBtn.classList.add('active');
    } else {
      this.doctrineBtn.innerHTML = `${doc.icon} 学说: ${doc.name} [待选]`;
      this.doctrineBtn.classList.remove('active');
    }
  }

  public openDoctrineModal() {
    this.doctrineModalEl.classList.remove('hidden');
    const container = document.getElementById('doctrine-cards-container')!;
    const hintEl = document.getElementById('doctrine-modal-hint');
    container.innerHTML = '';

    const isLocked = this.engine.doctrineLocked;

    if (hintEl) {
      if (isLocked) {
        hintEl.innerHTML = `🔒 <strong>当前对局战术学说已锁定</strong>：已确立并锁定【${DOCTRINES_CONFIG[this.engine.activeDoctrine].name}】全局生效。如需体验其他学说流派，请在重新开局后进行抉择。`;
        hintEl.style.color = '#38bdf8';
      } else {
        hintEl.innerHTML = `⚠️ <strong>单局锁定规则</strong>：每局战斗<strong>仅允许选择并锁定一种战略学说</strong>。一旦在对局中选定将<strong>全程锁定生效无法更替</strong>！请根据星图态势深思熟虑。`;
        hintEl.style.color = '#ffd600';
      }
    }

    const doctrines = Object.values(DOCTRINES_CONFIG);
    doctrines.forEach((doc) => {
      const isCurrent = this.engine.activeDoctrine === doc.id;
      const card = document.createElement('div');
      card.className = `doctrine-card ${isCurrent ? 'selected' : ''} ${isLocked ? 'locked' : ''}`;

      let statusBadge = '';
      if (isLocked) {
        statusBadge = isCurrent
          ? '<span style="color: #ffd600; font-size: 11px; font-weight: bold">🔒 本局已锁定生效</span>'
          : '<span style="color: #64748b; font-size: 11px">未选定</span>';
      } else {
        statusBadge = isCurrent
          ? '<span style="color: #00e5ff; font-size: 11px; font-weight: bold">👉 当前预选 (点击锁定)</span>'
          : '<span style="color: #94a3b8; font-size: 11px">点击选择并锁定</span>';
      }

      card.innerHTML = `
        <div class="doctrine-card-header">
          <div class="doctrine-card-title">${doc.icon} ${doc.name}</div>
          ${statusBadge}
        </div>
        <div class="doctrine-card-desc">${this.getDoctrineStrategyDesc(doc.id)}</div>
        <div class="doctrine-card-buffs">⚡ 战术强化：${doc.desc}</div>
      `;

      if (!isLocked) {
        card.addEventListener('click', () => {
          this.engine.setDoctrine(doc.id);
          this.updateDoctrineButton();
          this.doctrineModalEl.classList.add('hidden');
        });
      }

      container.appendChild(card);
    });
  }

  private getDoctrineStrategyDesc(id: string): string {
    if (id === 'blitz') return '主打极速多线推进与闪电突袭。大幅强化全军航行机动性与超频爆兵周转，适合主动出击穿插。';
    if (id === 'bastion') return '主打稳固阵地与铜墙铁壁防御。强化堡垒要塞攻击力与射程，全图星球减免伤害，适合防守反击。';
    if (id === 'orbital') return '主打天基轨道超限武器歼灭。极大扩增轨道离子炮的轰杀覆盖面积，并将电磁脉冲冻结时间拔高至 7 秒。';
    return '';
  }

  public updateSkillsUI() {
    for (const skill of Object.values(this.engine.skills)) {
      const shortId = skill.id === 'ion_strike' ? 'ion' : skill.id === 'emp_blast' ? 'emp' : 'overdrive';
      const btn = document.getElementById(`skill-${shortId}-btn`);
      const timerEl = document.getElementById(`skill-${shortId}-timer`);
      const cooldownBar = document.getElementById(`skill-${shortId}-cooldown`);

      if (!btn || !timerEl || !cooldownBar) continue;

      if (skill.ready) {
        btn.classList.remove('on-cooldown');
        btn.classList.add('ready');
        timerEl.textContent = '就绪';
        cooldownBar.style.width = '100%';
      } else {
        btn.classList.add('on-cooldown');
        btn.classList.remove('ready');
        timerEl.textContent = `${skill.currentCooldown.toFixed(1)}s`;
        const pct = Math.max(0, (1 - skill.currentCooldown / skill.cooldown) * 100);
        cooldownBar.style.width = `${pct}%`;
      }
    }
  }

  public updatePauseButton() {
    const isPaused = this.engine.status === 'paused';
    if (isPaused) {
      this.pauseBtn.innerHTML = '▶ <span class="btn-text">继续 [Space]</span>';
      this.pauseBtn.classList.add('btn-warning');
    } else {
      this.pauseBtn.innerHTML = '⏸ <span class="btn-text">暂停 [Space]</span>';
      this.pauseBtn.classList.remove('btn-warning');
    }
  }

  private updatePowerGauge() {
    let playerUnits = 0;
    let ai1Units = 0;
    let ai2Units = 0;
    let neutralUnits = 0;

    for (const node of this.engine.nodes.values()) {
      if (node.owner === 'player') playerUnits += node.units;
      else if (node.owner === 'ai1') ai1Units += node.units;
      else if (node.owner === 'ai2') ai2Units += node.units;
      else neutralUnits += node.units;
    }

    for (const fleet of this.engine.fleets) {
      if (fleet.owner === 'player') playerUnits += fleet.currentShips;
      else if (fleet.owner === 'ai1') ai1Units += fleet.currentShips;
      else if (fleet.owner === 'ai2') ai2Units += fleet.currentShips;
    }

    const total = Math.max(1, playerUnits + ai1Units + ai2Units + neutralUnits);

    this.powerPlayerEl.style.width = `${(playerUnits / total) * 100}%`;
    this.powerAi1El.style.width = `${(ai1Units / total) * 100}%`;
    this.powerAi2El.style.width = `${(ai2Units / total) * 100}%`;
    this.powerNeutralEl.style.width = `${(neutralUnits / total) * 100}%`;
  }

  private updateSelectionInfo() {
    const selectedCount = this.engine.selectedNodeIds.size;

    if (selectedCount === 0) {
      this.selectionTitleEl.textContent = '未选中星球';
      this.selectionDetailsEl.textContent = '点击己方星球或拖拽框选多个星球进行出兵';
      this.upgradeBtn.disabled = true;
      this.upgradeBtn.textContent = '升级核心 [U]';
      return;
    }

    if (selectedCount === 1) {
      const id = Array.from(this.engine.selectedNodeIds)[0];
      const node = this.engine.nodes.get(id);
      if (!node) return;

      const isOwned = node.owner === 'player';
      let typeDesc = '标准生产核心';
      if (node.type === 'bastion') typeDesc = '防御堡垒 (自带激光炮, 伤害减免)';
      if (node.type === 'relay') typeDesc = '折跃中继 (1.85x 超光速航线)';

      this.selectionTitleEl.textContent = `${isOwned ? '己方' : '非己方'}星球 (${node.id.toUpperCase()}) - ${typeDesc}`;
      this.selectionDetailsEl.textContent = `驻军: ${Math.round(node.units)} / ${node.maxUnits} | 产能: +${node.productionRate.toFixed(1)} 架/秒 | 等级: Lv.${node.level}`;

      if (isOwned && node.level < 3) {
        const cost = NODE_CONFIG.upgradeCost[node.level];
        this.upgradeBtn.disabled = node.units < cost;
        this.upgradeBtn.textContent = `升至 Lv.${node.level + 1} (消耗 ${cost} 架) [U]`;
      } else {
        this.upgradeBtn.disabled = true;
        this.upgradeBtn.textContent = node.level >= 3 ? '已达最高级 (Lv.3)' : '无法升级';
      }
    } else {
      this.selectionTitleEl.textContent = `已集结 ${selectedCount} 颗己方星球`;
      this.selectionDetailsEl.textContent = '拖拽航线至目标星球发起多路集火调度';
      this.upgradeBtn.disabled = false;
      this.upgradeBtn.textContent = '升级所选核心 [U]';
    }
  }

  public showActionForecast(screenX: number, screenY: number, targetId: string) {
    if (this.engine.selectedNodeIds.size === 0) {
      this.hideActionForecast();
      return;
    }

    const forecast = this.engine.calculateForecast(Array.from(this.engine.selectedNodeIds), targetId);
    if (!forecast) {
      this.hideActionForecast();
      return;
    }

    this.forecastCardEl.classList.remove('hidden');

    // Position forecast card near mouse
    const cardW = 280;
    const cardH = 90;
    let posX = screenX + 20;
    let posY = screenY - 45;

    if (posX + cardW > window.innerWidth) posX = screenX - cardW - 20;
    if (posY + cardH > window.innerHeight) posY = window.innerHeight - cardH - 20;
    if (posY < 10) posY = 10;

    this.forecastCardEl.style.left = `${posX}px`;
    this.forecastCardEl.style.top = `${posY}px`;

    this.forecastHeaderEl.textContent = `作战预演 -> 目标星球 ${targetId.toUpperCase()} (预估航时 ${forecast.estimatedTravelTime.toFixed(1)}s)`;

    this.forecastBodyEl.className = `forecast-body ${forecast.predictedOutcome}`;
    this.forecastBodyEl.textContent = forecast.description;
  }

  public hideActionForecast() {
    this.forecastCardEl.classList.add('hidden');
  }

  private openMissionModal() {
    this.missionModalEl.classList.remove('hidden');
    const container = document.getElementById('mission-items-container')!;
    container.innerHTML = '';

    MISSIONS.forEach((m, idx) => {
      const savedStars = parseInt(localStorage.getItem(`node_rts_stars_${m.id}`) || '0', 10);
      const starStr = savedStars > 0 ? '★'.repeat(savedStars) + '☆'.repeat(3 - savedStars) : '☆☆☆';
      const starColor = savedStars === 3 ? '#ffd600' : savedStars > 0 ? '#00e5ff' : '#64748b';

      let tagHtml = '';
      if (idx >= 10) {
        tagHtml = `<span style="background: rgba(255, 214, 0, 0.15); color: #ffd600; border: 1px solid rgba(255, 214, 0, 0.4); border-radius: 4px; padding: 1px 6px; font-size: 10px; margin-left: 8px">NEW: 球体建造 / 戴森巨构</span>`;
      }

      const item = document.createElement('div');
      item.className = 'mission-item';
      item.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center">
          <div class="mission-item-title">${m.name} ${tagHtml}</div>
          <div style="color: ${starColor}; font-weight: bold; letter-spacing: 2px; font-size: 13px">${starStr}</div>
        </div>
        <div class="mission-item-desc">${m.subtitle} - ${m.description}</div>
      `;
      item.addEventListener('click', () => {
        this.missionModalEl.classList.add('hidden');
        this.onSelectMissionCallback?.(idx);
      });
      container.appendChild(item);
    });

    // Add Skirmish option
    const skirmishItem = document.createElement('div');
    skirmishItem.className = 'mission-item';
    skirmishItem.innerHTML = `
      <div class="mission-item-title">自由遭遇战 (Skirmish Galaxy)</div>
      <div class="mission-item-desc">程序化生成无限星图，平衡随机对决</div>
    `;
    skirmishItem.addEventListener('click', () => {
      this.missionModalEl.classList.add('hidden');
      this.onSelectMissionCallback?.(MISSIONS.length);
    });
    container.appendChild(skirmishItem);
  }

  private checkGameEndModal() {
    if (this.engine.status === 'victory' && this.gameEndModalEl.classList.contains('hidden')) {
      const s = this.engine.stats;
      let stars = 1;
      let rankText = 'B-RANK (达成作战目标)';
      if (s.elapsedTime <= 160 && s.nodesLost <= 1) {
        stars = 3;
        rankText = '★★★ S-RANK 完美战役总指挥官! ★★★';
      } else if (s.elapsedTime <= 260) {
        stars = 2;
        rankText = '★★☆ A-RANK 卓越战略大捷! ★★☆';
      }

      // Save stars
      try {
        const curStars = parseInt(localStorage.getItem(`node_rts_stars_${this.engine.currentMission.id}`) || '0', 10);
        if (stars > curStars) {
          localStorage.setItem(`node_rts_stars_${this.engine.currentMission.id}`, stars.toString());
        }
      } catch {}

      this.endTitleEl.textContent = rankText;
      this.endTitleEl.style.color = stars === 3 ? '#ffd600' : '#00e5ff';
      this.endDescEl.textContent = `战果评估完成：敌对势力核心已被彻底瓦解，本星区全域收复！战术学说评级：${stars} 星。`;
      this.renderEndStats();
      this.gameEndModalEl.classList.remove('hidden');
    } else if (this.engine.status === 'defeat' && this.gameEndModalEl.classList.contains('hidden')) {
      this.endTitleEl.textContent = '✘ 星系失守 (DEFEAT) ✘';
      this.endTitleEl.style.color = '#ff1744';
      this.endDescEl.textContent = '己方所有星球已沦陷，舰队失去补给基地。请调整战术，重新部署！';
      this.renderEndStats();
      this.gameEndModalEl.classList.remove('hidden');
    }
  }

  private renderEndStats() {
    const s = this.engine.stats;
    const timeStr = `${Math.floor(s.elapsedTime / 60)}分${Math.floor(s.elapsedTime % 60)}秒`;

    this.endStatsEl.innerHTML = `
      <div class="stat-box">
        <div class="stat-value">${timeStr}</div>
        <div class="stat-label">作战总耗时</div>
      </div>
      <div class="stat-box">
        <div class="stat-value">${s.shipsDispatched}</div>
        <div class="stat-label">调度战机总量</div>
      </div>
      <div class="stat-box">
        <div class="stat-value">${s.nodesCaptured}</div>
        <div class="stat-label">攻陷星球数</div>
      </div>
      <div class="stat-box">
        <div class="stat-value">${s.spheresConstructed}</div>
        <div class="stat-label">创生球体数</div>
      </div>
      <div class="stat-box">
        <div class="stat-value">${s.enemyFleetsIntercepted}</div>
        <div class="stat-label">太空拦截战果</div>
      </div>
    `;
  }
}
