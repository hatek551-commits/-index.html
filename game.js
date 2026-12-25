// ==========================================
// ПЕРЕКУП PRO v4 — ИГРОВАЯ ЛОГИКА (ФИКС БОКСОВ И ГАРАЖА)
// ==========================================

const DEFAULT_STATE = {
  money: 50000,
  rep: 0,
  market: [],
  garage: [],
  filter: 'all',
  soldCount: 0,
  totalProfit: 0,
  boxesOpened: 0,
  unlockedAch: [],
  usedPromos: [],
  marketNextRefresh: Date.now() + 300000,
  skills: {
    slots: 1,
    inspect: 0,
    speech: 0
  }
};

let state = JSON.parse(JSON.stringify(DEFAULT_STATE));
let activeHaggle = null;

function save() {
  try {
    localStorage.setItem('perekup_v3_save', JSON.stringify(state));
  } catch (e) {}
}

function load() {
  try {
    const raw = localStorage.getItem('perekup_v3_save');
    if (raw) {
      const parsed = JSON.parse(raw);
      state = {
        ...DEFAULT_STATE,
        ...parsed,
        skills: { ...DEFAULT_STATE.skills, ...(parsed.skills || {}) },
        garage: Array.isArray(parsed.garage) ? parsed.garage : [],
        market: Array.isArray(parsed.market) ? parsed.market : [],
        unlockedAch: Array.isArray(parsed.unlockedAch) ? parsed.unlockedAch : [],
        usedPromos: Array.isArray(parsed.usedPromos) ? parsed.usedPromos : []
      };
    }
  } catch (e) {
    state = JSON.parse(JSON.stringify(DEFAULT_STATE));
  }

  if (!state.market || state.market.length === 0) {
    generateMarket();
  }
  if (!state.marketNextRefresh || state.marketNextRefresh < Date.now()) {
    state.marketNextRefresh = Date.now() + 300000;
  }

  renderAll();
  startTimers();
}

