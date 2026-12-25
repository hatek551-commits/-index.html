let state = {
  money: 50000,
  rep: 0,
  market: [],
  garage: [],
  filter: 'all',
  soldCount: 0,
  totalProfit: 0,
  boxesOpened: 0,
  tunedCount: 0,
  usedPromos: [],
  achievements: [],
  nextRefresh: Date.now() + 300000,
  skills: {
    slots: 1,
    inspect: 0,
    speech: 0
  }
};

let haggleState = null;

function save() {
  localStorage.setItem('perekup_v3_save', JSON.stringify(state));
}

function load() {
  const raw = localStorage.getItem('perekup_v3_save');
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      state = {
        ...state,
        ...parsed,
        skills: { ...state.skills, ...(parsed.skills || {}) }
      };
    } catch (e) {}
  }
  if (!state.market || state.market.length === 0 || Date.now() >= state.nextRefresh) {
    generateMarket();
  }
  renderAll();
  startMarketTimer();
}

function fmt(num) {
  return Math.round(num).toLocaleString('ru-RU') + ' ₽';
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(window._t);
  window._t = setTimeout(() => el.classList.remove('show'), 2500);
}

// Таймер обновления рынка каждые 5 минут (300 000 мс)
function startMarketTimer() {
  setInterval(() => {
    const left = state.nextRefresh - Date.now();
    if (left <= 0) {
      generateMarket();
      renderAll();
      showToast('🔄 Рынок обновился: завезли свежие лоты!');
    } else {
      const mins = String(Math.floor(left / 60000)).padStart(2, '0');
      const secs = String(Math.floor((left % 60000) / 1000)).padStart(2, '0');
      const badge = document.getElementById('market-timer');
      if (badge) badge.textContent = `⏳ ${mins}:${secs}`;
    }
  }, 1000);
}

function createItemInstance(tpl, fromBox = false) {
  const shuffled = [...tpl.defects].sort(() => 0.5 - Math.random());
  const count = fromBox ? (Math.random() < 0.35 ? 0 : 1 + Math.floor(Math.random() * 2)) : (1 + Math.floor(Math.random() * 3));
  const activeDefects = shuffled.slice(0, count).map((name, idx) => ({
    name,
    hidden: !fromBox && idx === count - 1 && count > 1 && Math.random() < 0.55,
    fixCost: Math.round(tpl.basePrice * (0.05 + Math.random() * 0.07))
  }));

  const cond = count === 0 ? 100 : Math.max(25, 95 - activeDefects.length * 20 - Math.floor(Math.random() * 10));
  const discount = (100 - cond) / 100 * 0.65 + (Math.random() * 0.14 - 0.05);
  const askPrice = Math.max(1500, Math.round(tpl.basePrice * (1 - discount)));

  return {
    id: Date.now() + Math.random(),
    type: tpl.type,
    icon: tpl.icon,
    name: tpl.name,
    basePrice: tpl.basePrice,
    rare: tpl.rare,
    askPrice,
    buyPrice: 0,
    cond,
    cleaned: count === 0,
    tuned: false,
    defects: activeDefects
  };
}

function generateMarket() {
  const list = [];
  for (let i = 0; i < 7; i++) {
    const pool = ITEMS_DB.filter(x => !x.rare || Math.random() < 0.25);
    const tpl = pool[Math.floor(Math.random() * pool.length)];
    list.push(createItemInstance(tpl, false));
  }
  state.market = list;
  state.nextRefresh = Date.now() + 300000;
  save();
}

function refreshMarket(paid) {
  if (paid) {
    if (state.money < 500) {
      playSound('fail');
      return showToast('❌ Нужно 500 ₽ для обновления!');
    }
    state.money -= 500;
  }
  playSound('click');
  generateMarket();
  renderAll();
  if (paid) showToast('🔄 Объявления обновлены!');
}

function setFilter(f) {
  playSound('click');
  state.filter = f;
  ['all', 'tech', 'auto'].forEach(k => {
    const btn = document.getElementById('filter-' + k);
    if (btn) btn.className = (k === f) ? 'btn btn-orange' : 'btn';
  });
  renderMarket();
}

function getMaxSlots() {
  return 1 + state.skills.slots;
}

