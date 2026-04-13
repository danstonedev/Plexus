import './styles.css';
import { puzzle } from './puzzleData.js';

const app = document.querySelector('#app');

const state = {
  placements: new Map(),
  originPositions: new Map(),
  activeId: null,
  activePointerId: null,
  lastFeedbackTimer: null,
};

app.innerHTML = `
  <main class="shell">
    <section class="hero">
      <div>
        <p class="eyebrow">PT Practice Puzzle</p>
        <h1>Brachial Plexus Builder</h1>
        <p class="lede">
          Drag each nerve or muscle tile onto the matching structure. Correct moves snap into place immediately,
          and misses bounce back so students can keep moving.
        </p>
      </div>
      <div class="hero-actions">
        <div class="status-card">
          <p class="status-label">Progress</p>
          <p class="status-value"><span id="placed-count">0</span> / ${puzzle.items.length}</p>
        </div>
        <div class="status-card">
          <p class="status-label">Mode</p>
          <p class="status-value" id="status-text">Practice</p>
        </div>
      </div>
    </section>

    <section class="game-layout">
      <section class="board-panel">
        <div class="board-toolbar">
          <div>
            <p class="panel-title">Place the labels</p>
            <p class="panel-copy">Drop tiles onto the board. Correct answers lock instantly.</p>
          </div>
          <div class="toolbar-actions">
            <button type="button" class="toolbar-button secondary" id="reset-button">Reset</button>
            <button type="button" class="toolbar-button" id="solve-button">Show Solved Board</button>
          </div>
        </div>

        <div class="board-wrap">
          <div class="feedback-banner" id="feedback-banner" aria-live="polite"></div>
          <div class="board-stage" id="board-stage">
            <img class="board-art" src="${puzzle.boardAsset}" alt="Brachial plexus board" />
            <div class="hotspot-layer" id="hotspot-layer"></div>
            <div class="placed-layer" id="placed-layer"></div>
          </div>
        </div>
      </section>

      <aside class="bank-panel">
        <div class="bank-header">
          <div>
            <p class="panel-title">Label Bank</p>
            <p class="panel-copy">Start here, then sort by category as needed.</p>
          </div>
          <label class="filter">
            <span>Filter</span>
            <select id="category-filter">
              <option value="all">All labels</option>
              ${puzzle.categories.map((category) => `<option value="${category.id}">${category.label}</option>`).join('')}
            </select>
          </label>
        </div>
        <div class="bank-scroll">
          <div class="tile-bank" id="tile-bank"></div>
        </div>
      </aside>
    </section>
  </main>
`;

const boardStage = document.querySelector('#board-stage');
const tileBank = document.querySelector('#tile-bank');
const placedLayer = document.querySelector('#placed-layer');
const hotspotLayer = document.querySelector('#hotspot-layer');
const placedCount = document.querySelector('#placed-count');
const statusText = document.querySelector('#status-text');
const feedbackBanner = document.querySelector('#feedback-banner');
const categoryFilter = document.querySelector('#category-filter');

function createHotspots() {
  hotspotLayer.innerHTML = puzzle.hotspots
    .map(
      (hotspot) => `
        <button
          class="hotspot"
          data-hotspot-id="${hotspot.id}"
          aria-label="${hotspot.label}"
          style="
            left:${hotspot.x}%;
            top:${hotspot.y}%;
            width:${hotspot.width}%;
            min-height:${hotspot.height}%;
          "
        ></button>
      `,
    )
    .join('');
}

function createTile(item) {
  const tile = document.createElement('button');
  tile.type = 'button';
  tile.className = 'label-tile';
  tile.dataset.itemId = item.id;
  tile.dataset.category = item.category;
  tile.innerHTML = `
    <span class="tile-title">${item.label}</span>
    <span class="tile-tag">${puzzle.categoryLookup[item.category]}</span>
  `;
  tile.addEventListener('pointerdown', onPointerDown);
  return tile;
}

function renderBank() {
  const filter = categoryFilter.value;
  const sorted = [...puzzle.items].sort((a, b) => a.label.localeCompare(b.label));
  tileBank.replaceChildren();

  sorted.forEach((item) => {
    if (state.placements.has(item.id)) return;
    if (filter !== 'all' && item.category !== filter) return;
    tileBank.append(createTile(item));
  });
}

function placeItem(itemId, hotspotId, options = { animate: true }) {
  const item = puzzle.itemLookup[itemId];
  const hotspot = puzzle.hotspotLookup[hotspotId];

  state.placements.set(itemId, hotspotId);

  const tile = document.createElement('div');
  tile.className = 'label-tile placed';
  tile.dataset.itemId = itemId;
  tile.innerHTML = `
    <span class="tile-title">${item.label}</span>
    <span class="tile-tag">${puzzle.categoryLookup[item.category]}</span>
  `;

  tile.style.left = `${hotspot.x}%`;
  tile.style.top = `${hotspot.y}%`;
  tile.style.width = `${hotspot.width}%`;
  tile.style.minHeight = `${hotspot.height}%`;

  if (!options.animate) {
    tile.classList.add('settled');
  }

  const existing = placedLayer.querySelector(`[data-item-id="${itemId}"]`);
  if (existing) existing.remove();
  placedLayer.append(tile);

  window.requestAnimationFrame(() => tile.classList.add('settled'));
  renderBank();
  updateStatus();
}

