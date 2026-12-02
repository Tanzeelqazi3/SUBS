// SUBS frontend: talks to the Express API and draws the dashboard.

const API = '/api';
const CATEGORIES = ['Streaming', 'Music', 'Entertainment', 'Software', 'Other'];
const CYCLE_SHORT = { weekly: '/wk', monthly: '/mo', yearly: '/yr' };

const state = {
  subs: [],
  services: [],
  search: '',
  filter: 'All',
  editingId: null,
  deletingId: null,
  lastTrigger: null,
};

const $ = (sel) => document.querySelector(sel);
const money = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' });

// ---------- Icons ----------
const ICONS = {
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7h-1a2 2 0 0 0 -2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2 -2v-1"/><path d="M20.385 6.585a2.1 2.1 0 0 0 -2.97 -2.97l-8.415 8.385v3h3l8.415 -8.415"/><path d="M16 5l3 3"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7l16 0"/><path d="M10 11l0 6"/><path d="M14 11l0 6"/><path d="M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12"/><path d="M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3"/></svg>',
  external: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6h-6a2 2 0 0 0 -2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-6"/><path d="M11 13l9 -9"/><path d="M15 4h5v5"/></svg>',
};

// ---------- API helper ----------
async function api(path, options = {}) {
  const res = await fetch(API + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

// ---------- Dates ----------
function toLocalDate(value) {
  // Dates come back from MongoDB as "2026-12-02T00:00:00.000Z". Use only the date part
  // so the day doesn't shift because of time zones.
  const [y, m, d] = String(value).slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}
function todayLocal() {
  const t = new Date();
  return new Date(t.getFullYear(), t.getMonth(), t.getDate());
}
function addCycle(date, cycle) {
  const d = new Date(date);
  if (cycle === 'weekly') d.setDate(d.getDate() + 7);
  else {
    const months = cycle === 'yearly' ? 12 : 1;
    const day = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + months);
    const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, lastDay)); // e.g. Jan 31 -> Feb 28
  }
  return d;
}
// If the saved billing date has already passed, work out the upcoming one.
function upcomingDate(sub) {
  let d = toLocalDate(sub.nextBillingDate);
  const today = todayLocal();
  for (let i = 0; d < today && i < 600; i++) d = addCycle(d, sub.billingCycle);
  return d;
}
const daysUntil = (date) => Math.round((date - todayLocal()) / 86400000);
function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
function longDate(d) {
  return `${d.toLocaleString('en-CA', { month: 'long' })} ${ordinal(d.getDate())} ${d.getFullYear()}`;
}
function shortDate(d) {
  const opts = { month: 'short', day: 'numeric' };
  if (d.getFullYear() !== new Date().getFullYear()) opts.year = 'numeric';
  return d.toLocaleDateString('en-CA', opts);
}
function renewText(d) {
  const days = daysUntil(d);
  if (days <= 0) return { text: 'Renews today', cls: 'today' };
  if (days === 1) return { text: 'Renews tomorrow', cls: 'soon' };
  if (days <= 7) return { text: `Renews in ${days} days`, cls: 'soon' };
  return { text: `Renews ${shortDate(d)}`, cls: '' };
}

// ---------- Money ----------
function monthlyAmount(sub) {
  const p = Number(sub.price) || 0;
  if (sub.billingCycle === 'yearly') return p / 12;
  if (sub.billingCycle === 'weekly') return (p * 52) / 12;
  return p;
}

// ---------- Logos ----------
const slugify = (name) => String(name).toLowerCase().replace(/\+/g, 'plus').replace(/[^a-z0-9]/g, '');
function findService(name) {
  const key = String(name).trim().toLowerCase();
  return state.services.find((s) => s.name.toLowerCase() === key);
}
function logoFor(name) {
  const service = findService(name);
  return service ? service.logo : slugify(name);
}
// Tries logos/<slug>.svg, then logos/<slug>.png, then shows the first letter as a placeholder.
// Logos that don't exist are remembered so the browser doesn't keep asking for them.
const missingLogos = new Set();
function renderLogo(el, logo, name) {
  el.replaceChildren();
  const showInitial = () => {
    el.replaceChildren();
    const span = document.createElement('span');
    span.className = 'initial';
    span.textContent = (String(name).trim()[0] || '?').toUpperCase();
    el.appendChild(span);
  };
  if (!logo || missingLogos.has(logo)) return showInitial();
  const img = document.createElement('img');
  img.alt = '';
  const sources = [`logos/${logo}.svg`, `logos/${logo}.png`];
  let i = 0;
  img.onerror = () => {
    i += 1;
    if (i < sources.length) img.src = sources[i];
    else {
      missingLogos.add(logo);
      showInitial();
    }
  };
  img.src = sources[0];
  el.appendChild(img);
}

