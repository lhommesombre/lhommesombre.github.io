/* ==== CONFIG: fill these two after deployment ==== */
const CONFIG = {
  clientId: '219406521266-o9skbf649f6p26q4sna9ve720jr4tmvg.apps.googleusercontent.com',
  scriptUrl: 'https://script.google.com/macros/s/AKfycbxgKPbC7gL2IEHFuKwiDAhZ8Z5xBZ7trDT9ih4P8icKPlUhlpntU7dT6Gkp7bzluJRe/exec'
};

let state = {
  token: null, user: null, exercises: [], favorites: [],
  selectedExercise: null, lang: 'fr', charts: {}
};

/* ==== i18n ==== */
const I18N = {
  en: {
    loginPrompt: 'Sign in with your Google account to continue.',
    tabWorkout: 'Workout', tabDashboard: 'Dashboard', tabMeasurements: 'Measurements', tabProgram: 'Program',
    exercise: 'Exercise', favorite: 'Favorite', newExercise: 'New exercise', add: 'Add',
    date: 'Date', weight: 'Added weight (kg)', tut: 'Time under tension (s)', rest: 'Rest (s)',
    sets: 'Sets / reps', addSet: 'Add set', save: 'Save', saveNext: 'Save & next',
    pickExercise: 'Exercise', metric: 'Metric', value: 'Value', showAll: "Show all users' data",
    programName: 'Program name', programContent: 'Program',
    saved: 'Saved', saveError: 'Save failed', bestPerf: 'Best performances',
    noEx: 'Select an exercise', restHint: 'Rest default: last used for this exercise'
  },
  fr: {
    loginPrompt: 'Connectez-vous avec votre compte Google pour continuer.',
    tabWorkout: 'Séance', tabDashboard: 'Progrès', tabMeasurements: 'Mensurations', tabProgram: 'Programme',
    exercise: 'Exercice', favorite: 'Favori', newExercise: 'Nouvel exercice', add: 'Ajouter',
    date: 'Date', weight: 'Poids ajouté (kg)', tut: 'Temps sous tension (s)', rest: 'Repos (s)',
    sets: 'Séries / reps', addSet: 'Ajouter une série', save: 'Enregistrer', saveNext: 'Enregistrer + suivant',
    pickExercise: 'Exercice', metric: 'Mesure', value: 'Valeur', showAll: "Voir les données de tous les utilisateurs",
    programName: 'Nom du programme', programContent: 'Programme',
    saved: 'Enregistré', saveError: "Échec de l'enregistrement", bestPerf: 'Meilleures performances',
    noEx: 'Choisissez un exercice', restHint: 'Repos par défaut : dernier utilisé pour cet exercice'
  }
};
function t(k) { return (I18N[state.lang] || I18N.en)[k] || I18N.en[k] || k; }
function applyI18n() {
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.getElementById('ex-search').placeholder = state.lang === 'fr' ? 'Tapez pour chercher...' : 'Type to search...';
  document.getElementById('lang-btn').textContent = state.lang === 'fr' ? 'EN' : 'FR';
}

/* ==== API ==== */
async function api(action, payload = {}) {
  const body = JSON.stringify({ token: state.token, action, payload });
  const res = await fetch(CONFIG.scriptUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' }, // avoids CORS preflight with Apps Script
    body,
    redirect: 'follow'
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'API error');
  return data.data;
}

