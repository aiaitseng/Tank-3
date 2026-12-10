import { TANKS, REGION_LABELS, ERA_LABELS, RADAR_AXES } from './data.js';

// 應用程式集中狀態（純 Vanilla JS）
const state = {
  region: 'all',
  era: 'all',
  sort: 'default',
  query: '',
  compareIds: ['m1a2-sepv3', 'leopard-2a7v'],
  activeTankId: null,
  theme: 'light'
};

// 安全轉義 HTML 字串
function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// 取得篩選並排序後的戰車清單
function getFilteredTanks() {
  const q = state.query.trim().toLowerCase();

  const filtered = TANKS.filter((tank) => {
    if (state.region !== 'all' && tank.region !== state.region) {
      return false;
    }
    if (state.era !== 'all' && tank.era !== state.era) {
      return false;
    }
    if (q) {
      const searchable = [
        tank.name,
        tank.englishName,
        tank.country,
        tank.manufacturer,
        tank.mainGun,
        tank.armor,
        tank.aps,
        tank.engine,
        tank.summary
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(q)) {
        return false;
      }
    }
    return true;
  });

  if (state.sort === 'weight-desc') {
    return [...filtered].sort((a, b) => b.weightTons - a.weightTons);
  }
  if (state.sort === 'power-desc') {
    return [...filtered].sort((a, b) => b.powerHp - a.powerHp);
  }
  if (state.sort === 'year-desc') {
    return [...filtered].sort((a, b) => b.year - a.year);
  }
  return filtered;
}

// 依據戰車車型構型產生高精密側視裝甲線圖（SVG 圖譜）
function renderBlueprintSvg(blueprintType) {
  const hullPaths = {
    'western-heavy': `
      <rect x="64" y="106" width="236" height="32" rx="4" />
      <path d="M54 128 L72 106 L288 106 L306 122 L298 138 L60 138 Z" />
      <path d="M108 106 L124 72 L248 72 L272 86 L256 106 Z" />
      <rect x="272" y="83" width="128" height="8" rx="1.5" />
      <rect x="308" y="81" width="26" height="12" rx="2" />
      <rect x="134" y="61" width="30" height="11" rx="2" />
      <rect x="196" y="64" width="24" height="8" rx="1" />
    `,
    'leopard-wedge': `
      <path d="M52 128 L72 106 L290 106 L308 124 L298 138 L58 138 Z" />
      <path d="M104 106 L122 72 L242 72 L284 90 L246 106 Z" />
      <path d="M242 72 L284 90 L256 96 Z" />
      <rect x="276" y="84" width="136" height="7" rx="1.5" />
      <rect x="322" y="82" width="28" height="11" rx="2" />
      <rect x="148" y="60" width="22" height="12" rx="1.5" />
    `,
    'leclerc-autoloader': `
      <path d="M56 128 L76 106 L286 106 L304 123 L294 138 L62 138 Z" />
      <path d="M88 106 L96 72 L254 72 L274 88 L254 106 Z" />
      <line x1="156" y1="72" x2="156" y2="106" stroke-dasharray="3 3" />
      <rect x="272" y="83" width="130" height="7.5" rx="1.5" />
      <rect x="314" y="81" width="24" height="11" rx="2" />
      <rect x="176" y="62" width="26" height="10" rx="1.5" />
    `,
    'eurasian-carousel': `
      <path d="M60 128 L80 108 L286 108 L302 124 L292 138 L68 138 Z" />
      <path d="M126 108 C134 78, 174 72, 234 74 L268 88 L252 108 Z" />
      <rect x="266" y="84" width="136" height="7" rx="1.5" />
      <rect x="316" y="82" width="22" height="11" rx="2" />
      <rect x="150" y="63" width="28" height="10" rx="2" />
      <rect x="266" y="102" width="32" height="12" rx="1" />
    `,
    'east-asia-compact': `
      <path d="M58 128 L78 106 L286 106 L302 123 L292 138 L66 138 Z" />
      <path d="M104 106 L116 74 L248 74 L276 89 L252 106 Z" />
      <rect x="274" y="84" width="128" height="7" rx="1.5" />
      <rect x="316" y="82" width="24" height="11" rx="2" />
      <rect x="148" y="62" width="24" height="12" rx="1.5" />
    `,
    'merkava-front-engine': `
      <path d="M54 128 L74 104 L288 104 L306 122 L296 138 L62 138 Z" />
      <path d="M96 104 L112 72 L244 72 L280 90 L248 104 Z" />
      <rect x="274" y="84" width="124" height="7" rx="1.5" />
      <rect x="312" y="82" width="24" height="11" rx="2" />
    `
  };

  const body = hullPaths[blueprintType] || hullPaths['western-heavy'];
  const wheels = [86, 120, 154, 188, 222, 256, 286]
    .map((cx) => `<circle cx="${cx}" cy="142" r="11" />`)
    .join('');

  return `
    <svg class="blueprint-svg" viewBox="0 0 430 175" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">
      <line x1="20" y1="154" x2="410" y2="154" stroke-opacity="0.4" stroke-dasharray="4 4" />
      ${body}
      <rect x="66" y="131" width="234" height="22" rx="11" stroke-opacity="0.7" />
      ${wheels}
    </svg>
  `;
}