// ---------- Rendering ----------
function visibleSubs() {
  const q = state.search.trim().toLowerCase();
  const qLoose = q.replace(/[^a-z0-9]/g, '');
  return state.subs
    .filter((s) => state.filter === 'All' || s.category === state.filter)
    .filter((s) => {
      if (!q) return true;
      const hay = [s.name, s.statementDescriptor, s.notes, s.category].join(' ').toLowerCase();
      // Loose match ignores spaces and symbols, so "netflix com" finds "NETFLIX.COM 866-579".
      return hay.includes(q) || (qLoose && hay.replace(/[^a-z0-9]/g, '').includes(qLoose));
    })
    .map((s) => ({ ...s, _next: upcomingDate(s) }))
    .sort((a, b) => a._next - b._next);
}

function renderSummary() {
  const monthly = state.subs.reduce((sum, s) => sum + monthlyAmount(s), 0);
  $('#monthlyTotal').textContent = money.format(monthly);
  $('#yearlyTotal').textContent = money.format(monthly * 12);
  $('#activeCount').textContent = state.subs.length;

  const next = state.subs.map((s) => ({ s, d: upcomingDate(s) })).sort((a, b) => a.d - b.d)[0];
  if (next) {
    $('#nextDate').textContent = longDate(next.d);
    const days = daysUntil(next.d);
    const when = days <= 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;
    $('#nextName').textContent = `${next.s.name} · ${money.format(next.s.price)} ${when}`;
  } else {
    $('#nextDate').textContent = 'None yet';
    $('#nextName').textContent = '';
  }
}

function renderList() {
  const list = $('#subList');
  list.replaceChildren();
  const items = visibleSubs();

  // Status line
  const status = $('#listStatus');
  if (state.subs.length && (state.search || state.filter !== 'All')) {
    const parts = [`Showing ${items.length} of ${state.subs.length}`];
    if (state.filter !== 'All') parts.push(`in <strong>${state.filter}</strong>`);
    status.innerHTML = parts.join(' ');
  } else {
    status.textContent = '';
  }

  if (!state.subs.length) {
    list.appendChild(emptyState('Add your first subscription', 'Add what you pay for each month to see where your money goes.'));
    return;
  }
  if (!items.length) {
    const msg = state.search
      ? `Nothing matches "${state.search}". Try part of the text from your bank statement.`
      : `You don't have any ${state.filter.toLowerCase()} subscriptions yet.`;
    list.appendChild(emptyState('No matches', msg));
    return;
  }

  for (const sub of items) list.appendChild(subItem(sub));
}

function emptyState(title, text) {
  const li = document.createElement('li');
  li.className = 'empty';
  const h = document.createElement('h3');
  h.textContent = title;
  const p = document.createElement('p');
  p.textContent = text;
  li.append(h, p);
  return li;
}