function fmt(num) {
  return Math.round(Number(num) || 0).toLocaleString('ru-RU') + ' ₽';
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function safeSound(name) {
  if (typeof playSound === 'function') {
    try { playSound(name); } catch (e) {}
  }
}

function getMaxSlots() {
  return 2 + (state.skills.slots || 1);
}

// Генерация одного лота на основе шаблона из ITEMS_DB
function createItemInstance(tpl, forceBroken = false) {
  const pool = Array.isArray(tpl.defects) && tpl.defects.length > 0 ? tpl.defects : ['Требуется ТО', 'Царапины'];
  const shuffled = [...pool].sort(() => 0.5 - Math.random());
  const count = forceBroken ? (2 + Math.floor(Math.random() * 2)) : (1 + Math.floor(Math.random() * 3));

  const activeDefects = shuffled.slice(0, Math.min(count, shuffled.length)).map((name, idx) => ({
    name,
    hidden: idx === count - 1 && count > 1 && Math.random() < 0.55,
    fixCost: Math.max(500, Math.round(tpl.basePrice * (0.05 + Math.random() * 0.07)))
  }));

  const cond = Math.max(20, 95 - activeDefects.length * 18 - Math.floor(Math.random() * 10));
  const discount = ((100 - cond) / 100) * 0.62 + (Math.random() * 0.1 - 0.03);
  const askPrice = Math.max(1000, Math.round(tpl.basePrice * (1 - discount)));

  return {
    id: Date.now() + Math.floor(Math.random() * 1000000),
    type: tpl.type || 'tech',
    icon: tpl.icon || '📦',
    name: tpl.name || 'Товар',
    basePrice: tpl.basePrice,
    askPrice,
    buyPrice: 0,
    cond,
    cleaned: false,
    tuned: false,
    defects: activeDefects
  };
}

// Генерация рынка
function generateMarket() {
  if (typeof ITEMS_DB === 'undefined' || !Array.isArray(ITEMS_DB) || ITEMS_DB.length === 0) return;

  // Подбор лотов с учётом баланса игрока, чтобы всегда были доступные варианты и дорогие цели
  const affordable = ITEMS_DB.filter(x => x.basePrice <= Math.max(state.money * 2.5, 120000));
  const sourcePool = affordable.length >= 4 ? affordable : ITEMS_DB;

  const list = [];
  for (let i = 0; i < 6; i++) {
    const useFullPool = i >= 4 && Math.random() < 0.4;
    const pool = useFullPool ? ITEMS_DB : sourcePool;
    const tpl = pool[Math.floor(Math.random() * pool.length)];
    list.push(createItemInstance(tpl, false));
  }
  state.market = list;
  state.marketNextRefresh = Date.now() + 300000;
  save();
}

function refreshMarket(paid) {
  if (paid) {
    if (state.money < 500) return showToast('❌ Нужно 500 ₽ для обновления!');
    state.money -= 500;
  }
  generateMarket();
  renderAll();
  if (paid) {
    safeSound('click');
    showToast('🔄 Объявления обновлены!');
  }
}

function setFilter(f) {
  state.filter = f;
  ['all', 'tech', 'auto'].forEach(k => {
    const btn = document.getElementById('filter-' + k);
    if (btn) btn.className = (k === f) ? 'btn' : 'btn btn-dark';
  });
  renderMarket();
}

// Покупка без торга
function buyDirect(id) {
  const idx = state.market.findIndex(x => x.id === id);
  if (idx === -1) return;
  const item = state.market[idx];

  if (state.garage.length >= getMaxSlots()) {
    return showToast('⚠️ Нет места в гараже! Продай товар или расширь склад.');
  }
  if (state.money < item.askPrice) {
    return showToast('❌ Недостаточно денег!');
  }

  completePurchase(idx, item.askPrice);
}

function completePurchase(marketIdx, finalPrice) {
  const item = state.market[marketIdx];
  state.money -= finalPrice;
  item.buyPrice = finalPrice;

  let hiddenCount = 0;
  item.defects.forEach(d => {
    if (d.hidden) {
      d.hidden = false;
      hiddenCount++;
    }
  });

  state.garage.push(item);
  state.market.splice(marketIdx, 1);
  if (state.market.length < 3) generateMarket();

  safeSound('buy');
  checkAchievements();
  save();
  renderAll();

  if (hiddenCount > 0) {
    showToast(`😱 Сюрприз! Вскрылся скрытый дефект (${hiddenCount} шт.)`);
  } else {
    showToast(`✅ Куплено за ${fmt(finalPrice)}: ${item.name}`);
  }
}

// Открытие контейнеров / боксов
function openBox(boxId) {
  if (typeof BOXES_DB === 'undefined') return;
  const box = BOXES_DB.find(b => b.id === boxId);
  if (!box) return;

  if (state.garage.length >= getMaxSlots()) {
    return showToast('⚠️ Освободи место в гараже перед вскрытием бокса!');
  }
  if (state.money < box.price) {
    return showToast('❌ Не хватает денег на этот бокс!');
  }

  state.money -= box.price;
  state.boxesOpened = (state.boxesOpened || 0) + 1;

  // Подбираем товары в диапазоне цены бокса
  let candidates = ITEMS_DB.filter(x => x.basePrice >= box.minBase && x.basePrice <= box.maxBase);
  if (candidates.length === 0) candidates = ITEMS_DB;

  const tpl = candidates[Math.floor(Math.random() * candidates.length)];
  const loot = createItemInstance(tpl, true);
  loot.buyPrice = box.price;
  loot.defects.forEach(d => { d.hidden = false; });

  state.garage.push(loot);
  safeSound('box');
  checkAchievements();
  save();
  renderAll();

  showToast(`📦 Из бокса выпало: ${loot.icon} ${loot.name}!`);
}

// Мойка и чистка
function cleanItem(id) {
  const item = state.garage.find(x => x.id === id);
  if (!item || item.cleaned) return;
  const cost = Math.max(300, Math.round(item.basePrice * 0.015));
  if (state.money < cost) return showToast('❌ Не хватает денег на мойку!');

  state.money -= cost;
  item.buyPrice += cost;
  item.cleaned = true;
  item.cond = Math.min(100, item.cond + 10);
  if (item.defects.length === 0 && item.tuned) item.cond = 100;

  safeSound('fix');
  save();
  renderAll();
  showToast('🧼 Товарный вид наведён! (+10% состояния)');
}

// Ремонт дефекта
function fixDefect(itemId, defIdx) {
  const item = state.garage.find(x => x.id === itemId);
  if (!item || !item.defects[defIdx]) return;
  const def = item.defects[defIdx];

  if (state.money < def.fixCost) return showToast('❌ Не хватает денег на ремонт!');

  state.money -= def.fixCost;
  item.buyPrice += def.fixCost;
  item.defects.splice(defIdx, 1);
  item.cond = Math.min(100, item.cond + 20);
  if (item.defects.length === 0 && item.cleaned) item.cond = 100;

  safeSound('fix');
  save();
  renderAll();
  showToast(`🔧 Исправлено: ${def.name}`);
}

// Тюнинг / апгрейд
function tuneItem(id) {
  const item = state.garage.find(x => x.id === id);
  if (!item || item.tuned) return;
  const cost = Math.max(1500, Math.round(item.basePrice * 0.12));
  if (state.money < cost) return showToast('❌ Не хватает денег на тюнинг!');

  state.money -= cost;
  item.buyPrice += cost;
  item.tuned = true;
  item.cond = 100;

  safeSound('tune');
  save();
  renderAll();
  showToast(item.type === 'auto' ? '⚡ Установлен Stage-тюнинг!' : '⚡ Сделан апгрейд комплекта!');
}

function calcSellPrice(item) {
  const condFactor = 0.45 + (item.cond / 100) * 0.65;
  const speechBonus = 1 + (state.skills.speech || 0) * 0.04;
  const cleanBonus = item.cleaned ? 1.05 : 1.0;
  const tuneBonus = item.tuned ? 1.25 : 1.0;
  return Math.round(item.basePrice * condFactor * speechBonus * cleanBonus * tuneBonus);
}

// Быстрая продажа
function sellDirect(id) {
  const idx = state.garage.findIndex(x => x.id === id);
  if (idx === -1) return;
  const item = state.garage[idx];
  completeSale(idx, calcSellPrice(item));
}

function completeSale(garageIdx, finalPrice) {
  const item = state.garage[garageIdx];
  const profit = finalPrice - item.buyPrice;

  state.money += finalPrice;
  state.soldCount = (state.soldCount || 0) + 1;
  state.totalProfit = (state.totalProfit || 0) + profit;
  if (profit > 0) {
    state.rep = (state.rep || 0) + Math.max(1, Math.round(profit / 2500));
  }

  state.garage.splice(garageIdx, 1);
  safeSound('sell');
  checkAchievements();
  save();
  renderAll();

  if (profit >= 0) {
    showToast(`💰 Продано за ${fmt(finalPrice)}! Плюс: +${fmt(profit)}`);
  } else {
    showToast(`📉 Продано в минус: ${fmt(profit)}`);
  }
}

// ==========================================
// МОДАЛКА ЖИВОГО ТОРГА
// ==========================================
function openHaggle(mode, id) {
  const item = mode === 'buy'
    ? state.market.find(x => x.id === id)
    : state.garage.find(x => x.id === id);
  if (!item) return;

  if (mode === 'buy' && state.garage.length >= getMaxSlots()) {
    return showToast('⚠️ Нет места в гараже!');
  }

  const startPrice = mode === 'buy' ? item.askPrice : calcSellPrice(item);
  activeHaggle = {
    mode,
    id,
    itemName: item.name,
    basePrice: startPrice,
    currentOffer: startPrice,
    patience: 100
  };

  renderHaggleModal();
  const modal = document.getElementById('haggle-modal');
  if (modal) modal.classList.add('open');
}

function closeHaggle() {
  activeHaggle = null;
  const modal = document.getElementById('haggle-modal');
  if (modal) modal.classList.remove('open');
}

function makeHaggleStep(percent) {
  if (!activeHaggle) return;
  const h = activeHaggle;

  // Риск срыва зависит от жадности шага и навыка убеждения
  const speechReduce = (state.skills.speech || 0) * 3;
  const anger = Math.max(12, Math.round(percent * 3.2 - speechReduce + Math.random() * 15));
  h.patience -= anger;

  if (h.patience <= 0) {
    safeSound('fail');
    if (h.mode === 'buy') {
      const idx = state.market.findIndex(x => x.id === h.id);
      if (idx !== -1) state.market.splice(idx, 1);
      if (state.market.length < 3) generateMarket();
      save();
      renderMarket();
      showToast('🤬 Продавец психанул и снял объявление!');
    } else {
      showToast('😤 Покупатель отказался от сделки и ушёл!');
    }
    closeHaggle();
    return;
  }

  safeSound('click');
  if (h.mode === 'buy') {
    h.currentOffer = Math.max(500, Math.round(h.currentOffer * (1 - percent / 100)));
  } else {
    h.currentOffer = Math.round(h.currentOffer * (1 + percent / 100));
  }
  renderHaggleModal();
}

function acceptHaggle() {
  if (!activeHaggle) return;
  const h = activeHaggle;

  if (h.mode === 'buy') {
    const idx = state.market.findIndex(x => x.id === h.id);
    if (idx === -1) return closeHaggle();
    if (state.money < h.currentOffer) {
      return showToast('❌ Не хватает денег для этой цены!');
    }
    closeHaggle();
    completePurchase(idx, h.currentOffer);
  } else {
    const idx = state.garage.findIndex(x => x.id === h.id);
    if (idx === -1) return closeHaggle();
    closeHaggle();
    completeSale(idx, h.currentOffer);
  }
}

function renderHaggleModal() {
  if (!activeHaggle) return;
  const h = activeHaggle;
  const titleEl = document.getElementById('haggle-title');
  const descEl = document.getElementById('haggle-desc');
  const priceEl = document.getElementById('haggle-price');
  const patBar = document.getElementById('haggle-patience');
  const btnsEl = document.getElementById('haggle-btns');

  if (titleEl) titleEl.textContent = h.mode === 'buy' ? `🗣️ Торг за покупку: ${h.itemName}` : `🗣️ Торг с покупателем: ${h.itemName}`;
  if (descEl) descEl.textContent = h.mode === 'buy'
    ? 'Попробуй сбить цену, но не разозли продавца!'
    : 'Попробуй накинуть цену, пока клиент не передумал!';
  if (priceEl) priceEl.textContent = fmt(h.currentOffer);
  if (patBar) {
    patBar.style.width = Math.max(0, h.patience) + '%';
    patBar.style.background = h.patience > 50 ? 'var(--green)' : (h.patience > 25 ? 'var(--yellow)' : 'var(--red)');
  }

  if (btnsEl) {
    const sign = h.mode === 'buy' ? '-' : '+';
    btnsEl.innerHTML = `
      <button class="btn btn-dark" onclick="makeHaggleStep(5)">Мягко (${sign}5%)</button>
      <button class="btn btn-yellow" onclick="makeHaggleStep(12)">Нагло (${sign}12%)</button>
      <button class="btn btn-red" onclick="makeHaggleStep(20)">Ва-банк (${sign}20%)</button>
    `;
  }
}

// ==========================================
// НАВЫКИ, ДОСТИЖЕНИЯ И ПРОМОКОДЫ
// ==========================================
function upgradeSkill(key, cost, maxLvl) {
  if ((state.skills[key] || 0) >= maxLvl) return;
  if (state.money < cost) return showToast('❌ Недостаточно денег!');
  state.money -= cost;
  state.skills[key] = (state.skills[key] || 0) + 1;
  safeSound('buy');
  save();
  renderAll();
  showToast('⭐ Навык прокачан!');
}

function checkAchievements() {
  if (typeof ACHIEVEMENTS_DB === 'undefined') return;
  ACHIEVEMENTS_DB.forEach(ach => {
    if (!state.unlockedAch.includes(ach.id) && ach.check(state)) {
      state.unlockedAch.push(ach.id);
      showToast(`🏆 Достижение: ${ach.title}!`);
    }
  });
}

function applyPromo() {
  const input = document.getElementById('promo-input');
  if (!input || typeof PROMO_CODES === 'undefined') return;
  const code = input.value.trim().toUpperCase();
  if (!code) return showToast('Введите промокод!');

  if (state.usedPromos.includes(code)) {
    return showToast('⚠️ Этот промокод уже активирован!');
  }

  const promo = PROMO_CODES[code];
  if (!promo) {
    safeSound('fail');
    return showToast('❌ Неверный промокод!');
  }

  state.usedPromos.push(code);
  state.money += promo.money || 0;
  state.rep += promo.rep || 0;
  input.value = '';

  safeSound('sell');
  checkAchievements();
  save();
  renderAll();
  showToast(promo.msg || '🎁 Промокод активирован!');
}

// ==========================================
// ОТРИСОВКА ВСЕХ ВКЛАДОК
// ==========================================
function getCondColor(c) {
  if (c >= 80) return 'var(--green)';
  if (c >= 50) return 'var(--yellow)';
  return 'var(--red)';
}

function renderMarket() {
  const container = document.getElementById('market-list');
  if (!container) return;

  const filtered = state.market.filter(x => state.filter === 'all' || x.type === state.filter);
  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty">В этой категории сейчас нет объявлений. Нажми «Обновить»!</div>`;
    return;
  }

  const canSeeHidden = (state.skills.inspect || 0) >= 2;

  container.innerHTML = filtered.map(item => {
    const tags = (item.defects || []).map(d => {
      if (d.hidden && !canSeeHidden) {
        return `<span class="issue-tag issue-hidden">❓ Возможен скрытый дефект</span>`;
      }
      return `<span class="issue-tag">⚠️ ${d.name}</span>`;
    }).join('');

    return `
      <div class="card">
        <div class="card-header">
          <div>
            <div class="item-title">${item.icon} ${item.name}</div>
            <span class="badge ${item.type === 'auto' ? 'badge-auto' : 'badge-tech'}">
              ${item.type === 'auto' ? 'Транспорт' : 'Электроника'}
            </span>
          </div>
          <div style="text-align:right;">
            <div class="price-tag">${fmt(item.askPrice)}</div>
            <div class="market-est">Рынок целого: ~${fmt(item.basePrice)}</div>
          </div>
        </div>
        <div class="cond-wrap">
          <div class="cond-label"><span>Состояние</span><span>${item.cond}%</span></div>
          <div class="bar-bg"><div class="bar-fill" style="width:${item.cond}%; background:${getCondColor(item.cond)}"></div></div>
        </div>
        <div class="issues">${tags || '<span class="issue-tag issue-ok">Без видимых дефектов</span>'}</div>
        <div class="actions">
          <button class="btn btn-green" onclick="buyDirect(${item.id})">Купить за ${fmt(item.askPrice)}</button>
          <button class="btn btn-yellow" onclick="openHaggle('buy', ${item.id})">🗣️ Торговаться</button>
        </div>
      </div>
    `;
  }).join('');
}