// Покупка с рынка
function buyItem(id, customPrice = null) {
  const idx = state.market.findIndex(x => x.id === id);
  if (idx === -1) return;
  const item = state.market[idx];
  const finalPrice = customPrice !== null ? customPrice : item.askPrice;

  if (state.garage.length >= getMaxSlots()) {
    playSound('fail');
    return showToast('⚠️ Нет места в гараже!');
  }
  if (state.money < finalPrice) {
    playSound('fail');
    return showToast('❌ Не хватает денег!');
  }

  state.money -= finalPrice;
  item.buyPrice = finalPrice;

  let foundHidden = 0;
  item.defects.forEach(d => {
    if (d.hidden) {
      d.hidden = false;
      foundHidden++;
    }
  });

  state.garage.push(item);
  state.market.splice(idx, 1);
  if (state.market.length < 3) generateMarket();

  playSound('buy');
  save();
  renderAll();

  if (foundHidden > 0) {
    showToast(`😱 Сюрприз! Скрытый дефект (${foundHidden} шт.)`);
  } else {
    showToast(`✅ Куплено за ${fmt(finalPrice)}`);
  }
}

// Открытие таможенного контейнера
function openContainer(boxId) {
  const box = CONTAINERS_DB.find(b => b.id === boxId);
  if (!box) return;

  if (state.garage.length >= getMaxSlots()) {
    playSound('fail');
    return showToast('⚠️ Освободи место в гараже!');
  }
  if (state.money < box.cost) {
    playSound('fail');
    return showToast('❌ Не хватает денег на контейнер!');
  }

  state.money -= box.cost;
  state.boxesOpened++;

  let pool = ITEMS_DB;
  if (box.onlyRare) {
    pool = ITEMS_DB.filter(x => x.rare);
  } else if (box.type) {
    pool = ITEMS_DB.filter(x => x.type === box.type && !x.rare);
  }

  const tpl = pool[Math.floor(Math.random() * pool.length)];
  const loot = createItemInstance(tpl, true);
  loot.buyPrice = box.cost;
  state.garage.push(loot);

  playSound('box');
  checkAchievements();
  save();
  renderAll();

  const lootDiv = document.getElementById('container-loot');
  if (lootDiv) {
    lootDiv.innerHTML = `
      <div class="card ${loot.rare ? 'rare-card' : ''}">
        <div class="item-title">🎉 Внутри оказалось: ${loot.icon} ${loot.name}</div>
        <div class="muted-text">Рыночная цена целого: <b>${fmt(loot.basePrice)}</b> • Состояние: <b>${loot.cond}%</b></div>
      </div>
    `;
  }
  showToast(`🚢 Выпало: ${loot.name}!`);
}

// Мойка / чистка
function cleanItem(id) {
  const item = state.garage.find(x => x.id === id);
  if (!item || item.cleaned) return;
  const cost = Math.max(300, Math.round(item.basePrice * 0.015));
  if (state.money < cost) {
    playSound('fail');
    return showToast('❌ Не хватает денег!');
  }

  state.money -= cost;
  item.buyPrice += cost;
  item.cleaned = true;
  item.cond = Math.min(100, item.cond + 10);
  playSound('fix');
  save();
  renderAll();
  showToast('✨ Товарный вид наведён! (+10%)');
}

// Тюнинг / Апгрейд
function tuneItem(id) {
  const item = state.garage.find(x => x.id === id);
  if (!item || item.tuned) return;
  if (item.cond < 80) {
    playSound('fail');
    return showToast('⚠️ Сначала почини товар минимум до 80%!');
  }
  const cost = Math.max(1500, Math.round(item.basePrice * 0.08));
  if (state.money < cost) {
    playSound('fail');
    return showToast('❌ Не хватает денег на апгрейд!');
  }

  state.money -= cost;
  item.buyPrice += cost;
  item.tuned = true;
  state.tunedCount++;
  playSound('tune');
  checkAchievements();
  save();
  renderAll();
  showToast(item.type === 'auto' ? '🔥 Стейдж-тюнинг установлен! (+22% к цене)' : '⚡ Прокачка комплектации выполнена! (+22% к цене)');
}