function subItem(sub) {
  const li = document.createElement('li');
  li.className = 'sub-item';

  const logo = document.createElement('span');
  logo.className = 'logo';
  renderLogo(logo, sub.logo, sub.name);

  const info = document.createElement('div');
  info.className = 'sub-info';
  const title = document.createElement('p');
  title.className = 'sub-title';
  const nameSpan = document.createElement('span');
  nameSpan.textContent = sub.name;
  const catTag = document.createElement('span');
  catTag.className = 'cat';
  catTag.textContent = sub.category;
  title.append(nameSpan, catTag);
  const statement = document.createElement('p');
  statement.className = 'sub-statement';
  statement.textContent = sub.statementDescriptor || 'No statement text saved';
  info.append(title, statement);
  if (sub.notes) {
    const notes = document.createElement('p');
    notes.className = 'sub-notes';
    notes.textContent = sub.notes;
    info.appendChild(notes);
  }

  const moneyBox = document.createElement('div');
  moneyBox.className = 'sub-money';
  const price = document.createElement('p');
  price.className = 'sub-price';
  price.textContent = money.format(sub.price) + CYCLE_SHORT[sub.billingCycle];
  const renew = renewText(sub._next);
  const renewEl = document.createElement('p');
  renewEl.className = `sub-renew ${renew.cls}`;
  renewEl.textContent = renew.text;
  moneyBox.append(price, renewEl);

  const actions = document.createElement('div');
  actions.className = 'sub-actions';

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'action-btn';
  editBtn.innerHTML = ICONS.edit;
  editBtn.setAttribute('aria-label', `Edit ${sub.name}`);
  editBtn.title = 'Edit subscription';
  editBtn.addEventListener('click', () => openForm(sub, editBtn));

  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'action-btn delete';
  delBtn.innerHTML = ICONS.trash;
  delBtn.setAttribute('aria-label', `Delete ${sub.name}`);
  delBtn.title = 'Delete subscription';
  delBtn.addEventListener('click', () => openDelete(sub, delBtn));

  let linkBtn;
  if (sub.cancelUrl) {
    linkBtn = document.createElement('a');
    linkBtn.href = sub.cancelUrl;
    linkBtn.target = '_blank';
    linkBtn.rel = 'noopener noreferrer';
    linkBtn.setAttribute('aria-label', `Open ${sub.name} subscription page (new tab)`);
    linkBtn.title = `Manage or cancel on ${sub.name}'s site`;
  } else {
    linkBtn = document.createElement('button');
    linkBtn.type = 'button';
    linkBtn.setAttribute('aria-disabled', 'true');
    linkBtn.setAttribute('aria-label', `Add a cancel link for ${sub.name}`);
    linkBtn.title = 'No cancel link yet. Click to add one';
    linkBtn.addEventListener('click', () => {
      openForm(sub, linkBtn);
      $('#cancelUrl').focus();
    });
  }
  linkBtn.className = 'action-btn';
  linkBtn.insertAdjacentHTML('beforeend', ICONS.external);

  actions.append(editBtn, delBtn, linkBtn);
  li.append(logo, info, moneyBox, actions);
  return li;
}

function render() {
  renderSummary();
  renderList();
}

function showLoading() {
  const list = $('#subList');
  list.replaceChildren();
  for (let i = 0; i < 3; i++) {
    const li = document.createElement('li');
    li.className = 'skeleton';
    li.setAttribute('aria-hidden', 'true');
    list.appendChild(li);
  }
}

function showLoadError(message) {
  const list = $('#subList');
  list.replaceChildren();
  const li = emptyState("Couldn't load your subscriptions", message);
  const retry = document.createElement('button');
  retry.className = 'btn-ghost';
  retry.style.marginTop = '16px';
  retry.textContent = 'Try again';
  retry.addEventListener('click', loadSubs);
  li.appendChild(retry);
  list.appendChild(li);
}

async function loadSubs() {
  showLoading();
  try {
    state.subs = await api('/subscriptions');
    render();
  } catch (err) {
    showLoadError(err.message);
  }
}

// ---------- Filter dropdown ----------
function buildFilterMenu() {
  const menu = $('#filterMenu');
  menu.replaceChildren();
  ['All', ...CATEGORIES].forEach((cat) => {
    const li = document.createElement('li');
    li.role = 'option';
    li.id = `filter-${cat}`;
    li.textContent = cat;
    li.dataset.value = cat;
    li.setAttribute('aria-selected', String(cat === state.filter));
    li.addEventListener('click', () => chooseFilter(cat));
    menu.appendChild(li);
  });
}
function setMenuOpen(open) {
  const btn = $('#filterBtn');
  const menu = $('#filterMenu');
  btn.setAttribute('aria-expanded', String(open));
  menu.hidden = !open;
  if (open) focusMenuItem(['All', ...CATEGORIES].indexOf(state.filter));
}
let menuIndex = 0;
function focusMenuItem(i) {
  const items = [...$('#filterMenu').children];
  menuIndex = (i + items.length) % items.length;
  items.forEach((li, idx) => li.classList.toggle('focused', idx === menuIndex));
  $('#filterBtn').setAttribute('aria-activedescendant', items[menuIndex].id);
}
function chooseFilter(cat) {
  state.filter = cat;
  [...$('#filterMenu').children].forEach((li) => li.setAttribute('aria-selected', String(li.dataset.value === cat)));
  $('#filterDot').hidden = cat === 'All';
  $('#filterBtn').setAttribute('aria-label', `Filter by category: ${cat}`);
  setMenuOpen(false);
  $('#filterBtn').focus();
  renderList();
}
function setupFilter() {
  buildFilterMenu();
  const btn = $('#filterBtn');
  btn.addEventListener('click', () => setMenuOpen(btn.getAttribute('aria-expanded') !== 'true'));
  btn.addEventListener('keydown', (e) => {
    const open = btn.getAttribute('aria-expanded') === 'true';
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      setMenuOpen(true);
      return;
    }
    if (!open) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); focusMenuItem(menuIndex + 1); }
    if (e.key === 'ArrowUp') { e.preventDefault(); focusMenuItem(menuIndex - 1); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); chooseFilter(['All', ...CATEGORIES][menuIndex]); }
    if (e.key === 'Escape') setMenuOpen(false);
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.filter')) setMenuOpen(false);
  });
}