function resetBoard() {
  state.placements.clear();
  placedLayer.replaceChildren();
  renderBank();
  updateStatus();
  setFeedback('Board reset. Ready for another round.', 'neutral');
}

function solveBoard() {
  puzzle.items.forEach((item) => placeItem(item.id, item.hotspotId, { animate: false }));
  setFeedback('Solved board displayed. Use Reset to practice again.', 'neutral');
}

function updateStatus() {
  const placed = state.placements.size;
  placedCount.textContent = String(placed);
  const isComplete = placed === puzzle.items.length;
  statusText.textContent = isComplete ? 'Complete' : 'Practice';
  document.body.classList.toggle('is-complete', isComplete);

  if (isComplete) {
    setFeedback('Complete. Every structure is in the right place.', 'success');
  }
}

function setFeedback(message, tone) {
  feedbackBanner.textContent = message;
  feedbackBanner.dataset.tone = tone;
  feedbackBanner.classList.add('visible');
  clearTimeout(state.lastFeedbackTimer);
  state.lastFeedbackTimer = window.setTimeout(() => {
    feedbackBanner.classList.remove('visible');
  }, 1600);
}

function onPointerDown(event) {
  const tile = event.currentTarget;
  const itemId = tile.dataset.itemId;
  const stageRect = boardStage.getBoundingClientRect();
  const tileRect = tile.getBoundingClientRect();

  state.activeId = itemId;
  state.activePointerId = event.pointerId;
  state.originPositions.set(itemId, {
    parent: tile.parentElement.id,
    left: tile.offsetLeft,
    top: tile.offsetTop,
  });

  tile.classList.add('dragging');
  tile.style.position = 'fixed';
  tile.style.left = `${tileRect.left}px`;
  tile.style.top = `${tileRect.top}px`;
  tile.style.width = `${tileRect.width}px`;
  tile.style.zIndex = '40';
  tile.setPointerCapture(event.pointerId);

  const offsetX = event.clientX - tileRect.left;
  const offsetY = event.clientY - tileRect.top;

  function onPointerMove(moveEvent) {
    tile.style.left = `${moveEvent.clientX - offsetX}px`;
    tile.style.top = `${moveEvent.clientY - offsetY}px`;
  }

  function finishDrag(upEvent) {
    tile.releasePointerCapture(event.pointerId);
    tile.removeEventListener('pointermove', onPointerMove);
    tile.removeEventListener('pointerup', finishDrag);
    tile.removeEventListener('pointercancel', cancelDrag);

    const dropHotspot = getHotspotAtPoint(upEvent.clientX, upEvent.clientY);
    const item = puzzle.itemLookup[itemId];
    const tileWidthOnBoard = (tileRect.width / stageRect.width) * 100;
    const tileHeightOnBoard = (tileRect.height / stageRect.height) * 100;

    if (dropHotspot?.id === item.hotspotId) {
      placeItem(itemId, item.hotspotId);
      tile.remove();
      setFeedback(`${item.label} placed correctly.`, 'success');
    } else {
      tile.classList.add('incorrect');
      tile.classList.remove('dragging');
      const originalParent = document.querySelector(`#${state.originPositions.get(itemId)?.parent ?? 'tile-bank'}`);
      window.setTimeout(() => {
        tile.removeAttribute('style');
        tile.classList.remove('incorrect');
        if (originalParent?.id === 'tile-bank') {
          tileBank.append(tile);
        } else {
          tileBank.append(tile);
        }
      }, 220);

      setFeedback(`${item.label} doesn't belong there. Try another structure.`, 'error');
    }

    state.activeId = null;
    state.activePointerId = null;
  }

  function cancelDrag() {
    tile.removeEventListener('pointermove', onPointerMove);
    tile.removeEventListener('pointerup', finishDrag);
    tile.removeEventListener('pointercancel', cancelDrag);
    tile.removeAttribute('style');
    tile.classList.remove('dragging');
    tileBank.append(tile);
    state.activeId = null;
    state.activePointerId = null;
  }

  tile.addEventListener('pointermove', onPointerMove);
  tile.addEventListener('pointerup', finishDrag);
  tile.addEventListener('pointercancel', cancelDrag);
}

function getHotspotAtPoint(clientX, clientY) {
  const stageRect = boardStage.getBoundingClientRect();
  const x = ((clientX - stageRect.left) / stageRect.width) * 100;
  const y = ((clientY - stageRect.top) / stageRect.height) * 100;

  return puzzle.hotspots.find((hotspot) => {
    return x >= hotspot.x && x <= hotspot.x + hotspot.width && y >= hotspot.y && y <= hotspot.y + hotspot.height;
  });
}

document.querySelector('#reset-button').addEventListener('click', resetBoard);
document.querySelector('#solve-button').addEventListener('click', solveBoard);
categoryFilter.addEventListener('change', renderBank);

createHotspots();
renderBank();
updateStatus();