// 渲染卡片媒體區（實車照片或技術藍圖）
function renderTankMedia(tank) {
  if (tank.image) {
    return `
      <div class="image-shell image-shell--4x3">
        <img
          src="${escapeHtml(tank.image)}"
          alt="${escapeHtml(tank.name)}（${escapeHtml(tank.country)}）實景照片"
          loading="lazy"
          referrerpolicy="no-referrer"
          class="tank-photo"
          onerror="this.closest('.image-shell').classList.add('is-fallback')"
        />
        <div class="image-fallback" aria-hidden="true">
          <span>${escapeHtml(tank.englishName)}</span>
        </div>
      </div>
    `;
  }

  return `
    <div class="blueprint-plate">
      <div class="blueprint-plate-head">
        <span>${escapeHtml(tank.accession)}</span>
        <span>側視裝甲與火砲圖譜</span>
      </div>
      ${renderBlueprintSvg(tank.blueprintType)}
      <div class="blueprint-plate-foot">
        <span>${escapeHtml(tank.dimensions)}</span>
        <span>SCALE 1:64</span>
      </div>
    </div>
  `;
}

// 渲染戰車名錄卡片
function renderTankGrid() {
  const grid = document.getElementById('tankGrid');
  const emptyState = document.getElementById('emptyState');
  const counter = document.getElementById('resultCounter');
  if (!grid || !emptyState || !counter) {
    return;
  }

  const list = getFilteredTanks();
  counter.textContent = `顯示 ${list.length} / ${TANKS.length} 款戰車`;

  if (list.length === 0) {
    grid.innerHTML = '';
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;
  grid.innerHTML = list
    .map((tank) => {
      const isSelected = state.compareIds.includes(tank.id);
      const eraLabel = ERA_LABELS[tank.era] || tank.era;
      return `
        <article class="tank-card" data-tank-id="${escapeHtml(tank.id)}">
          <div class="tank-media-wrap">
            ${renderTankMedia(tank)}
          </div>
          <div class="tank-card-body">
            <div class="tank-meta-line">
              <span>${escapeHtml(tank.country)}</span>
              <span aria-hidden="true">·</span>
              <span>${escapeHtml(eraLabel)}</span>
              <span aria-hidden="true">·</span>
              <span class="tabular-nums">${tank.year} 年服役</span>
            </div>
            <h3 class="tank-card-title">${escapeHtml(tank.name)}</h3>
            <p class="tank-card-sub">${escapeHtml(tank.englishName)}</p>
            <p class="tank-card-summary">${escapeHtml(tank.summary)}</p>

            <div class="tank-spec-strip">
              <div class="spec-cell">
                <span class="spec-cell-label">戰鬥全重</span>
                <span class="spec-cell-value tabular-nums">${tank.weightTons.toFixed(1)} t</span>
              </div>
              <div class="spec-cell">
                <span class="spec-cell-label">引擎馬力</span>
                <span class="spec-cell-value tabular-nums">${tank.powerHp.toLocaleString('en-US')} hp</span>
              </div>
              <div class="spec-cell">
                <span class="spec-cell-label">推重比</span>
                <span class="spec-cell-value tabular-nums">${tank.powerToWeight.toFixed(1)} hp/t</span>
              </div>
            </div>

            <div class="tank-card-actions">
              <button type="button" class="btn btn-secondary" data-action="open-detail" data-id="${escapeHtml(tank.id)}">
                檢視完整檔案
              </button>
              <button
                type="button"
                class="btn btn-ghost btn-compare-toggle ${isSelected ? 'is-selected' : ''}"
                data-action="toggle-compare"
                data-id="${escapeHtml(tank.id)}"
                aria-pressed="${isSelected ? 'true' : 'false'}"
              >
                ${isSelected ? '已選對比' : '加入對比'}
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

// 繪製五軸 SVG 雷達圖（支援單車或雙車對比）
function buildRadarSvg(tankA, tankB) {
  const size = 340;
  const cx = size / 2;
  const cy = size / 2 + 6;
  const radius = 108;
  const levels = [25, 50, 75, 100];
  const angleOffset = -Math.PI / 2;

  const getPoint = (axisIndex, scoreValue) => {
    const angle = angleOffset + (axisIndex * 2 * Math.PI) / RADAR_AXES.length;
    const r = (scoreValue / 100) * radius;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  };

  const gridPolygons = levels
    .map((lv) => {
      const pts = RADAR_AXES.map((_, idx) => getPoint(idx, lv).map((n) => n.toFixed(1)).join(',')).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="var(--border-hairline)" stroke-width="1" />`;
    })
    .join('');

  const axisLines = RADAR_AXES.map((axis, idx) => {
    const [x, y] = getPoint(idx, 100);
    const [lx, ly] = getPoint(idx, 122);
    return `
      <line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--border-hairline)" stroke-width="1" />
      <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="var(--text-secondary)" font-size="11" font-family="var(--font-sans)">
        ${escapeHtml(axis.label)}
      </text>
    `;
  }).join('');

  const polygonFor = (tank, stroke, fill) => {
    const pts = RADAR_AXES.map((axis, idx) =>
      getPoint(idx, tank.scores[axis.key]).map((n) => n.toFixed(1)).join(',')
    ).join(' ');
    return `<polygon points="${pts}" fill="${fill}" stroke="${stroke}" stroke-width="2.2" />`;
  };

  const polyA = polygonFor(tankA, 'var(--accent-primary)', 'rgba(140, 59, 30, 0.20)');
  const polyB = tankB
    ? polygonFor(tankB, 'var(--accent-secondary)', 'rgba(43, 70, 60, 0.18)')
    : '';

  return `
    <svg viewBox="0 0 ${size} ${size}" width="320" height="320" role="img" aria-label="主力戰車五軸戰力雷達圖">
      ${gridPolygons}
      ${axisLines}
      ${polyA}
      ${polyB}
    </svg>
  `;
}

// 渲染雙車比較工作台
function renderCompareWorkbench() {
  const selectA = document.getElementById('compareSelectA');
  const selectB = document.getElementById('compareSelectB');
  const radarContainer = document.getElementById('compareRadarContainer');
  const legendContainer = document.getElementById('compareLegend');
  const headA = document.getElementById('compareColHeadA');
  const headB = document.getElementById('compareColHeadB');
  const tbody = document.getElementById('compareTableBody');
  const countLabel = document.getElementById('compareCountLabel');

  if (!selectA || !selectB || !radarContainer || !legendContainer || !headA || !headB || !tbody) {
    return;
  }

  const tankA = TANKS.find((t) => t.id === state.compareIds[0]) || TANKS[0];
  const tankB = TANKS.find((t) => t.id === state.compareIds[1]) || TANKS[1];

  const optionsHtml = (selectedId) =>
    TANKS.map(
      (t) =>
        `<option value="${escapeHtml(t.id)}" ${t.id === selectedId ? 'selected' : ''}>${escapeHtml(t.country)} · ${escapeHtml(t.name)}</option>`
    ).join('');

  selectA.innerHTML = optionsHtml(tankA.id);
  selectB.innerHTML = optionsHtml(tankB.id);

  if (countLabel) {
    countLabel.textContent = String(state.compareIds.length);
  }

  radarContainer.innerHTML = buildRadarSvg(tankA, tankB);
  legendContainer.innerHTML = `
    <span class="legend-item">
      <span class="legend-swatch" style="background-color: var(--accent-primary);"></span>
      <span>${escapeHtml(tankA.country)} · ${escapeHtml(tankA.name)}</span>
    </span>
    <span class="legend-item">
      <span class="legend-swatch" style="background-color: var(--accent-secondary);"></span>
      <span>${escapeHtml(tankB.country)} · ${escapeHtml(tankB.name)}</span>
    </span>
  `;

  headA.textContent = `${tankA.country} · ${tankA.name}`;
  headB.textContent = `${tankB.country} · ${tankB.name}`;

  const compareRows = [
    {
      label: '服役年份',
      valA: `${tankA.year} 年`,
      valB: `${tankB.year} 年`,
      numA: tankA.year,
      numB: tankB.year,
      higherWins: true
    },
    {
      label: '戰鬥全重',
      valA: `${tankA.weightTons.toFixed(1)} 公噸`,
      valB: `${tankB.weightTons.toFixed(1)} 公噸`,
      numA: null,
      numB: null
    },
    {
      label: '引擎輸出功率',
      valA: `${tankA.powerHp.toLocaleString('en-US')} hp`,
      valB: `${tankB.powerHp.toLocaleString('en-US')} hp`,
      numA: tankA.powerHp,
      numB: tankB.powerHp,
      higherWins: true
    },
    {
      label: '推重比',
      valA: `${tankA.powerToWeight.toFixed(1)} hp/t`,
      valB: `${tankB.powerToWeight.toFixed(1)} hp/t`,
      numA: tankA.powerToWeight,
      numB: tankB.powerToWeight,
      higherWins: true
    },
    {
      label: '最大公路時速',
      valA: `${tankA.maxSpeedKmh} km/h`,
      valB: `${tankB.maxSpeedKmh} km/h`,
      numA: tankA.maxSpeedKmh,
      numB: tankB.maxSpeedKmh,
      higherWins: true
    },
    {
      label: '作戰行程',
      valA: `${tankA.rangeKm} km`,
      valB: `${tankB.rangeKm} km`,
      numA: tankA.rangeKm,
      numB: tankB.rangeKm,
      higherWins: true
    },
    {
      label: '主砲規格',
      valA: tankA.mainGun,
      valB: tankB.mainGun,
      numA: null,
      numB: null
    },
    {
      label: '裝彈機構 / 乘員',
      valA: `${tankA.autoloader}（${tankA.crew} 人）`,
      valB: `${tankB.autoloader}（${tankB.crew} 人）`,
      numA: null,
      numB: null
    },
    {
      label: '複合 / 反應裝甲',
      valA: tankA.armor,
      valB: tankB.armor,
      numA: null,
      numB: null
    },
    {
      label: '主動防禦系統 (APS)',
      valA: tankA.aps,
      valB: tankB.aps,
      numA: null,
      numB: null
    }
  ];

  tbody.innerHTML = compareRows
    .map((row) => {
      let winA = false;
      let winB = false;
      if (typeof row.numA === 'number' && typeof row.numB === 'number' && row.numA !== row.numB) {
        winA = row.higherWins ? row.numA > row.numB : row.numA < row.numB;
        winB = !winA;
      }

      return `
        <tr>
          <th scope="row">${escapeHtml(row.label)}</th>
          <td class="${winA ? 'spec-win' : ''} tabular-nums">
            ${escapeHtml(row.valA)}${winA ? ' ▲ 較高' : ''}
          </td>
          <td class="${winB ? 'spec-win' : ''} tabular-nums">
            ${escapeHtml(row.valB)}${winB ? ' ▲ 較高' : ''}
          </td>
        </tr>
      `;
    })
    .join('');
}

// 開啟單一機體詳細檔案視窗
function openTankDetail(tankId, updateHash = true) {
  const tank = TANKS.find((t) => t.id === tankId);
  const backdrop = document.getElementById('tankDetailModal');
  const accessionEl = document.getElementById('modalAccession');
  const bodyEl = document.getElementById('modalBody');
  if (!tank || !backdrop || !accessionEl || !bodyEl) {
    return;
  }

  state.activeTankId = tank.id;
  accessionEl.textContent = `${tank.accession} · ${tank.country} · ${REGION_LABELS[tank.region] || ''}`;

  const specs = [
    ['製造廠商', tank.manufacturer],
    ['服役年份', `${tank.year} 年`],
    ['車組編制', `${tank.crew} 名乘員`],
    ['戰鬥全重', `${tank.weightTons.toFixed(1)} 公噸`],
    ['車體尺寸', tank.dimensions],
    ['主砲系統', tank.mainGun],
    ['裝填方式', tank.autoloader],
    ['輔助武裝', tank.secondaryArmament],
    ['動力系統', `${tank.engine} (${tank.powerHp.toLocaleString('en-US')} hp)`],
    ['推重比 / 極速', `${tank.powerToWeight.toFixed(1)} hp/t · ${tank.maxSpeedKmh} km/h`],
    ['最大作戰行程', `${tank.rangeKm} km`],
    ['裝甲與主動防禦', `${tank.armor}；${tank.aps}`]
  ];

  bodyEl.innerHTML = `
    <div class="modal-hero-grid">
      <div>
        ${renderTankMedia(tank)}
        <p class="tank-meta-line" style="margin-top: 10px;">
          <span>${escapeHtml(tank.imageCaption)}</span>
        </p>
      </div>
      <div>
        <h2 class="modal-title" id="modalTankTitle">${escapeHtml(tank.name)}</h2>
        <p class="modal-eng-name">${escapeHtml(tank.englishName)}</p>
        <p class="modal-description">${escapeHtml(tank.summary)}</p>
        <ul class="modal-highlights">
          ${tank.highlights.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
        </ul>
      </div>
    </div>

    <div class="modal-spec-section">
      <div>
        <h3 class="panel-subtitle">詳細技術規格檔案</h3>
        <dl class="accession-dl">
          ${specs
            .map(
              ([label, val]) => `
                <div class="accession-row">
                  <dt>${escapeHtml(label)}</dt>
                  <dd>${escapeHtml(val)}</dd>
                </div>
              `
            )
            .join('')}
        </dl>
      </div>
      <div>
        <h3 class="panel-subtitle">單車五軸戰力指標</h3>
        <div class="radar-svg-wrap">
          ${buildRadarSvg(tank, null)}
        </div>
      </div>
    </div>
  `;

  backdrop.hidden = false;
  document.body.style.overflow = 'hidden';

  if (updateHash) {
    history.replaceState(null, '', `#tank/${tank.id}`);
  }
}

function closeTankDetail(clearHash = true) {
  const backdrop = document.getElementById('tankDetailModal');
  if (!backdrop || backdrop.hidden) {
    return;
  }
  backdrop.hidden = true;
  document.body.style.overflow = '';
  state.activeTankId = null;

  if (clearHash && window.location.hash.startsWith('#tank/')) {
    history.replaceState(null, '', '#overview');
  }
}

function navigateDetailModal(step) {
  if (!state.activeTankId) {
    return;
  }
  const idx = TANKS.findIndex((t) => t.id === state.activeTankId);
  if (idx === -1) {
    return;
  }
  const nextIdx = (idx + step + TANKS.length) % TANKS.length;
  openTankDetail(TANKS[nextIdx].id);
}

// 切換對比名單（維持 2 輛對比車）
function toggleCompareTank(tankId) {
  if (state.compareIds.includes(tankId)) {
    return;
  }
  state.compareIds = [state.compareIds[1], tankId];
  renderTankGrid();
  renderCompareWorkbench();
}

// 深淺主題切換
function applyTheme(theme) {
  state.theme = theme;
  const root = document.documentElement;
  const btn = document.getElementById('themeToggleBtn');
  if (theme === 'dark') {
    root.classList.add('dark');
    if (btn) {
      btn.textContent = '切換淺色檢視';
      btn.setAttribute('aria-pressed', 'true');
    }
  } else {
    root.classList.remove('dark');
    if (btn) {
      btn.textContent = '切換深色檢視';
      btn.setAttribute('aria-pressed', 'false');
    }
  }
  try {
    localStorage.setItem('mbt_archive_theme', theme);
  } catch {
    // 無痕或受限環境略過儲存
  }
}

// 同步網址 Hash 至 SPA 狀態
function syncFromHash() {
  const hash = window.location.hash;
  if (hash.startsWith('#tank/')) {
    const id = hash.slice('#tank/'.length);
    if (TANKS.some((t) => t.id === id)) {
      openTankDetail(id, false);
    }
  } else {
    closeTankDetail(false);
  }
}

// 綁定所有互動事件
function bindEvents() {
  // 地區篩選頁籤
  document.querySelectorAll('.filter-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      state.region = tab.getAttribute('data-region') || 'all';
      document.querySelectorAll('.filter-tab').forEach((btn) => {
        btn.classList.toggle('is-active', btn === tab);
      });
      renderTankGrid();
    });
  });

  // 世代與排序下拉選單
  const eraFilter = document.getElementById('eraFilter');
  if (eraFilter) {
    eraFilter.addEventListener('change', (e) => {
      state.era = e.target.value;
      renderTankGrid();
    });
  }

  const sortSelect = document.getElementById('sortSelect');
  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      state.sort = e.target.value;
      renderTankGrid();
    });
  }

  // 關鍵字搜尋
  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  if (searchInput && clearSearchBtn) {
    searchInput.addEventListener('input', (e) => {
      state.query = e.target.value;
      clearSearchBtn.hidden = state.query.length === 0;
      renderTankGrid();
    });

    clearSearchBtn.addEventListener('click', () => {
      state.query = '';
      searchInput.value = '';
      clearSearchBtn.hidden = true;
      renderTankGrid();
      searchInput.focus();
    });
  }

  // 重設篩選條件
  const resetBtn = document.getElementById('resetFiltersBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      state.region = 'all';
      state.era = 'all';
      state.sort = 'default';
      state.query = '';
      document.querySelectorAll('.filter-tab').forEach((btn) => {
        btn.classList.toggle('is-active', btn.getAttribute('data-region') === 'all');
      });
      if (eraFilter) eraFilter.value = 'all';
      if (sortSelect) sortSelect.value = 'default';
      if (searchInput) searchInput.value = '';
      if (clearSearchBtn) clearSearchBtn.hidden = true;
      renderTankGrid();
    });
  }

  // 卡片網格事件委派
  const tankGrid = document.getElementById('tankGrid');
  if (tankGrid) {
    tankGrid.addEventListener('click', (e) => {
      const target = e.target.closest('button[data-action]');
      if (!target) {
        return;
      }
      const action = target.getAttribute('data-action');
      const id = target.getAttribute('data-id');
      if (!id) {
        return;
      }
      if (action === 'open-detail') {
        openTankDetail(id);
      } else if (action === 'toggle-compare') {
        toggleCompareTank(id);
      }
    });
  }

  // 戰術流派快速跳轉按鈕
  document.querySelectorAll('[data-jump-region]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetRegion = btn.getAttribute('data-jump-region') || 'all';
      state.region = targetRegion;
      document.querySelectorAll('.filter-tab').forEach((tab) => {
        tab.classList.toggle('is-active', tab.getAttribute('data-region') === targetRegion);
      });
      renderTankGrid();
      const toolbar = document.getElementById('catalog-toolbar');
      if (toolbar) {
        toolbar.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  // 比較工作台下拉選單
  const selectA = document.getElementById('compareSelectA');
  const selectB = document.getElementById('compareSelectB');
  if (selectA) {
    selectA.addEventListener('change', (e) => {
      state.compareIds = [e.target.value, state.compareIds[1]];
      renderTankGrid();
      renderCompareWorkbench();
    });
  }
  if (selectB) {
    selectB.addEventListener('change', (e) => {
      state.compareIds = [state.compareIds[0], e.target.value];
      renderTankGrid();
      renderCompareWorkbench();
    });
  }

  // 頂部 CTA 捲動至對比區
  const headerCompareBtn = document.getElementById('headerCompareBtn');
  if (headerCompareBtn) {
    headerCompareBtn.addEventListener('click', () => {
      const compareSection = document.getElementById('compare');
      if (compareSection) {
        compareSection.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }

  // 主題切換
  const themeBtn = document.getElementById('themeToggleBtn');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });
  }

  // 詳情視窗控制
  const modalBackdrop = document.getElementById('tankDetailModal');
  const closeBtn = document.getElementById('modalCloseBtn');
  const prevBtn = document.getElementById('modalPrevBtn');
  const nextBtn = document.getElementById('modalNextBtn');

  if (closeBtn) closeBtn.addEventListener('click', () => closeTankDetail());
  if (prevBtn) prevBtn.addEventListener('click', () => navigateDetailModal(-1));
  if (nextBtn) nextBtn.addEventListener('click', () => navigateDetailModal(1));

  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) {
        closeTankDetail();
      }
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeTankDetail();
    }
  });

  window.addEventListener('hashchange', syncFromHash);
}

// 初始化 SPA
function init() {
  let savedTheme = 'light';
  try {
    const stored = localStorage.getItem('mbt_archive_theme');
    if (stored === 'dark' || stored === 'light') {
      savedTheme = stored;
    }
  } catch {
    savedTheme = 'light';
  }
  applyTheme(savedTheme);
  bindEvents();
  renderTankGrid();
  renderCompareWorkbench();
  syncFromHash();
}

init();