// ---------- Add / edit form ----------
const form = $('#subForm');

function buildFormOptions() {
  $('#category').innerHTML = CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join('');
  const select = $('#serviceSelect');
  for (const cat of CATEGORIES) {
    const group = state.services.filter((s) => s.category === cat);
    if (!group.length) continue;
    const og = document.createElement('optgroup');
    og.label = cat;
    for (const s of group) {
      const opt = document.createElement('option');
      opt.value = s.name;
      opt.textContent = s.name;
      og.appendChild(opt);
    }
    select.appendChild(og);
  }
}

function updateLogoPreview() {
  const name = $('#name').value;
  renderLogo($('#logoPreview'), name.trim() ? logoFor(name) : '', name || '?');
}

function clearErrors() {
  form.querySelectorAll('.error').forEach((e) => (e.textContent = ''));
  form.querySelectorAll('.invalid').forEach((e) => e.classList.remove('invalid'));
  $('#formError').textContent = '';
}

function openForm(sub, trigger) {
  state.lastTrigger = trigger || document.activeElement;
  state.editingId = sub ? sub._id : null;
  form.reset();
  clearErrors();
  $('#formTitle').textContent = sub ? `Edit ${sub.name}` : 'Add subscription';
  $('#serviceField').hidden = Boolean(sub);
  $('#saveBtn').textContent = sub ? 'Save changes' : 'Save';

  if (sub) {
    $('#name').value = sub.name;
    $('#price').value = sub.price;
    $('#billingCycle').value = sub.billingCycle;
    $('#nextBillingDate').value = String(sub.nextBillingDate).slice(0, 10);
    $('#category').value = sub.category;
    $('#statementDescriptor').value = sub.statementDescriptor || '';
    $('#cancelUrl').value = sub.cancelUrl || '';
    $('#notes').value = sub.notes || '';
  } else {
    $('#billingCycle').value = 'monthly';
    $('#category').value = 'Other';
  }
  updateLogoPreview();
  openOverlay('#formOverlay', sub ? '#name' : '#serviceSelect');
}

function fillFromService() {
  const service = findService($('#serviceSelect').value);
  if (!service) return;
  $('#name').value = service.name;
  $('#category').value = service.category;
  $('#cancelUrl').value = service.cancelUrl;
  updateLogoPreview();
  $('#price').focus();
}