// Починка дефекта
function fixDefect(itemId, defIdx) {
  const item = state.garage.find(x => x.id === itemId);
  if (!item) return;
  const def = item.defects[defIdx];
  if (!def) return;

  if (state.money < def.fixCost) {
    playSound('fail');
    return showToast('❌ Не хватает денег на ремонт!');
  }

  state.money -= def.fixCost;
  item.buyPrice += def.fixCost;
  item.defects.splice(defIdx, 1);
  item.cond = Math.min(100, item.cond + 22);
  if (item.defects.length === 0 && item.cleaned) item.cond = 100;

  playSound('fix');
  save();
  renderAll();
  showToast(`🔧 Устранено: ${def.name}`);
}

// Расчёт цены продажи
function calcSellPrice(item) {
  const condFactor = 0.45 + (item.cond / 100) * 0.65;
  const skillBonus = 1 + state.skills.speech * 0.04;
  const cleanBonus = item.cleaned ? 1.05 : 1.0;
  const tuneBonus = item.tuned ? 1.22 : 1.0;
  const rareBonus = item.rare ? 1.08 : 1.0;
  return Math.round(item.basePrice * condFactor * skillBonus * cleanBonus * tuneBonus * rareBonus);
}

// Быстрая продажа или через торг
function sellItem(id, customPrice = null) {
  const idx = state.garage.findIndex(x => x.id === id);
  if (idx === -1) return;
  const item = state.garage[idx];

  const sellPrice = customPrice !== null ? customPrice : calcSellPrice(item);
  const profit = sellPrice - item.buyPrice;

  state.money += sellPrice;
  state.soldCount += 1;
  state.totalProfit += profit;
  state.rep += profit > 0 ? Math.max(1, Math.round(profit / 2000)) : 0;

  state.garage.splice(idx, 1);
  playSound('sell');
  checkAchievements();
  save();
  renderAll();

  if (profit >= 0) {
    showToast(`💰 Продано за ${fmt(sellPrice)}! Плюс: +${fmt(profit)}`);
  } else {
    showToast(`📉 Продано в минус: ${fmt(profit)}`);
  }
}

// Скупщик (мгновенный слив за 75% от текущей оценки)
function quickScrap(id) {
  const item = state.garage.find(x => x.id === id);
  if (!item) return;
  const scrapPrice = Math.round(calcSellPrice(item) * 0.75);
  sellItem(id, scrapPrice);
}

// Система торга (покупка и продажа)
function openHaggle(mode, id) {
  playSound('click');
  const item = mode === 'buy'
    ? state.market.find(x => x.id === id)
    : state.garage.find(x => x.id === id);
  if (!item) return;

  const startPrice = mode === 'buy' ? item.askPrice : calcSellPrice(item);
  haggleState = {
    mode,
    id,
    item,
    currentPrice: startPrice,
    basePrice: startPrice,
    patience: 3
  };

  document.getElementById('haggle-modal').classList.add('open');
  renderHaggle('Ну давай пообщаемся. Какое твоё предложение?');
}

function closeHaggle() {
  document.getElementById('haggle-modal').classList.remove('open');
  haggleState = null;
}

function stepHaggle(pct) {
  if (!haggleState) return;
  const { mode, currentPrice, basePrice } = haggleState;
  const bonusChance = state.skills.speech * 0.05;
  const successChance = (pct <= 7 ? 0.72 : 0.45) + bonusChance;

  if (Math.random() < successChance) {
    playSound('click');
    if (mode === 'buy') {
      haggleState.currentPrice = Math.max(Math.round(basePrice * 0.65), Math.round(currentPrice * (1 - pct / 100)));
      renderHaggle(`Ладно, убедил! Скину немного. Новая цена: ${fmt(haggleState.currentPrice)}.`);
    } else {
      haggleState.currentPrice = Math.min(Math.round(basePrice * 1.4), Math.round(currentPrice * (1 + pct / 100)));
      renderHaggle(`Хорошо, вижу вещь стоящая! Готов забрать за ${fmt(haggleState.currentPrice)}.`);
    }
  } else {
    haggleState.patience--;
    if (haggleState.patience <= 0) {
      playSound('fail');
      if (mode === 'buy') {
        const idx = state.market.findIndex(x => x.id === haggleState.id);
        if (idx !== -1) state.market.splice(idx, 1);
        save();
        renderAll();
        closeHaggle();
        showToast('😡 Продавец психанул и снял объявление!');
      } else {
        closeHaggle();
        showToast('😡 Покупатель ушёл искать другой вариант!');
      }
      return;
    }
    playSound('fail');
    renderHaggle(mode === 'buy'
      ? 'Ты чё, смеёшься? За копейки не отдам! Ещё раз так загнёшь — разойдёмся.'
      : 'Дороговато просишь, брат. Давай ближе к делу!');
  }
}