function renderBoxes() {
  const container = document.getElementById('boxes-list');
  if (!container) return;

  if (typeof BOXES_DB === 'undefined' || !Array.isArray(BOXES_DB)) {
    container.innerHTML = `<div class="empty">Ошибка загрузки списка боксов. Проверь файл data.js!</div>`;
    return;
  }

  container.innerHTML = BOXES_DB.map(box => `
    <div class="box-card ${box.style || 'box-blue'}">
      <div class="box-title">${box.name}</div>
      <div class="box-desc">${box.desc}</div>
      <div class="box-meta">Стоимость лота внутри: от ${fmt(box.minBase)} до ${fmt(box.maxBase)}</div>
      <button class="btn btn-green" style="width:100%; margin-top:10px;" onclick="openBox('${box.id}')">
        🔓 Вскрыть за ${fmt(box.price)}
      </button>
    </div>
  `).join('');
}

function renderGarage() {
  const container = document.getElementById('garage-list');
  if (!container) return;

  const slotsEl = document.getElementById('ui-slots');
  const navCountEl = document.getElementById('nav-count');
  if (slotsEl) slotsEl.textContent = `Места: ${state.garage.length}/${getMaxSlots()}`;
  if (navCountEl) navCountEl.textContent = state.garage.length;

  if (state.garage.length === 0) {
    container.innerHTML = `<div class="empty">Гараж пуст. Купи технику/тачку на рынке или вскрой контейнер во вкладке «Боксы»!</div>`;
    return;
  }

  container.innerHTML = state.garage.map(item => {
    const sellPrice = calcSellPrice(item);
    const profit = sellPrice - item.buyPrice;
    const cleanCost = Math.max(300, Math.round(item.basePrice * 0.015));
    const tuneCost = Math.max(1500, Math.round(item.basePrice * 0.12));

    const defectBtns = (item.defects || []).map((d, i) => `
      <button class="btn btn-yellow" onclick="fixDefect(${item.id}, ${i})">
        🔧 ${d.name} (${fmt(d.fixCost)})
      </button>
    `).join('');

    return `
      <div class="card">
        <div class="card-header">
          <div>
            <div class="item-title">${item.icon} ${item.name} ${item.tuned ? '⚡' : ''}</div>
            <div class="market-est">Вложено: ${fmt(item.buyPrice)}</div>
          </div>
          <div style="text-align:right;">
            <div class="price-tag">${fmt(sellPrice)}</div>
            <div class="market-est" style="color:${profit >= 0 ? 'var(--green)' : 'var(--red)'}">
              Окуп: ${profit >= 0 ? '+' : ''}${fmt(profit)}
            </div>
          </div>
        </div>

        <div class="cond-wrap">
          <div class="cond-label"><span>Состояние</span><span>${item.cond}%</span></div>
          <div class="bar-bg"><div class="bar-fill" style="width:${item.cond}%; background:${getCondColor(item.cond)}"></div></div>
        </div>

        <div class="actions">
          ${!item.cleaned ? `<button class="btn btn-dark" onclick="cleanItem(${item.id})">🧼 Мойка/Чистка (${fmt(cleanCost)})</button>` : ''}
          ${defectBtns}
          ${!item.tuned ? `<button class="btn" onclick="tuneItem(${item.id})">⚡ ${item.type === 'auto' ? 'Stage-тюнинг' : 'Апгрейд'} (${fmt(tuneCost)})</button>` : ''}
        </div>

        <div class="actions" style="margin-top:10px;">
          <button class="btn btn-green" onclick="sellDirect(${item.id})">💰 Продать за ${fmt(sellPrice)}</button>
          <button class="btn btn-yellow" onclick="openHaggle('sell', ${item.id})">🗣️ Набить цену</button>
        </div>
      </div>
    `;
  }).join('');
}

