const TRAVEL_CATS = [
  { name: '住宿', icon: '🏨' }, { name: '出行', icon: '🚃' },
  { name: '餐饮', icon: '🍱' }, { name: '门票', icon: '🎫' },
  { name: '购物', icon: '🛍️' }, { name: '其他', icon: '📦' }
];
const Travel = SpendexTravel;
const TRANSPORT_SUBCATEGORIES = ['城际交通', '当地交通'];
const UNSPECIFIED_TRANSPORT = '未细分';
const RECENT_TRIPS_KEY = 'travel_recent_trip_ids';
let selectedTravelCat = null;
let selectedTravelSubcategory = '';
let selectedTripId = null;
let travelStatusFilter = 'all';
let travelCategoryFilter = null;
let travelSubcategoryFilter = null;
const travelDrafts = new Map();
const travelEdits = new Map();

function getTrips() {
  try { return JSON.parse(localStorage.getItem('travel_trips') || '[]'); }
  catch { return []; }
}
function saveTrips(trips) {
  localStorage.setItem('travel_trips', JSON.stringify(trips));
  window.CloudSync?.changed();
}
function travelToday() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function preserveTravelDraft() {
  const amount = document.getElementById('travel-amount');
  if (!amount || !selectedTripId) return;
  const draft = {
    amount: amount.value, note: document.getElementById('travel-note').value,
    date: document.getElementById('travel-date').value,
    currency: document.getElementById('travel-currency').value,
    pending: document.getElementById('travel-pending-check').checked,
    ignored: document.getElementById('travel-ignored-check').checked,
    category: selectedTravelCat,
    subcategory: selectedTravelSubcategory
  };
  const edit = travelEdits.get(selectedTripId);
  if (edit) travelEdits.set(selectedTripId, { ...draft, id: edit.id });
  else if (draft.amount || draft.note || draft.pending || draft.ignored || draft.category || draft.date !== travelToday()) travelDrafts.set(selectedTripId, draft);
  else travelDrafts.delete(selectedTripId);
}
function refreshTravelAfterSync() {
  const focused = document.activeElement;
  const focusId = focused?.id?.startsWith('travel-') ? focused.id : null;
  const selection = focused?.type === 'text' ? [focused.selectionStart, focused.selectionEnd] : null;
  preserveTravelDraft();
  renderTravel();
  const replacement = focusId && document.getElementById(focusId);
  if (replacement) {
    replacement.focus({ preventScroll: true });
    if (selection) replacement.setSelectionRange(...selection);
  }
}
function recentTripIds() {
  try {
    const ids = JSON.parse(localStorage.getItem(RECENT_TRIPS_KEY) || '[]');
    return Array.isArray(ids) ? ids : [];
  } catch { return []; }
}
function enterTravelTab() {
  const activeTrips = getTrips().filter(trip => trip.status === 'active');
  const recentId = recentTripIds().find(id => activeTrips.some(trip => trip.id === id));
  const tripId = recentId ?? (activeTrips.length === 1 ? activeTrips[0].id : null);
  if (tripId === null) return showTripList();
  if (selectedTripId === tripId) return renderTravel();
  openTrip(tripId);
}
function openTrip(tripId) {
  preserveTravelDraft();
  const trips = getTrips();
  const trip = trips.find(item => item.id === tripId);
  if (!trip) return showTripList();
  if (trip.status === 'active') {
    const activeIds = new Set(trips.filter(item => item.status === 'active').map(item => item.id));
    const previous = recentTripIds().filter(id => id !== tripId && activeIds.has(id));
    localStorage.setItem(RECENT_TRIPS_KEY, JSON.stringify([tripId, ...previous]));
  }
  if (selectedTripId !== tripId) resetTravelFilters();
  selectedTripId = tripId;
  renderTravel();
  window.scrollTo(0, 0);
  const code = document.getElementById('travel-currency')?.value;
  if (code && code !== 'CNY' && !Travel.validRate(Travel.rate(trip, code))) {
    editTripRates(tripId, 'record', code);
  }
}
function showTripList() {
  preserveTravelDraft();
  resetTravelFilters();
  selectedTripId = null; selectedTravelCat = null;
  renderTravel();
}
function createTrip() {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `<div class="modal-box"><h3>新建行程</h3>
    <input type="text" id="trip-name-input" placeholder="如：大阪之旅" maxlength="40" aria-label="行程名称">
    <div class="modal-btns"><button class="modal-cancel" onclick="this.closest('.modal-overlay').remove()">取消</button>
      <button class="modal-confirm" onclick="confirmCreateTrip()">创建</button></div></div>`;
  document.body.appendChild(overlay);
  document.getElementById('trip-name-input').focus();
}
function confirmCreateTrip() {
  const name = document.getElementById('trip-name-input').value.trim();
  if (!name) return;
  const trips = getTrips(), id = newRecordId();
  trips.push({ id, name, status: 'active', createdAt: travelToday(), archivedAt: null, lastCurrency: 'CNY', rates: {}, records: [] });
  saveTrips(trips);
  document.getElementById('trip-name-input').closest('.modal-overlay').remove();
  openTrip(id);
}
function renameTripModal(tripId) {
  const trip = getTrips().find(item => item.id === tripId);
  if (!trip) return;
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `<div class="modal-box"><h3>修改行程名称</h3>
    <input type="text" id="rename-trip-input" value="${esc(trip.name)}" maxlength="40" aria-label="行程名称">
    <div class="modal-btns"><button class="modal-cancel" onclick="this.closest('.modal-overlay').remove()">取消</button>
      <button class="modal-confirm" onclick="confirmRenameTrip(${tripId})">确定</button></div></div>`;
  document.body.appendChild(overlay);
  document.getElementById('rename-trip-input').select();
}
function confirmRenameTrip(tripId) {
  const name = document.getElementById('rename-trip-input').value.trim();
  if (!name) return;
  const trips = getTrips(), trip = trips.find(item => item.id === tripId);
  if (!trip) return;
  preserveTravelDraft();
  trip.name = name; saveTrips(trips);
  document.getElementById('rename-trip-input').closest('.modal-overlay').remove();
  renderTravel();
}
function selectTravelCat(name) {
  if (selectedTravelCat !== name) selectedTravelSubcategory = '';
  selectedTravelCat = name;
  document.querySelectorAll('.travel-cat-grid .cat-btn').forEach(button => button.classList.toggle('selected', button.dataset.cat === name));
  renderTransportSubcategories();
  updateTravelSubmit();
}
function selectTravelSubcategory(name) {
  selectedTravelSubcategory = name;
  renderTransportSubcategories();
  updateTravelSubmit();
}
function renderTransportSubcategories() {
  const container = document.getElementById('travel-subcategories');
  container.classList.toggle('show', selectedTravelCat === '出行');
  if (selectedTravelCat !== '出行') {
    container.innerHTML = '';
    return;
  }
  const options = [...TRANSPORT_SUBCATEGORIES];
  const edit = travelEdits.get(selectedTripId);
  if (edit) {
    const existing = getTrips().find(trip => trip.id === selectedTripId)?.records.find(record => record.id === edit.id);
    if (existing?.category === '出行' && !options.includes(existing.subcategory)) options.push(existing.subcategory || '');
  }
  container.innerHTML = options.map(name => `<button class="sub-btn${name === selectedTravelSubcategory ? ' selected' : ''}"
    data-subcategory="${esc(name)}" onclick="selectTravelSubcategory(this.dataset.subcategory)">${esc(name || UNSPECIFIED_TRANSPORT)}</button>`).join('');
}
function travelCategorySelected() {
  if (selectedTravelCat !== '出行') return Boolean(selectedTravelCat);
  return Boolean(selectedTravelSubcategory) || Boolean(document.querySelector('#travel-subcategories [data-subcategory=""]'));
}
function selectTravelCurrency(tripId) {
  const code = document.getElementById('travel-currency').value;
  if (!Travel.supported(code)) return;
  const trips = getTrips(), trip = trips.find(item => item.id === tripId);
  if (!trip || selectedTripId !== tripId || (trip.status !== 'active' && !travelEdits.has(tripId))) return;
  if (!travelEdits.has(tripId)) {
    trip.lastCurrency = code;
    saveTrips(trips);
  }
  preserveTravelDraft();
  document.getElementById('travel-rates').innerHTML = tripRatesHTML(trip, code);
  if (code !== 'CNY' && !Travel.validRate(Travel.rate(trip, code))) editTripRates(tripId, 'record', code);
}
function updateTravelSubmit() {
  const result = SpendexAmount.update('travel-amount');
  const button = document.getElementById('travel-submit-btn');
  if (button) button.disabled = !(travelCategorySelected() && result.valid && result.value > 0);
}
function saveTravelRecord(tripId) {
  const result = SpendexAmount.update('travel-amount');
  const amount = result.value;
  const code = document.getElementById('travel-currency').value;
  const date = document.getElementById('travel-date').value;
  if (!travelCategorySelected() || !result.valid || amount <= 0 || !date || !Travel.supported(code)) return;
  // Resolve the explicit form's trip, never the first active trip in storage.
  const edit = travelEdits.get(tripId);
  const trips = getTrips(), trip = trips.find(item => item.id === tripId);
  if (!trip || selectedTripId !== tripId || (!edit && trip.status !== 'active')) {
    alert('此行程已结束或不存在，请返回行程列表'); return;
  }
  const fields = { date, category: selectedTravelCat, subcategory: selectedTravelCat === '出行' ? selectedTravelSubcategory : '', amount, currency: code,
    note: document.getElementById('travel-note').value.trim(), pending: document.getElementById('travel-pending-check').checked,
    ignored: document.getElementById('travel-ignored-check').checked };
  if (edit) {
    const index = trip.records.findIndex(record => record.id === edit.id);
    if (index === -1) {
      alert('这条记录已删除');
      return cancelTravelEdit(tripId);
    }
    trip.records[index] = { ...trip.records[index], ...fields };
    travelEdits.delete(tripId);
  } else {
    trip.lastCurrency = code;
    trip.records.push({ id: newRecordId(), ...fields });
    travelDrafts.delete(tripId);
  }
  saveTrips(trips);
  showToast(); renderTravel();
}
function editTravelRecord(tripId, recordId) {
  const record = getTrips().find(trip => trip.id === tripId)?.records.find(item => item.id === recordId);
  if (!record || selectedTripId !== tripId) return;
  if (travelEdits.has(tripId)) {
    if (travelEdits.get(tripId).id === recordId) {
      document.getElementById('travel-form-label').scrollIntoView({ block: 'start' });
      return;
    }
    if (!confirm('放弃当前编辑，改为编辑这条记录？')) return;
  } else {
    preserveTravelDraft();
  }
  travelEdits.set(tripId, { ...record, currency: Travel.currency(record) });
  renderTravel();
  document.getElementById('travel-form-label').scrollIntoView({ block: 'start' });
}
function cancelTravelEdit(tripId) {
  travelEdits.delete(tripId);
  renderTravel();
}
function delTravelRecord(tripId, recordId) {
  if (!confirm('删除这条记录？')) return;
  const trips = getTrips(), trip = trips.find(item => item.id === tripId);
  if (!trip) return;
  preserveTravelDraft();
  trip.records = trip.records.filter(record => record.id !== recordId);
  if (travelEdits.get(tripId)?.id === recordId) travelEdits.delete(tripId);
  saveTrips(trips); renderTravel();
}
function getTripDateRange(trip) {
  if (!trip.records.length) return trip.createdAt;
  const dates = trip.records.map(record => record.date).sort();
  return dates[0] === dates.at(-1) ? dates[0] : dates[0] + ' ~ ' + dates.at(-1);
}
function foreignCurrencies(trip) {
  return Object.keys(Travel.totals(trip).byCurrency).filter(code => code !== 'CNY').sort();
}
function rateCurrencies(trip, extraCode, action = 'record') {
  if (action === 'end') return foreignCurrencies(trip);
  return [...new Set([...trip.records.map(Travel.currency), ...Object.keys(trip.rates || {}), extraCode])]
    .filter(code => code !== 'CNY' && Travel.supported(code)).sort();
}
function endTrip(tripId) {
  preserveTravelDraft();
  const trip = getTrips().find(item => item.id === tripId && item.status === 'active');
  if (!trip) return;
  if ((travelDrafts.has(tripId) || travelEdits.has(tripId)) && !confirm('当前还有未提交的记账内容。继续结束行程？')) return;
  if (foreignCurrencies(trip).length) return editTripRates(tripId, 'end');
  if (confirm('结束「' + trip.name + '」？其他行程不受影响。')) finishTrip(tripId);
}
function finishTrip(tripId) {
  const trips = getTrips(), trip = trips.find(item => item.id === tripId && item.status === 'active');
  if (!trip) return;
  if (!Travel.totals(trip).complete) return editTripRates(tripId, 'end');
  trip.status = 'archived'; trip.archivedAt = travelToday();
  saveTrips(trips);
  travelDrafts.delete(tripId); travelEdits.delete(tripId);
  renderTravel();
}
function editTripRates(tripId, action = 'record', extraCode = '') {
  if (document.getElementById('trip-rates-modal')) return;
  const trip = getTrips().find(item => item.id === tripId);
  if (!trip) return;
  preserveTravelDraft();
  const codes = rateCurrencies(trip, extraCode, action);
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay'; overlay.id = 'trip-rates-modal';
  overlay.dataset.currency = extraCode;
  overlay.innerHTML = `<div class="modal-box trip-rates-box"><h3>${action === 'end' ? '确认汇率并结束行程' : '设置行程汇率'}</h3>
    <p>为「${esc(trip.name)}」统一折算人民币。修改汇率会重新计算此行程的全部记录。</p>
    ${codes.map(code => {
      const info = Travel.currencies.find(item => item.code === code), multiplier = Travel.rate(trip, code);
      return `<label class="rate-label" for="trip-rate-${code}">${info.unit} ${code}（${info.name}）兑换人民币</label>
        <div class="rate-input-row"><input id="trip-rate-${code}" type="number" min="0" step="any" inputmode="decimal" placeholder="请输入汇率" value="${Travel.validRate(multiplier) ? Number((multiplier * info.unit).toPrecision(12)) : ''}"><span>元</span></div>`;
    }).join('')}
    <p class="rate-error" id="trip-rate-error" role="alert"></p>
    <div class="modal-btns"><button class="modal-cancel" onclick="document.getElementById('trip-rates-modal').remove();refreshTravelAfterSync()">取消</button>
      <button class="modal-confirm" onclick="confirmTripRates(${tripId},'${action}')">${action === 'end' ? '保存并结束' : '保存汇率'}</button></div></div>`;
  document.body.appendChild(overlay);
}
function confirmTripRates(tripId, action) {
  // Re-read storage: another device may have changed the trip while this modal was open.
  const trips = getTrips(), trip = trips.find(item => item.id === tripId);
  if (!trip) { document.getElementById('trip-rates-modal').remove(); return showTripList(); }
  const rates = { ...trip.rates };
  const extraCode = document.getElementById('trip-rates-modal').dataset.currency;
  for (const code of rateCurrencies(trip, extraCode, action)) {
    const input = document.getElementById('trip-rate-' + code);
    if (!input) {
      document.getElementById('trip-rates-modal').remove();
      return editTripRates(tripId, action, extraCode);
    }
    const info = Travel.currencies.find(item => item.code === code), value = Number(input.value) / info.unit;
    if (!Travel.validRate(value)) { document.getElementById('trip-rate-error').textContent = '请填写大于 0 的有效汇率'; input.focus(); return; }
    rates[code] = value;
  }
  trip.rates = rates; saveTrips(trips);
  document.getElementById('trip-rates-modal').remove();
  if (action === 'end') finishTrip(tripId);
  else refreshTravelAfterSync();
}
function deleteTrip(tripId) {
  if (!confirm('删除这个行程及其所有记录？')) return;
  saveTrips(getTrips().filter(trip => trip.id !== tripId));
  showTripList();
  travelDrafts.delete(tripId); travelEdits.delete(tripId);
}
function tripCurrencyChips(trip) {
  return Object.entries(Travel.totals(trip).byCurrency).map(([code, amount]) => `<span class="currency-chip">${Travel.money(amount, code)}</span>`).join('');
}
function tripTotalLabel(trip) {
  const totals = Travel.totals(trip);
  return totals.complete ? '折合人民币 ¥' + totals.cny.toFixed(2) : '待填写汇率';
}
function tripRatesHTML(trip, extraCode = '') {
  const codes = rateCurrencies(trip, extraCode);
  if (!codes.length) return '';
  return `<div class="card rate-summary"><div class="rate-summary-header"><span>行程汇率</span>
    <button class="trip-back" onclick="editTripRates(${trip.id},'record','${extraCode}')">修改汇率</button></div>
    ${codes.map(code => {
      const info = Travel.currencies.find(item => item.code === code), value = Travel.rate(trip, code);
      return `<p>${info.unit} ${code} = ${Travel.validRate(value) ? Number((value * info.unit).toPrecision(12)) + ' CNY' : '待填写'}</p>`;
    }).join('')}</div>`;
}
function renderTravel() {
  const trip = getTrips().find(item => item.id === selectedTripId);
  if (trip) return renderTrip(trip);
  selectedTripId = null; selectedTravelCat = null;
  renderTripList();
}
function renderTripList() {
  const trips = getTrips().sort((a, b) => b.id - a.id);
  let html = `<div class="btn-group"><button class="btn btn-primary" onclick="createTrip()">＋ 新建行程</button></div>`;
  for (const [status, label] of [['active', '进行中'], ['archived', '已结束']]) {
    const group = trips.filter(trip => trip.status === status);
    if (!group.length) continue;
    html += `<p class="card-label">${label} · ${group.length}</p><div class="card">`;
    html += group.map(trip => `<button class="trip-list-item" onclick="openTrip(${trip.id})">
      <span class="trip-list-copy"><span class="trip-name">${esc(trip.name)}</span>
        <span class="trip-info">${getTripDateRange(trip)} · ${trip.records.length} 笔</span>
        <span class="currency-chips">${tripCurrencyChips(trip)}</span></span>
      <span class="trip-list-aside"><span class="trip-amt">${tripTotalLabel(trip)}</span><span aria-hidden="true">›</span></span></button>`).join('');
    html += '</div>';
  }
  if (!trips.length) html += '<div class="card"><div class="empty-msg">还没有行程记录，可以同时创建多个行程</div></div>';
  document.getElementById('travel-panel').innerHTML = html;
}
function resetTravelFilters() {
  travelStatusFilter = 'all';
  travelCategoryFilter = null;
  travelSubcategoryFilter = null;
}
function setTravelStatusFilter(status) {
  preserveTravelDraft();
  resetTravelFilters();
  travelStatusFilter = status;
  renderTravel();
}
function setTravelCategoryFilter(category) {
  preserveTravelDraft();
  const next = travelCategoryFilter === category ? null : category;
  resetTravelFilters();
  travelCategoryFilter = next;
  renderTravel();
  document.getElementById('travel-records-label')?.scrollIntoView({ block: 'start' });
}
function setTravelSubcategoryFilter(subcategory) {
  preserveTravelDraft();
  travelSubcategoryFilter = subcategory === travelSubcategoryFilter ? null : subcategory;
  renderTravel();
}
function tripRecordFiltersHTML(records) {
  const pending = records.filter(record => record.pending).length;
  const ignored = records.filter(record => record.ignored).length;
  const statuses = [
    { key: 'all', label: '全部', show: true },
    { key: 'pending', label: `待确认(${pending})`, show: pending > 0 || travelStatusFilter === 'pending' },
    { key: 'ignored', label: `已忽略(${ignored})`, show: ignored > 0 || travelStatusFilter === 'ignored' }
  ];
  const subcategories = travelCategoryFilter === '出行'
    ? [...new Set(records.filter(record => record.category === '出行' && !record.ignored).map(record => record.subcategory || ''))]
    : [];
  if (!pending && !ignored && travelStatusFilter === 'all' && !subcategories.length) return '';
  return `<div class="card">
    ${pending || ignored || travelStatusFilter !== 'all' ? `<div class="filter-bar" aria-label="记录状态">${statuses.filter(status => status.show).map(({ key, label }) =>
      `<button class="filter-btn${travelStatusFilter === key ? ' active' : ''}" aria-pressed="${travelStatusFilter === key}" onclick="setTravelStatusFilter('${key}')">${label}</button>`).join('')}</div>` : ''}
    ${subcategories.length ? `<div class="filter-bar" aria-label="出行子类">${subcategories.map(name =>
      `<button class="filter-btn${travelSubcategoryFilter === name ? ' active' : ''}" aria-pressed="${travelSubcategoryFilter === name}"
        data-subcategory="${esc(name)}" onclick="setTravelSubcategoryFilter(this.dataset.subcategory)">${esc(name || UNSPECIFIED_TRANSPORT)}</button>`).join('')}</div>` : ''}
  </div>`;
}
function tripRecordsHTML(trip, allowDelete) {
  if (!trip.records.length && !travelCategoryFilter && travelStatusFilter === 'all') return '';
  let records = trip.records;
  if (travelStatusFilter === 'pending') records = records.filter(record => record.pending);
  else if (travelStatusFilter === 'ignored') records = records.filter(record => record.ignored);
  if (travelCategoryFilter) records = records.filter(record => !record.ignored && record.category === travelCategoryFilter &&
    (travelSubcategoryFilter === null || (record.subcategory || '') === travelSubcategoryFilter));
  const totals = travelCategoryFilter && Travel.totals({ ...trip, records });
  const label = travelCategoryFilter
    ? `记录 · ${esc(travelCategoryFilter)}${travelSubcategoryFilter !== null ? ' · ' + esc(travelSubcategoryFilter || UNSPECIFIED_TRANSPORT) : ''}
      （${records.length} 笔 ${totals.complete ? '¥' + totals.cny.toFixed(2) : '待折算'}）
      <button class="cat-filter-clear" data-category="${esc(travelCategoryFilter)}" onclick="setTravelCategoryFilter(this.dataset.category)">✕ 显示全部</button>`
    : '记录';
  const heading = `<p class="card-label" id="travel-records-label">${label}</p>${tripRecordFiltersHTML(trip.records)}`;
  if (!records.length) return heading + '<div class="card"><div class="empty-msg">没有符合条件的记录</div></div>';
  return heading + '<div class="card">' + [...records].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id).map(record => {
    const cat = TRAVEL_CATS.find(item => item.name === record.category), value = Travel.converted(trip, record), code = Travel.currency(record);
    return `<div class="record-item${record.ignored ? ' ignored' : ''}"><div class="record-left">
      <div class="record-cat">${cat?.icon || ''} ${esc(record.category)}${record.category === '出行' ? ' · ' + esc(record.subcategory || UNSPECIFIED_TRANSPORT) : ''}
        ${record.pending ? '<span class="record-badge pending">待确认</span>' : ''}${record.ignored ? '<span class="record-badge ignored">已忽略</span>' : ''}</div>
      <div class="record-meta">${esc(record.date)}${record.note ? ' · ' + esc(record.note) : ''}</div></div>
      <div class="record-right"><div class="record-amt">-${Travel.money(record.amount, code)}</div>
        ${code !== 'CNY' ? `<div class="record-meta">${value === null ? '待折算' : '约 ¥' + value.toFixed(2)}</div>` : ''}</div>
      <button class="record-edit-btn" aria-label="编辑记录" onclick="editTravelRecord(${trip.id},${record.id})">✏️</button>
      ${allowDelete ? `<button class="record-del-btn" aria-label="删除记录" onclick="delTravelRecord(${trip.id},${record.id})">×</button>` : ''}</div>`;
  }).join('') + '</div>';
}
function tripFormHTML(trip, draft, code, editing) {
  selectedTravelCat = draft?.category || null;
  selectedTravelSubcategory = draft?.subcategory || '';
  const categories = selectedTravelCat && !TRAVEL_CATS.some(cat => cat.name === selectedTravelCat)
    ? [...TRAVEL_CATS, { name: selectedTravelCat, icon: '📦' }] : TRAVEL_CATS;
  return `<p class="card-label" id="travel-form-label">${editing ? '编辑记录 · 类别' : '类别'}</p>
    <div class="card"><div class="travel-cat-grid">${categories.map(cat =>
      `<button class="cat-btn${selectedTravelCat === cat.name ? ' selected' : ''}" data-cat="${esc(cat.name)}" onclick="selectTravelCat(this.dataset.cat)"><span class="icon">${cat.icon}</span>${esc(cat.name)}</button>`).join('')}</div>
      <div class="sub-cats" id="travel-subcategories" aria-label="出行子类"></div></div>
    <p class="card-label">详情</p><div class="card">
      <div class="form-row"><label class="form-label" for="travel-date">日期</label><input class="form-input" type="date" id="travel-date" value="${esc(draft?.date || travelToday())}"></div>
      <div class="form-row travel-money-row"><label class="form-label" for="travel-amount">金额</label>
        <input class="form-input money-input" type="text" id="travel-amount" placeholder="0.00" inputmode="text" autocomplete="off" spellcheck="false" aria-describedby="travel-amount-result" value="${esc(draft?.amount || '')}" oninput="updateTravelSubmit()" onkeydown="SpendexAmount.onKey(event,'travel-amount')">
        <select class="travel-currency" id="travel-currency" aria-label="币种" onchange="selectTravelCurrency(${trip.id})">${Travel.currencies.map(item => `<option value="${item.code}"${item.code === code ? ' selected' : ''}>${item.code} ${item.name}</option>`).join('')}</select></div>
      <div class="amount-calculation" id="travel-amount-calculation" hidden><span id="travel-amount-result" role="status" aria-live="polite"></span><button type="button" id="travel-amount-use-result" onclick="SpendexAmount.useResult('travel-amount')" hidden>使用结果</button></div>
      <div class="form-row"><label class="form-label" for="travel-note">备注</label><input class="form-input" type="text" id="travel-note" placeholder="可选" value="${esc(draft?.note || '')}"></div>
      <p class="travel-help">按原币金额记录，人民币累计按行程汇率计算。汇率可随时修改。</p></div>
    <div class="card"><div class="form-toggle-row"><div><label for="travel-pending-check">待确认</label><div class="toggle-desc">标记后可在记录中筛选</div></div>
      <div class="toggle-switch"><input type="checkbox" id="travel-pending-check"${draft?.pending ? ' checked' : ''}><span class="slider" onclick="document.getElementById('travel-pending-check').click()"></span></div></div>
      <div class="form-toggle-row"><div><label for="travel-ignored-check">忽略此笔</label><div class="toggle-desc">不计入支出总计</div></div>
      <div class="toggle-switch"><input type="checkbox" id="travel-ignored-check"${draft?.ignored ? ' checked' : ''}><span class="slider" onclick="document.getElementById('travel-ignored-check').click()"></span></div></div></div>
    <div class="btn-group"><button class="btn btn-primary" id="travel-submit-btn" onclick="saveTravelRecord(${trip.id})" disabled>${editing ? '保存修改' : '记一笔'}</button>
      ${editing ? `<button class="btn btn-cancel" onclick="cancelTravelEdit(${trip.id})">取消编辑</button>` : ''}</div>`;
}
function tripSummaryHTML(trip, active) {
  const totals = Travel.totals(trip), byCat = new Map();
  for (const record of trip.records) {
    if (record.ignored) continue;
    if (!byCat.has(record.category)) byCat.set(record.category, []);
    byCat.get(record.category).push(record);
  }
  return `<p class="card-label">汇总</p>
    <div class="card"><div class="trip-summary-total">
      <h2>${esc(trip.name)}${active ? ` <button class="record-edit-btn" aria-label="修改行程名称" onclick="renameTripModal(${trip.id})">✏️</button>` : ''}</h2>
      <div class="label">总支出 · 折合人民币</div>
      <div class="amount">${totals.complete ? '¥' + totals.cny.toFixed(2) : '待折算'}</div>
      ${totals.complete ? '' : '<div class="label">尚有外币未填写汇率</div>'}
      <div class="currency-chips">${tripCurrencyChips(trip)}</div></div>
      <div class="trip-summary-meta">${active ? '进行中' : '已结束'} · ${getTripDateRange(trip)} · 共 ${trip.records.length} 笔</div>
      ${byCat.size ? '<div class="cat-breakdown travel-breakdown">' + [...byCat].map(([cat, records]) => {
        const subtotal = Travel.totals({ ...trip, records }), info = TRAVEL_CATS.find(item => item.name === cat);
        const currencies = Object.entries(subtotal.byCurrency);
        return `<button class="cat-breakdown-row${travelCategoryFilter === cat ? ' active' : ''}" aria-pressed="${travelCategoryFilter === cat}"
          data-category="${esc(cat)}" onclick="setTravelCategoryFilter(this.dataset.category)">
          <span class="travel-category-name">${info ? `<span aria-hidden="true">${info.icon}</span> ` : ''}${esc(cat)}</span>
          <span class="amt">${subtotal.complete ? '¥' + subtotal.cny.toFixed(2) : '待折算'}</span>
          ${currencies.length > 1 || currencies.some(([code]) => code !== 'CNY') ?
            `<span class="travel-category-currencies">${currencies.map(([code, amount]) => `<span>${Travel.money(amount, code)}</span>`).join('')}</span>` : ''}</button>`;
      }).join('') + '</div>' : ''}</div>`;
}
function renderTrip(trip) {
  const active = trip.status === 'active';
  const edit = travelEdits.get(trip.id);
  const draft = edit || (active ? travelDrafts.get(trip.id) : undefined);
  const code = draft?.currency || (active ? trip.lastCurrency : undefined) || 'CNY';
  let html = `<button class="trip-back" onclick="showTripList()">‹ 返回行程列表</button>${tripSummaryHTML(trip, active)}
    <div id="travel-rates" style="display:contents">${tripRatesHTML(trip, code)}</div>`;
  if (active || edit) html += tripFormHTML(trip, draft, code, Boolean(edit));
  html += tripRecordsHTML(trip, active);
  html += `<div class="btn-group"><button class="btn btn-secondary" onclick="exportTripCSV(${trip.id})">导出 CSV</button>
    ${active ? `<button class="btn btn-secondary" onclick="importTripCSV(${trip.id})">导入 CSV</button>
    <button class="btn btn-cancel" onclick="endTrip(${trip.id})">结束行程</button>` : ''}
    <button class="btn btn-cancel" onclick="deleteTrip(${trip.id})">删除行程</button></div>`;
  document.getElementById('travel-panel').innerHTML = html;
  if (active || edit) {
    renderTransportSubcategories();
    updateTravelSubmit();
  }
}
function exportTripCSV(tripId) {
  const trip = getTrips().find(item => item.id === tripId);
  if (!trip?.records.length) { alert('没有记录'); return; }
  triggerDownload(Travel.buildCSV(trip), `trip_${trip.name}_${getTripDateRange(trip).replace(' ~ ', '_')}.csv`);
}
function importTripCSV(tripId) {
  const input = document.createElement('input'); input.type = 'file'; input.accept = '.csv';
  input.onchange = () => {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => parseAndImportTripCSV(tripId, reader.result);
    reader.readAsText(file);
  };
  input.click();
}
function parseAndImportTripCSV(tripId, text) {
  let incoming;
  try { incoming = Travel.readCSV(text); } catch (error) { alert(error.message); return; }
  if (!incoming.records.length) { alert('未找到有效记录，请检查金额、日期和币种'); return; }
  const trips = getTrips(), trip = trips.find(item => item.id === tripId && item.status === 'active');
  if (!trip) return;
  const existing = new Set(trip.records.map(Travel.identity));
  const additions = incoming.records.filter(record => {
    const identity = Travel.identity(record);
    if (existing.has(identity)) return false;
    existing.add(identity); return true;
  });
  if (!additions.length) { alert('所有记录已存在，无需导入。'); return; }
  const conflicts = Object.keys(incoming.rates).filter(code => Travel.validRate(Travel.rate(trip, code)) && Travel.rate(trip, code) !== incoming.rates[code]);
  const message = `发现 ${additions.length} 条新记录，导入到「${trip.name}」？` +
    (incoming.skipped ? `\n已跳过 ${incoming.skipped} 条无效记录。` : '') +
    (conflicts.length ? `\n${conflicts.join('、')} 汇率与此行程不同，将保留此行程的汇率。` : '');
  if (!confirm(message)) return;
  preserveTravelDraft();
  trip.records.push(...additions.map(record => ({ ...record, id: newRecordId() })));
  trip.rates = { ...incoming.rates, ...trip.rates };
  saveTrips(trips); renderTravel();
  alert(`已导入 ${additions.length} 条记录！`);
}