function confirmHaggle() {
  if (!haggleState) return;
  const { mode, id, currentPrice } = haggleState;
  closeHaggle();
  if (mode === 'buy') {
    buyItem(id, currentPrice);
  } else {
    sellItem(id, currentPrice);
  }
}

function renderHaggle(msg) {
  if (!haggleState) return;
  const { mode, item, currentPrice, patience } = haggleState;
  document.getElementById('haggle-title').textContent = `🗣️ Торг: ${item.name}`;
  document.getElementById('haggle-role').textContent = mode === 'buy' ? 'Продавец' : 'Покупатель';
  document.getElementById('haggle-patience').textContent = '❤️'.repeat(patience) + '🖤'.repeat(3 - patience);
  document.getElementById('haggle-msg').textContent = msg;
  document.getElementById('haggle-price-label').textContent = mode === 'buy' ? 'Цена покупки:' : 'Предложение клиента:';
  document.getElementById('haggle-price').textContent = fmt(currentPrice);

  const actDiv = document.getElementById('haggle-actions');
  if (mode === 'buy') {
    actDiv.innerHTML = `
      <button class="btn btn-yellow" onclick="stepHaggle(6)">Сбить -6%</button>
      <button class="btn btn-orange" onclick="stepHaggle(13)">Жёстко -13%</button>
      <button class="btn btn-green full-w" onclick="confirmHaggle()">🤝 Забрать за ${fmt(currentPrice)}</button>
    `;
  } else {
    actDiv.innerHTML = `
      <button class="btn btn-yellow" onclick="stepHaggle(6)">Накинуть +6%</button>
      <button class="btn btn-orange" onclick="stepHaggle(13)">Убедить +13%</button>
      <button class="btn btn-green full-w" onclick="confirmHaggle()">💰 Продать за ${fmt(currentPrice)}</button>
    `;
  }
}

// Навыки
function upgradeSkill(key, cost, maxLvl) {
  if (state.skills[key] >= maxLvl) return;
  if (state.money < cost) {
    playSound('fail');
    return showToast('❌ Не хватает денег!');
  }
  state.money -= cost;
  state.skills[key]++;
  playSound('tune');
  save();
  renderAll();
  showToast('⭐ Навык прокачан!');
}

// Промокоды
function usePromo() {
  const input = document.getElementById('promo-input');
  if (!input) return;
  const code = input.value.trim().toUpperCase();
  if (!code) return;

  if (state.usedPromos.includes(code)) {
    playSound('fail');
    return showToast('⚠️ Этот промокод уже активирован!');
  }

  const promo = PROMOS_DB[code];
  if (!promo) {
    playSound('fail');
    return showToast('❌ Неверный промокод!');
  }

  state.usedPromos.push(code);
  state.money += promo.money;
  state.rep += promo.rep;
  input.value = '';
  playSound('ach');
  save();
  renderAll();
  showToast(`🎉 Код ${code}: ${promo.msg}`);
}

// Проверка достижений
function checkAchievements() {
  let unlockedNew = false;
  ACHIEVEMENTS_DB.forEach(a => {
    if (!state.achievements.includes(a.id) && a.check(state)) {
      state.achievements.push(a.id);
      state.money += 10000;
      unlockedNew = true;
      showToast(`🏆 Достижение: «${a.name}» (+10 000 ₽)`);
    }
  });
  if (unlockedNew) playSound('ach');
}

function getCondColor(c) {
  if (c >= 80) return 'var(--green)';
  if (c >= 50) return 'var(--yellow)';
  return 'var(--red)';
}