function renderSkillsAndAch() {
  const skillsEl = document.getElementById('skills-list');
  if (skillsEl) {
    const slotCost = (state.skills.slots || 1) * 35000;
    const inspectCost = ((state.skills.inspect || 0) + 1) * 25000;
    const speechCost = ((state.skills.speech || 0) + 1) * 20000;

    skillsEl.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="item-title">🏢 Расширение гаража</div>
          <span class="badge">Ур. ${state.skills.slots}/8</span>
        </div>
        <p style="font-size:13px; color:var(--muted); margin-bottom:10px;">Увеличивает вместимость склада и гаража (Сейчас: ${getMaxSlots()} мест).</p>
        <button class="btn" style="width:100%;" ${state.skills.slots >= 8 ? 'disabled' : ''} onclick="upgradeSkill('slots', ${slotCost}, 8)">
          ${state.skills.slots >= 8 ? 'Максимум' : 'Улучшить за ' + fmt(slotCost)}
        </button>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="item-title">🔍 Сканер и толщиномер</div>
          <span class="badge">Ур. ${state.skills.inspect}/2</span>
        </div>
        <p style="font-size:13px; color:var(--muted); margin-bottom:10px;">На 2 уровне заранее показывает все скрытые дефекты перед покупкой.</p>
        <button class="btn" style="width:100%;" ${state.skills.inspect >= 2 ? 'disabled' : ''} onclick="upgradeSkill('inspect', ${inspectCost}, 2)">
          ${state.skills.inspect >= 2 ? 'Максимум' : 'Улучшить за ' + fmt(inspectCost)}
        </button>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="item-title">🗣️ Мастер торга</div>
          <span class="badge">Ур. ${state.skills.speech}/5</span>
        </div>
        <p style="font-size:13px; color:var(--muted); margin-bottom:10px;">+4% к цене продажи за уровень и меньше шанс разозлить клиента при торге.</p>
        <button class="btn" style="width:100%;" ${state.skills.speech >= 5 ? 'disabled' : ''} onclick="upgradeSkill('speech', ${speechCost}, 5)">
          ${state.skills.speech >= 5 ? 'Максимум' : 'Улучшить за ' + fmt(speechCost)}
        </button>
      </div>
    `;
  }

  const achEl = document.getElementById('ach-list');
  if (achEl && typeof ACHIEVEMENTS_DB !== 'undefined') {
    achEl.innerHTML = ACHIEVEMENTS_DB.map(a => {
      const done = state.unlockedAch.includes(a.id);
      return `
        <div class="ach-item ${done ? 'unlocked' : ''}">
          <div class="ach-title">${done ? '🏆' : '🔒'} ${a.title}</div>
          <div class="ach-desc">${a.desc}</div>
        </div>
      `;
    }).join('');
  }

  const statsEl = document.getElementById('ui-stats');
  if (statsEl) {
    statsEl.innerHTML = `
      Продано товаров: <b>${state.soldCount || 0}</b><br>
      Вскрыто контейнеров: <b>${state.boxesOpened || 0}</b><br>
      Чистая прибыль: <b>${fmt(state.totalProfit || 0)}</b>
    `;
  }
}

function renderAll() {
  const moneyEl = document.getElementById('ui-money');
  const repEl = document.getElementById('ui-rep');
  if (moneyEl) moneyEl.textContent = fmt(state.money);
  if (repEl) repEl.textContent = '⭐ ' + (state.rep || 0);

  renderMarket();
  renderBoxes();
  renderGarage();
  renderSkillsAndAch();
}

function switchTab(tab, btn) {
  safeSound('click');
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('nav button').forEach(b => b.classList.remove('active'));
  const target = document.getElementById('tab-' + tab);
  if (target) target.classList.add('active');
  if (btn) btn.classList.add('active');
  renderAll();
}

function startTimers() {
  clearInterval(window._marketTimer);
  window._marketTimer = setInterval(() => {
    const left = Math.max(0, state.marketNextRefresh - Date.now());
    const timerEl = document.getElementById('market-timer');
    if (timerEl) {
      const m = String(Math.floor(left / 60000)).padStart(2, '0');
      const s = String(Math.floor((left % 60000) / 1000)).padStart(2, '0');
      timerEl.textContent = `${m}:${s}`;
    }
    if (left === 0) {
      generateMarket();
      renderMarket();
      showToast('🕒 Рынок автоматически обновился!');
    }
  }, 1000);
}

function resetGame() {
  if (confirm('Точно сбросить весь прогресс игры?')) {
    localStorage.removeItem('perekup_v3_save');
    location.reload();
  }
}

window.addEventListener('DOMContentLoaded', load);