/* ==== Google Identity Services ==== */
function initAuth() {
  const target = document.getElementById('app-view').classList.contains('hidden')
    ? 'login-gbtn' : 'gbtn';
  if (target === 'login-gbtn') document.getElementById('login-view').classList.remove('hidden');
  if (!window.google || !google.accounts || !google.accounts.id) {
    setTimeout(initAuth, 200); return;
  }
  google.accounts.id.initialize({
    client_id: CONFIG.clientId,
    callback: async (resp) => {
      state.token = resp.credential;
      try {
        state.user = await api('init');
        startApp();
      } catch (e) {
        showFatal('Access denied: ' + e.message + '. Ask the sheet owner to add your email to the Users tab.');
      }
    }
  });
  google.accounts.id.renderButton(document.getElementById(target), { theme: 'outline', size: 'large' });
  const saved = sessionStorage.getItem('wt_token');
  if (saved) { state.token = saved; api('init').then(u => { state.user = u; startApp(); }).catch(() => sessionStorage.removeItem('wt_token')); }
}
function showFatal(msg) {
  const el = document.getElementById('save-msg');
  document.getElementById('login-view').classList.remove('hidden');
  el.textContent = msg; el.classList.add('error');
}

async function startApp() {
  sessionStorage.setItem('wt_token', state.token);
  document.getElementById('login-view').classList.add('hidden');
  document.getElementById('app-view').classList.remove('hidden');
  document.getElementById('user-name').textContent = state.user.name;
  document.getElementById('logout-btn').classList.remove('hidden');
  if (state.user.role === 'admin') document.getElementById('admin-bar').classList.remove('hidden');
  document.getElementById('entry-date').value = new Date().toISOString().slice(0, 10);
  document.getElementById('meas-date').value = new Date().toISOString().slice(0, 10);
  addSetRow(3);
  await refreshExercises();
  fillDashboardSelect();
  loadPrograms();
  loadMeasurements();
}

function logout() {
  sessionStorage.removeItem('wt_token');
  location.reload();
}

/* ==== Exercise combobox ==== */
async function refreshExercises() {
  const d = await api('getExercises');
  state.exercises = d.exercises;
  state.favorites = d.favorites;
  renderExList('');
}
function renderExList(filter) {
  const list = document.getElementById('ex-list');
  const favs = state.favorites;
  const norm = filter.trim().toLowerCase();
  const items = state.exercises.filter(e => e.toLowerCase().includes(norm));
  items.sort((a, b) => favs.includes(b) - favs.includes(a) || a.localeCompare(b));
  list.innerHTML = '';
  items.forEach(name => {
    const div = document.createElement('div');
    div.textContent = (favs.includes(name) ? '\u2605 ' : '') + name;
    div.onclick = () => selectExercise(name);
    list.appendChild(div);
  });
  list.classList.remove('hidden');
}
async function selectExercise(name) {
  state.selectedExercise = name;
  document.getElementById('ex-search').value = name;
  document.getElementById('ex-list').classList.add('hidden');
  document.getElementById('fav-btn').innerHTML = (state.favorites.includes(name) ? '\u2605 ' : '\u2606 ') + t('favorite');
  const d = await api('getExerciseContext', { exercise: name });
  renderBestPerf(d.best, d.lastRest, d.history);
  document.getElementById('entry-rest').value = d.lastRest || '';
}
function renderBestPerf(best, lastRest, history) {
  const el = document.getElementById('best-perf');
  if (!best || best.length === 0) { el.innerHTML = '<em>' + t('noEx') + '</em>'; return; }
  let html = '<b>' + t('bestPerf') + ':</b><ul>';
  best.forEach(b => { html += `<li>${b.reps} reps &rarr; <b>${b.weight}</b> kg (${b.date})</li>`; });
  html += '</ul>';
  el.innerHTML = html;
}
document.getElementById('ex-search').addEventListener('input', e => renderExList(e.target.value));
document.getElementById('ex-search').addEventListener('focus', e => renderExList(e.target.value));
document.addEventListener('click', e => {
  if (!e.target.closest('.combobox')) document.getElementById('ex-list').classList.add('hidden');
});

document.getElementById('fav-btn').onclick = async () => {
  const name = state.selectedExercise;
  if (!name) return;
  await api('toggleFavorite', { exercise: name });
  await refreshExercises();
  document.getElementById('fav-btn').innerHTML = (state.favorites.includes(name) ? '\u2605 ' : '\u2606 ') + t('favorite');
};