function renderMarket() {
  const container = document.getElementById('market-list');
  const filtered = state.market.filter(x => state.filter === 'all' || x.type === state.filter);

  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty">В этой категории пусто. Нажми обновить!</div>`;
    return;
  }

  container.innerHTML = filtered.map(item => {
    const canSeeHidden = state.skills.inspect >= 2;
    const tags = item.defects.map(d => {
      if (d.hidden && !canSeeHidden) {
        return `<span class="issue-tag issue-hidden">❓ Возможен скрытый дефект</span>`;
      }
      return `<span class="issue-tag">⚠️ ${d.name}</span>`;
    }).join('');

    return `
      <div class="card ${item.rare ? 'rare-card' : ''}">
        <div class="card-header">
          <div>
            <div class="item-title">${item.icon} ${item.name}</div>
            <span class="badge ${item.type === 'auto' ? 'badge-auto' : 'badge-tech'}">
              ${item.type === 'auto' ? 'Авто / Мото' : 'Электроника'}
            </span>
            ${item.rare ? '<span class="badge badge-rare">Редкий лот</span>' : ''}
          </div>
          <div style="text-align:right;">
            <div class="price-tag">${fmt(item.askPrice)}</div>
            <div class="market-est">Рынок: ~${fmt(item.basePrice)}</div>
          </div>
        </div>
        <div class="cond-wrap">
          <div class="cond-label"><span>Состояние</span><span>${item.cond}%</span></div>
          <div class="bar-bg"><div class="bar-fill" style="width:${item.cond}%; background:${getCondColor(item.cond)}"></div></div>
        </div>
        <div class="issues">${tags || '<span class="issue-tag issue-ok">Без видимых косяков</span>'}</div>
        <div class="actions">
          <button class="btn btn-orange" onclick="openHaggle('buy', ${item.id})">🗣️ Торговаться</button>
          <button class="btn btn-green" onclick="buyItem(${item.id})">Купить сразу</button>
        </div>
      </div>
    `;
  }).join('');
}

function renderContainers() {
  document.getElementById('ui-slots-cont').textContent = `Места: ${state.garage.length}/${getMaxSlots()}`;
  document.getElementById('containers-list').innerHTML = CONTAINERS_DB.map(box => `
    <div class="container-box ${box.styleClass}">
      <div class="container-inner">
        <div class="card-header">
          <div>
            <div class="item-title">📦 ${box.name}</div>
            <span class="badge ${box.onlyRare ? 'badge-rare' : 'badge-auto'}">${box.badge}</span>
          </div>
          <div class="price-tag">${fmt(box.cost)}</div>
        </div>
        <p class="muted-text" style="margin-bottom:10px;">${box.desc}</p>
        <button class="btn btn-orange full-w" onclick="openContainer('${box.id}')">🔓 Вскрыть за ${fmt(box.cost)}</button>
      </div>
    </div>
  `).join('');
}

function renderGarage() {
  const container = document.getElementById('garage-list');
  document.getElementById('ui-slots').textContent = `Места: ${state.garage.length}/${getMaxSlots()}`;
  document.getElementById('nav-count').textContent = state.garage.length;

  if (state.garage.length === 0) {
    container.innerHTML = `<div class="empty">Гараж пуст. Купи товар на рынке или вскрой контейнер!</div>`;
    return;
  }

  container.innerHTML = state.garage.map(item => {
    const sellPrice = calcSellPrice(item);
    const profit = sellPrice - item.buyPrice;
    const cleanCost = Math.max(300, Math.round(item.basePrice * 0.015));
    const tuneCost = Math.max(1500, Math.round(item.basePrice * 0.08));

    const defectButtons = item.defects.map((d, i) => `
      <button class="btn btn-yellow" onclick="fixDefect(${item.id}, ${i})">
        🔧 ${d.name} (${fmt(d.fixCost)})
      </button>
    `).join('');

    return `
      <div class="card ${item.rare ? 'rare-card' : ''}">
        <div class="card-header">
          <div>
            <div class="item-title">
              ${item.icon} ${item.name}
              ${item.tuned ? '<span class="badge badge-tuned">Тюнинг PRO</span>' : ''}
            </div>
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
          ${!item.cleaned ? `<button class="btn" onclick="cleanItem(${item.id})">🧼 Мойка / Чистка (${fmt(cleanCost)})</button>` : ''}
          ${!item.tuned ? `<button class="btn btn-blue" onclick="tuneItem(${item.id})">⚡ ${item.type === 'auto' ? 'Стейдж-тюнинг' : 'Апгрейд'} (${fmt(tuneCost)})</button>` : ''}
          ${defectButtons}
        </div>

        <div class="actions" style="margin-top:8px;">
          <button class="btn btn-orange" onclick="openHaggle('sell', ${item.id})">🗣️ Торг с клиентом</button>
          <button class="btn btn-green" onclick="sellItem(${item.id})">💰 Продать (${fmt(sellPrice)})</button>
        </div>
        <button class="btn full-w" style="margin-top:6px; font-size:11px;" onclick="quickScrap(${item.id})">
          ⚡ Быстрый слив скупщику за ${fmt(Math.round(sellPrice * 0.75))}
        </button>
      </div>
    `;
  }).join('');
}