function readForm() {
  let cancelUrl = $('#cancelUrl').value.trim();
  if (cancelUrl && !/^https?:\/\//i.test(cancelUrl)) cancelUrl = 'https://' + cancelUrl;
  const name = $('#name').value.trim();
  return {
    name,
    price: $('#price').value === '' ? '' : Number($('#price').value),
    billingCycle: $('#billingCycle').value,
    nextBillingDate: $('#nextBillingDate').value,
    category: $('#category').value,
    statementDescriptor: $('#statementDescriptor').value.trim(),
    cancelUrl,
    logo: name ? logoFor(name) : '',
    notes: $('#notes').value.trim(),
  };
}

function validate(data) {
  const errors = {};
  if (!data.name) errors.name = 'Enter the service name.';
  if (data.price === '' || Number.isNaN(data.price)) errors.price = 'Enter a price.';
  else if (data.price < 0) errors.price = "Price can't be negative.";
  if (!data.nextBillingDate) errors.nextBillingDate = 'Pick the next billing date.';
  if (data.cancelUrl && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(data.cancelUrl)) errors.cancelUrl = 'Enter a full link, like https://www.netflix.com/account.';
  for (const [field, msg] of Object.entries(errors)) {
    form.querySelector(`[data-error-for="${field}"]`).textContent = msg;
    $('#' + field).classList.add('invalid');
  }
  const first = Object.keys(errors)[0];
  if (first) $('#' + first).focus();
  return !first;
}

async function submitForm(e) {
  e.preventDefault();
  clearErrors();
  const data = readForm();
  if (!validate(data)) return;

  const saveBtn = $('#saveBtn');
  saveBtn.disabled = true;
  try {
    if (state.editingId) {
      await api(`/subscriptions/${state.editingId}`, { method: 'PUT', body: JSON.stringify(data) });
      toast(`${data.name} updated`);
    } else {
      await api('/subscriptions', { method: 'POST', body: JSON.stringify(data) });
      toast(`${data.name} added`);
    }
    closeOverlay('#formOverlay');
    state.subs = await api('/subscriptions');
    render();
  } catch (err) {
    $('#formError').textContent = err.message;
  } finally {
    saveBtn.disabled = false;
  }
}

// ---------- Delete ----------
function openDelete(sub, trigger) {
  state.lastTrigger = trigger;
  state.deletingId = sub._id;
  $('#deleteTitle').textContent = `Remove ${sub.name}?`;
  $('#deleteText').textContent = `Removing ${sub.name} from SUBS won't cancel your actual subscription. Make sure you've cancelled it with ${sub.name} first so you don't get charged again.`;
  const link = $('#deleteCancelLink');
  link.hidden = !sub.cancelUrl;
  if (sub.cancelUrl) link.href = sub.cancelUrl;
  $('#deleteError').textContent = '';
  openOverlay('#deleteOverlay', '#confirmDeleteBtn');
}

async function confirmDelete() {
  const sub = state.subs.find((s) => s._id === state.deletingId);
  const btn = $('#confirmDeleteBtn');
  btn.disabled = true;
  try {
    await api(`/subscriptions/${state.deletingId}`, { method: 'DELETE' });
    state.subs = state.subs.filter((s) => s._id !== state.deletingId);
    closeOverlay('#deleteOverlay', false);
    render();
    toast(`${sub ? sub.name : 'Subscription'} removed`);
    $('#addBtn').focus();
  } catch (err) {
    $('#deleteError').textContent = err.message;
  } finally {
    btn.disabled = false;
  }
}

// ---------- Pop-up helpers ----------
let openOverlayId = null;
function openOverlay(id, focusSel) {
  openOverlayId = id;
  $(id).hidden = false;
  document.body.style.overflow = 'hidden';
  setTimeout(() => $(focusSel).focus(), 0);
}
function closeOverlay(id, restoreFocus = true) {
  $(id).hidden = true;
  openOverlayId = null;
  document.body.style.overflow = '';
  if (restoreFocus && state.lastTrigger && document.contains(state.lastTrigger)) state.lastTrigger.focus();
}
function setupOverlays() {
  document.querySelectorAll('.overlay').forEach((overlay) => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('[data-close]')) closeOverlay('#' + overlay.id);
    });
  });
  document.addEventListener('keydown', (e) => {
    if (!openOverlayId) return;
    if (e.key === 'Escape') closeOverlay(openOverlayId);
    if (e.key === 'Tab') {
      // keep keyboard focus inside the pop-up
      const focusable = [...$(openOverlayId).querySelectorAll('button, a[href]:not([hidden]), input, select')].filter((el) => el.offsetParent !== null && !el.disabled);
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
}

// ---------- Toast ----------
let toastTimer;
function toast(message, isError = false) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.toggle('error-toast', isError);
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 2600);
}

// ---------- Start ----------
async function init() {
  setupFilter();
  setupOverlays();
  $('#addBtn').addEventListener('click', (e) => openForm(null, e.currentTarget));
  $('#serviceSelect').addEventListener('change', fillFromService);
  $('#name').addEventListener('input', updateLogoPreview);
  form.addEventListener('submit', submitForm);
  $('#confirmDeleteBtn').addEventListener('click', confirmDelete);
  form.querySelectorAll('input').forEach((input) =>
    input.addEventListener('input', () => {
      input.classList.remove('invalid');
      const err = form.querySelector(`[data-error-for="${input.id}"]`);
      if (err) err.textContent = '';
    })
  );
  $('#searchInput').addEventListener('input', (e) => {
    state.search = e.target.value;
    renderList();
  });

  try {
    state.services = await api('/services');
  } catch {
    state.services = [];
  }
  buildFormOptions();
  await loadSubs();
}

init();