document.getElementById('new-ex-btn').onclick = () => document.getElementById('new-ex-row').classList.toggle('hidden');
document.getElementById('new-ex-save').onclick = async () => {
  const name = document.getElementById('new-ex-name').value.trim();
  if (!name) return;
  await api('addExercise', { name });
  document.getElementById('new-ex-row').classList.add('hidden');
  document.getElementById('new-ex-name').value = '';
  await refreshExercises();
  selectExercise(name);
};

/* ==== Sets ==== */
function addSetRow(reps = '') {
  const c = document.getElementById('sets-container');
  const row = document.createElement('div');
  row.className = 'setrow';
  row.innerHTML = `<span class="setnum"></span><input type="number" class="set-reps" min="0" placeholder="reps">
                   <input type="number" class="set-weight" step="0.5" placeholder="kg (opt.)">
                   <button class="del-set">x</button>`;
  row.querySelector('.set-reps').value = reps;
  row.querySelector('.del-set').onclick = () => row.remove();
  c.appendChild(row);
  renumberSets();
}
function renumberSets() {
  document.querySelectorAll('.setrow').forEach((r, i) => r.querySelector('.setnum').textContent = (i + 1));
}
document.getElementById('add-set-btn').onclick = () => addSetRow();

/* ==== Save entry ==== */
async function saveEntry(next) {
  const ex = state.selectedExercise;
  if (!ex) return;
  const sets = [...document.querySelectorAll('.setrow')].map(r => ({
    reps: parseInt(r.querySelector('.set-reps').value) || 0,
    weight: r.querySelector('.set-weight').value === '' ? null : parseFloat(r.querySelector('.set-weight').value)
  })).filter(s => s.reps > 0);
  if (sets.length === 0) return;
  await api('saveEntry', {
    date: document.getElementById('entry-date').value,
    exercise: ex,
    weight: parseFloat(document.getElementById('entry-weight').value) || 0,
    tut: parseInt(document.getElementById('entry-tut').value) || 0,
    rest: parseInt(document.getElementById('entry-rest').value) || 0,
    sets
  });
  document.getElementById('save-msg').textContent = t('saved');
  setTimeout(() => document.getElementById('save-msg').textContent = '', 2000);
  if (next) {
    document.getElementById('sets-container').innerHTML = '';
    addSetRow(3);
    document.getElementById('ex-search').value = '';
    state.selectedExercise = null;
    document.getElementById('best-perf').innerHTML = '';
  }
  fillDashboardSelect();
}
document.getElementById('save-entry-btn').onclick = () => saveEntry(false);
document.getElementById('save-next-btn').onclick = () => saveEntry(true);

/* ==== Dashboard ==== */
async function fillDashboardSelect() {
  const sel = document.getElementById('dash-ex-select');
  sel.innerHTML = '';
  state.exercises.forEach(e => {
    const o = document.createElement('option'); o.textContent = e; sel.appendChild(o);
  });
  if (sel.options.length) loadDashboard();
}
async function loadDashboard() {
  const ex = document.getElementById('dash-ex-select').value;
  const all = document.getElementById('show-all-users').checked && state.user.role === 'admin';
  const d = await api('getEntries', { exercise: ex, all });
  drawEstRepChart(d.entries, ex);
  drawVolumeChart(d.entries, ex);
}
function drawEstRepChart(entries, ex) {
  const points = entries.map(e => ({
    x: e.date,
    y: e.sets.reduce((m, s) => Math.max(m, (s.weight != null ? s.weight : e.weight) + s.reps / 10), 0),
    label: e.sets.map(s => `${s.reps}x${s.weight}kg`).join(' ')
  }));
  renderLine('chart-est-rep', ex + ' - Est. 1RM (weight + reps/10)', points);
}
function drawVolumeChart(entries, ex) {
  const byDate = {};
  entries.forEach(e => {
    const v = e.sets.reduce((sum, s) => sum + s.reps * (s.weight || 0), 0);
    byDate[e.date] = (byDate[e.date] || 0) + v;
  });
  const points = Object.keys(byDate).sort().map(d => ({ x: d, y: byDate[d] }));
  renderLine('chart-volume', ex + ' - Volume (kg)', points);
}
function renderLine(canvasId, label, points) {
  const ctx = document.getElementById(canvasId).getContext('2d');
  if (state.charts[canvasId]) state.charts[canvasId].destroy();
  points.sort((a, b) => a.x.localeCompare(b.x));
  state.charts[canvasId] = new Chart(ctx, {
    type: 'line',
    data: { labels: points.map(p => p.x),
      datasets: [{ label, data: points.map(p => p.y), fill: false, tension: 0.2 }] },
    options: { scales: { x: { ticks: { maxRotation: 45 } } } }
  });
}
document.getElementById('dash-ex-select').onchange = loadDashboard;
document.getElementById('show-all-users').onchange = loadDashboard;