function renderSkills() {
  const slotCost = state.skills.slots * 35000;
  const inspectCost = (state.skills.inspect + 1) * 25000;
  const speechCost = (state.skills.speech + 1) * 20000;

  document.getElementById('skills-list').innerHTML = `
    <div class="card">
      <div class="card-header">
        <div class="item-title">🏢 Расширение гаража</div>
        <span class="badge badge-auto">Ур. ${state.skills.slots}/7</span>
      </div>
      <p class="muted-text" style="margin-bottom:8px;">Добавляет места для авто и техники (Сейчас: ${getMaxSlots()} мест).</p>
      <button class="btn btn-orange full-w" ${state.skills.slots >= 7 ? 'disabled' : ''} onclick="upgradeSkill('slots', ${slotCost}, 7)">
        ${state.skills.slots >= 7 ? 'Максимум' : 'Улучшить за ' + fmt(slotCost)}
      </button>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="item-title">🔍 Толщиномер и сканер</div>
        <span class="badge badge-auto">Ур. ${state.skills.inspect}/2</span>
      </div>
      <p class="muted-text" style="margin-bottom:8px;">На 2 уровне заранее показывает все скрытые поломки на рынке.</p>
      <button class="btn btn-orange full-w" ${state.skills.inspect >= 2 ? 'disabled' : ''} onclick="upgradeSkill('inspect', ${inspectCost}, 2)">
        ${state.skills.inspect >= 2 ? 'Максимум' : 'Улучшить за ' + fmt(inspectCost)}
      </button>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="item-title">🗣️ Мастер торга</div>
        <span class="badge badge-auto">Ур. ${state.skills.speech}/5</span>
      </div>
      <p class="muted-text" style="margin-bottom:8px;">+4% к цене продажи и выше шанс успеха при торге.</p>
      <button class="btn btn-orange full-w" ${state.skills.speech >= 5 ? 'disabled' : ''} onclick="upgradeSkill('speech', ${speechCost}, 5)">
        ${state.skills.speech >= 5 ? 'Максимум' : 'Улучшить за ' + fmt(speechCost)}
      </button>
    </div>
  `;

  document.getElementById('ach-count').textContent = `${state.achievements.length}/${ACHIEVEMENTS_DB.length}`;
  document.getElementById('achievements-list').innerHTML = ACHIEVEMENTS_DB.map(a => {
    const done = state.achievements.includes(a.id);
    return `
      <div class="ach-item ${done ? 'done' : ''}">
        <div class="ach-name">${done ? '✅' : '🔒'} ${a.name}</div>
        <div class="ach-desc">${a.desc}</div>
      </div>
    `;
  }).join('');

  document.getElementById('ui-stats').innerHTML = `
    Продано лотов: <b>${state.soldCount}</b><br>
    Вскрыто контейнеров: <b>${state.boxesOpened}</b><br>
    Сделано тюнинга: <b>${state.tunedCount}</b><br>
    Чистая прибыль: <b>${fmt(state.totalProfit)}</b>
  `;
}

function renderAll() {
  document.getElementById('ui-money').textContent = fmt(state.money);
  document.getElementById('ui-rep').textContent = '⭐ ' + state.rep;
  renderMarket();
  renderContainers();
  renderGarage();
  renderSkills();
}

function switchTab(tab, btn) {
  playSound('click');
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('nav button').forEach(b => b.classList.remove('active'));
  document.getElementById('tab-' + tab).classList.add('active');
  btn.classList.add('active');
}

function resetGame() {
  if (confirm('Точно сбросить весь прогресс?')) {
    localStorage.removeItem('perekup_v3_save');
    location.reload();
  }
}

load();