/* ==== Measurements ==== */
document.getElementById('save-meas-btn').onclick = async () => {
  await api('saveMeasurement', {
    date: document.getElementById('meas-date').value,
    metric: document.getElementById('meas-metric').value,
    value: parseFloat(document.getElementById('meas-value').value)
  });
  document.getElementById('meas-msg').textContent = t('saved');
  setTimeout(() => document.getElementById('meas-msg').textContent = '', 2000);
  loadMeasurements();
};
async function loadMeasurements() {
  const all = document.getElementById('show-all-users').checked && state.user.role === 'admin';
  const d = await api('getMeasurements', { all });
  const byMetric = {};
  d.measurements.forEach(m => {
    (byMetric[m.metric] = byMetric[m.metric] || []).push(m);
  });
  const ctx = document.getElementById('chart-meas').getContext('2d');
  if (state.charts['chart-meas']) state.charts['chart-meas'].destroy();
  const datasets = Object.keys(byMetric).map(k => {
    const arr = byMetric[k].sort((a, b) => a.date.localeCompare(b.date));
    return { label: k, data: arr.map(m => m.value), fill: false, tension: 0.2 };
  });
  const first = byMetric[Object.keys(byMetric)[0]] || [];
  first.sort((a, b) => a.date.localeCompare(b.date));
  state.charts['chart-meas'] = new Chart(ctx, {
    type: 'line',
    data: { labels: first.map(m => m.date), datasets }
  });
}

/* ==== Program ==== */
document.getElementById('save-prog-btn').onclick = async () => {
  const name = document.getElementById('prog-name').value.trim();
  const content = document.getElementById('prog-content').value;
  if (!name) return;
  await api('saveProgram', { name, content });
  loadPrograms();
};
async function loadPrograms() {
  const d = await api('getPrograms');
  const el = document.getElementById('prog-list');
  el.innerHTML = '';
  d.programs.slice(-5).reverse().forEach(p => {
    const div = document.createElement('div');
    div.className = 'prog-item';
    div.innerHTML = `<b>${p.name}</b> <small>(${p.date})</small><pre>${p.content}</pre>`;
    el.appendChild(div);
  });
}

/* ==== Tabs / misc ==== */
document.querySelectorAll('.tab').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tabpane').forEach(p => p.classList.add('hidden'));
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.remove('hidden');
    if (btn.dataset.tab === 'measurements') loadMeasurements();
    if (btn.dataset.tab === 'dashboard') loadDashboard();
  };
});
document.getElementById('lang-btn').onclick = () => {
  state.lang = state.lang === 'fr' ? 'en' : 'fr';
  localStorage.setItem('wt_lang', state.lang);
  applyI18n();
};
document.getElementById('logout-btn').onclick = logout;
state.lang = localStorage.getItem('wt_lang') || 'fr';
applyI18n();
initAuth();
