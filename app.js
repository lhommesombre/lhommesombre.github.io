/* ==== CONFIG: fill these two after deployment ==== */
const CONFIG = {
  clientId: '219406521266-o9skbf649f6p26q4sna9ve720jr4tmvg.apps.googleusercontent.com',
  scriptUrl: 'https://script.google.com/macros/s/AKfycbxgKPbC7gL2IEHFuKwiDAhZ8Z5xBZ7trDT9ih4P8icKPlUhlpntU7dT6Gkp7bzluJRe/exec'
};

let state = {
  token: null, user: null, users: [], exercises: [], favorites: [],
  selectedExercise: null, lang: 'fr', charts: {}, scope: 'self',
  history: [], journal: []
};

/* ==== i18n ==== */
const I18N = {
  en: {
    loginPrompt: 'Sign in with your Google account to continue.',
    tabWorkout: 'Workout', tabJournal: 'Journal', tabDashboard: 'Dashboard',
    tabMeasurements: 'Measurements', tabProgram: 'Program',
    exercise: 'Exercise', favorite: 'Favorite', newExercise: 'New exercise', add: 'Add',
    date: 'Date', weight: 'Added weight (kg)', tut: 'Time under tension (s)', rest: 'Rest (s)',
    sets: 'Sets / reps', addSet: 'Add set', save: 'Save', saveNext: 'Save & next',
    pickExercise: 'Exercise', metric: 'Metric', value: 'Value',
    viewing: 'Viewing', viewingAll: 'All users', viewingMe: 'Me',
    setsCol: 'Sets', weightCol: 'Weight (kg)', tutCol: 'TUT (s)', restCol: 'Rest (s)', volumeCol: 'Volume',
    from: 'From', to: 'To', range: 'Range', r3m: 'Last 3 months', r6m: 'Last 6 months', r12m: 'Last 12 months', rall: 'All time',
    programName: 'Program name', programContent: 'Program',
    saved: 'Saved', bestPerf: 'Best performances (last 3 months)',
    bestSets: 'Sets', bestTotal: 'Total reps', bestDetail: 'Session', noEx: 'Select an exercise',
    anyWeight: 'Any weight', anyTut: 'Any TUT',
    noEntries: 'No entries for these filters.',
    allEx: 'All exercises',
    filterWeight: 'Weight', filterTut: 'TUT', allWeights: 'All weights', allTuts: 'All TUT',
    pieTitle: 'Volume by exercise', editEntry: 'Edit entry', setsHint: 'Sets (reps, comma separated)',
    cancel: 'Cancel', delete: 'Delete', actions: 'Actions', editSaved: 'Entry updated',
    confirmDelete: 'Delete this entry?', sessionLegend: 'session', anySession: 'All sessions',
    recentLegend: 'orange = 3 most recent sessions', recordLegend: 'green = all-time best',
    captionWeight: 'kg', captionTut: 's TUT', captionRest: 's rest'
  },
  fr: {
    loginPrompt: 'Connectez-vous avec votre compte Google pour continuer.',
    tabWorkout: 'Séance', tabJournal: 'Journal', tabDashboard: 'Progrès',
    tabMeasurements: 'Mensurations', tabProgram: 'Programme',
    exercise: 'Exercice', favorite: 'Favori', newExercise: 'Nouvel exercice', add: 'Ajouter',
    date: 'Date', weight: 'Poids ajouté (kg)', tut: 'Temps sous tension (s)', rest: 'Repos (s)',
    sets: 'Séries / reps', addSet: 'Ajouter une série', save: 'Enregistrer', saveNext: 'Enregistrer + suivant',
    pickExercise: 'Exercice', metric: 'Mesure', value: 'Valeur',
    viewing: 'Voir', viewingAll: 'Tous les utilisateurs', viewingMe: 'Moi',
    setsCol: 'Séries', weightCol: 'Poids (kg)', tutCol: 'TUT (s)', restCol: 'Repos (s)', volumeCol: 'Volume',
    from: 'Du', to: 'Au', range: 'Période', r3m: '3 derniers mois', r6m: '6 derniers mois', r12m: '12 derniers mois', rall: 'Tout',
    programName: 'Nom du programme', programContent: 'Programme',
    saved: 'Enregistré', bestPerf: 'Meilleures performances (3 derniers mois)',
    bestSets: 'Séries', bestTotal: 'Total reps', bestDetail: 'Séance', noEx: 'Choisissez un exercice',
    anyWeight: 'Tous poids', anyTut: 'Tous TUT',
    noEntries: 'Aucune entrée pour ces filtres.',
    allEx: 'Tous les exercices',
    filterWeight: 'Poids', filterTut: 'TUT', allWeights: 'Tous poids', allTuts: 'Tous TUT',
    pieTitle: 'Volume par exercice', editEntry: 'Modifier l\'entrée', setsHint: 'Séries (reps, séparées par des virgules)',
    cancel: 'Annuler', delete: 'Supprimer', actions: 'Actions', editSaved: 'Entrée mise à jour',
    confirmDelete: 'Supprimer cette entrée ?', sessionLegend: 'séance',
    recentLegend: 'orange = 3 dernières séances', recordLegend: 'vert = record absolu',
    captionWeight: 'kg', captionTut: 's TUT', captionRest: 's repos'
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
  if (state.user.role === 'admin' && state.user.users) {
    state.users = state.user.users;
    const sel = document.getElementById('user-scope');
    sel.innerHTML = '';
    const mk = (v, label) => { const o = document.createElement('option'); o.value = v; o.textContent = label; sel.appendChild(o); };
    mk('self', t('viewingMe'));
    mk('all', t('viewingAll'));
    state.users.forEach(u => mk(u.email, u.name ? u.name + ' (' + u.email + ')' : u.email));
    document.getElementById('admin-bar').classList.remove('hidden');
  }
  document.getElementById('entry-date').value = new Date().toISOString().slice(0, 10);
  document.getElementById('meas-date').value = new Date().toISOString().slice(0, 10);
  addSetRow(3);
  await refreshExercises();
  fillSelect('dash-ex-select');
  fillSelect('journal-ex', true);
  fillDashboard();
  fillJournal();
  loadPrograms();
  loadMeasurements();
}

function logout() {
  sessionStorage.removeItem('wt_token');
  location.reload();
}

/* scope = which user's data to display (self / all / an email) */
function scopePayload() {
  return { scope: state.scope };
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
  const d = await api('getExerciseContext', Object.assign({ exercise: name }, scopePayload()));
  state.history = d.history;
  renderBestPerf();
  document.getElementById('entry-rest').value = d.lastRest || '';
}
function renderBestPerf() {
  const el = document.getElementById('best-perf');
  const hist = state.history;
  if (!state.selectedExercise || hist.length === 0) { el.innerHTML = '<em>' + t('noEx') + '</em>'; return; }

  // keep current filter selections across re-renders
  const prevW = el.querySelector('#bp-weight') ? el.querySelector('#bp-weight').value : '';
  const prevT = el.querySelector('#bp-tut') ? el.querySelector('#bp-tut').value : '';

  const weights = [...new Set(hist.map(e => e.weight))].sort((a, b) => a - b);
  const tuts = [...new Set(hist.map(e => e.tut))].sort((a, b) => a - b);
  const wFilter = prevW === '' ? null : Number(prevW);
  const tFilter = prevT === '' ? null : Number(prevT);

  const cutoff = monthsAgoDate(3);
  const recent = hist.filter(e => e.date >= cutoff)
                     .filter(e => wFilter === null || e.weight === wFilter)
                     .filter(e => tFilter === null || e.tut === tFilter);
  const bestBySets = {};
  recent.forEach(e => {
    const n = e.sets.length;
    const total = e.sets.reduce((s, x) => s + x.reps, 0);
    if (!bestBySets[n] || total > bestBySets[n].total) bestBySets[n] = { n, total, e };
  });
  const rows = Object.values(bestBySets).sort((a, b) => a.n - b.n);

  const opts = (values, anyLabel, cur) => {
    let s = `<option value="">${anyLabel}</option>`;
    values.forEach(v => { s += `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${v}</option>`; });
    return s;
  };
  let html = `<b>${t('bestPerf')}</b>
    <div class="bp-filters">
      <select id="bp-weight">${opts(weights, t('anyWeight'), prevW)}</select>
      <select id="bp-tut">${opts(tuts, t('anyTut'), prevT)}</select>
    </div>
    <table class="bp-table"><thead><tr>
      <th>${t('bestSets')}</th><th>${t('bestTotal')}</th><th>${t('bestDetail')}</th>
      <th>${t('weightCol')}</th><th>${t('tutCol')}</th><th>${t('date')}</th>
    </tr></thead><tbody>`;
  rows.forEach(r => {
    html += `<tr><td>${r.n}</td><td><b>${r.total}</b></td><td>${r.e.sets.map(s => s.reps).join(' x ')}</td>
      <td>${r.e.weight}</td><td>${r.e.tut || ''}</td><td>${r.e.date}</td></tr>`;
  });
  if (rows.length === 0) html += `<tr><td colspan="6">${t('noEntries')}</td></tr>`;
  html += '</tbody></table>';
  el.innerHTML = html;
  el.querySelector('#bp-weight').onchange = renderBestPerf;
  el.querySelector('#bp-tut').onchange = renderBestPerf;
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
  fillSelect('dash-ex-select');
  fillSelect('journal-ex', true);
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
    state.history = [];
    document.getElementById('best-perf').innerHTML = '';
  }
  fillSelect('dash-ex-select');
  fillSelect('journal-ex', true);
  fillJournal();
}
document.getElementById('save-entry-btn').onclick = () => saveEntry(false);
document.getElementById('save-next-btn').onclick = () => saveEntry(true);

/* ==== Shared: fill an exercise <select> ==== */
function fillSelect(id, withAll = false) {
  const sel = document.getElementById(id);
  const cur = sel.value;
  sel.innerHTML = '';
  if (withAll) { const a = document.createElement('option'); a.value = ''; a.textContent = t('allEx'); sel.appendChild(a); }
  state.exercises.forEach(e => { const o = document.createElement('option'); o.value = e; o.textContent = e; sel.appendChild(o); });
  if (cur && [...sel.options].some(o => o.value === cur)) sel.value = cur;
}

/* ==== Journal ==== */
async function fillJournal() {
  const ex = document.getElementById('journal-ex').value;
  const from = document.getElementById('journal-from').value;
  const to = document.getElementById('journal-to').value;
  const p = Object.assign({ exercise: ex || null, from: from || null, to: to || null }, scopePayload());
  const d = await api('getEntries', p);
  const entries = d.entries.slice().reverse(); // newest first
  state.journal = entries;
  const tbody = document.querySelector('#journal-table tbody');
  tbody.innerHTML = '';
  entries.forEach(e => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${e.date}</td><td>${e.exercise}</td>
      <td>${e.sets.map(s => s.reps).join(' x ')}</td>
      <td>${e.weight || ''}</td><td>${e.tut || ''}</td><td>${e.rest || ''}</td><td>${e.volume || ''}</td>
      <td><button class="ghost edit-btn">${t('editEntry').split(' ')[0]}</button></td>`;
    tr.querySelector('.edit-btn').onclick = () => openEdit(e);
    tbody.appendChild(tr);
  });
  document.getElementById('journal-count').textContent = entries.length + ' ' + (entries.length === 1 ? 'entry' : 'entries');
}
document.getElementById('journal-ex').onchange = fillJournal;
document.getElementById('journal-from').onchange = fillJournal;
document.getElementById('journal-to').onchange = fillJournal;

/* ==== Journal edit / delete ==== */
function openEdit(e) {
  const p = document.getElementById('edit-panel');
  document.getElementById('edit-row').value = e.row;
  document.getElementById('edit-date').value = e.date;
  fillSelect('edit-exercise');
  document.getElementById('edit-exercise').value = e.exercise;
  document.getElementById('edit-sets').value = e.sets.map(s => s.reps).join(', ');
  document.getElementById('edit-weight').value = e.weight || 0;
  document.getElementById('edit-tut').value = e.tut || 0;
  document.getElementById('edit-rest').value = e.rest || 0;
  document.getElementById('edit-msg').textContent = '';
  p.classList.remove('hidden');
  p.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
document.getElementById('edit-cancel').onclick = () => document.getElementById('edit-panel').classList.add('hidden');
document.getElementById('edit-save').onclick = async () => {
  const sets = document.getElementById('edit-sets').value.split(',')
    .map(s => parseInt(s.trim())).filter(n => n > 0)
    .map(reps => ({ reps, weight: null }));
  if (sets.length === 0) return;
  await api('updateEntry', {
    row: Number(document.getElementById('edit-row').value),
    date: document.getElementById('edit-date').value,
    exercise: document.getElementById('edit-exercise').value,
    weight: parseFloat(document.getElementById('edit-weight').value) || 0,
    tut: parseInt(document.getElementById('edit-tut').value) || 0,
    rest: parseInt(document.getElementById('edit-rest').value) || 0,
    sets
  });
  document.getElementById('edit-msg').textContent = t('editSaved');
  document.getElementById('edit-panel').classList.add('hidden');
  fillJournal();
  fillSelect('dash-ex-select');
  fillSelect('journal-ex', true);
  loadDashboard();
};
document.getElementById('edit-delete').onclick = async () => {
  if (!confirm(t('confirmDelete'))) return;
  await api('deleteEntry', { row: Number(document.getElementById('edit-row').value) });
  document.getElementById('edit-panel').classList.add('hidden');
  fillJournal();
  fillSelect('dash-ex-select');
  fillSelect('journal-ex', true);
  loadDashboard();
};

/* ==== Dashboard ==== */
function monthsAgoDate(n) {
  const d = new Date(); d.setMonth(d.getMonth() - n);
  return d.toISOString().slice(0, 10);
}
async function loadDashboard() {
  const ex = document.getElementById('dash-ex-select').value;
  if (!ex) return;
  const p = Object.assign({ exercise: ex }, scopePayload());
  const d = await api('getEntries', p);
  const allEntries = d.entries;

  // weight / TUT filter dropdowns (distinct values among this exercise's entries)
  const fillFilter = (id, values, anyLabel) => {
    const sel = document.getElementById(id);
    const cur = sel.value;
    sel.innerHTML = `<option value="">${anyLabel}</option>` +
      values.map(v => `<option value="${v}">${v}</option>`).join('');
    sel.value = values.map(String).includes(cur) ? cur : '';
  };
  fillFilter('dash-weight', [...new Set(allEntries.map(e => e.weight))].sort((a, b) => a - b), t('allWeights'));
  fillFilter('dash-tut', [...new Set(allEntries.map(e => e.tut))].sort((a, b) => a - b), t('allTuts'));

  const rangeV = document.getElementById('dash-range').value;
  const cutoff = rangeV === 'all' ? null : monthsAgoDate(Number(rangeV));
  const wF = document.getElementById('dash-weight').value;
  const tF = document.getElementById('dash-tut').value;
  let entries = allEntries.filter(e => (!cutoff || e.date >= cutoff))
                          .filter(e => wF === '' || e.weight === Number(wF))
                          .filter(e => tF === '' || e.tut === Number(tF));

  // all-time best single set (any date) for the record marker
  const record = allEntries.reduce((m, e) => Math.max(m, ...e.sets.map(s => s.reps)), 0);
  drawRepsChart(entries, record);
  drawPie(allEntries, cutoff);
}
document.getElementById('dash-weight').onchange = loadDashboard;
document.getElementById('dash-tut').onchange = loadDashboard;
function drawRepsChart(entries, record) {
  const cap = document.getElementById('dash-caption');
  try {
    if (typeof Chart === 'undefined') throw new Error('Chart.js library not loaded (cdn.jsdelivr.net blocked?)');
    const ctx = document.getElementById('chart-reps').getContext('2d');
    if (state.charts['chart-reps']) state.charts['chart-reps'].destroy();
    entries.sort((a, b) => a.date.localeCompare(b.date));
    const maxSets = entries.reduce((m, e) => Math.max(m, e.sets.length), 0);
    const labels = Array.from({ length: maxSets }, (_, i) => String(i + 1)); // x axis: set number
    const last3 = entries.slice(-3);
    const palette = ['#2563eb', '#7c3aed', '#0891b2', '#db2777', '#65a30d', '#ca8a04', '#dc2626', '#0d9488'];
    const datasets = entries.map((e, i) => {
      const data = Array.from({ length: maxSets }, (_, s) => (e.sets[s] ? e.sets[s].reps : null));
      const isRecord = record > 0 && e.sets.some(s => s.reps === record);
      const color = isRecord ? '#16a34a' : last3.includes(e) ? '#f97316' : palette[i % palette.length];
      return {
        label: `${e.date} - ${e.weight || 0}${t('captionWeight')} - ${e.tut || 0}${t('captionTut')}`,
        data,
        borderColor: color,
        pointBackgroundColor: color,
        pointRadius: 4, tension: 0.15, fill: false
      };
    });
    state.charts['chart-reps'] = new Chart(ctx, {
      type: 'line',
      data: { labels, datasets },
      options: {
        scales: { x: { title: { display: true, text: state.lang === 'fr' ? 'Numéro de série' : 'Set number' } },
                  y: { title: { display: true, text: 'Reps' }, beginAtZero: true } },
        plugins: { legend: { labels: { boxWidth: 12 } } }
      }
    });
    cap.textContent = `${t('recentLegend')} - ${t('recordLegend')} (${record})`;
  } catch (err) {
    cap.textContent = 'Chart error: ' + err.message;
  }
}
function drawPie(allEntries, cutoff) {
  if (typeof Chart === 'undefined') return;
  const ctx = document.getElementById('chart-pie').getContext('2d');
  if (state.charts['chart-pie']) state.charts['chart-pie'].destroy();
  const inRange = cutoff ? allEntries.filter(e => e.date >= cutoff) : allEntries;
  const byEx = {};
  inRange.forEach(e => {
    const v = e.sets.reduce((s, x) => s + x.reps * (x.weight || 0), 0);
    byEx[e.exercise] = (byEx[e.exercise] || 0) + v;
  });
  const labels = Object.keys(byEx).sort((a, b) => byEx[b] - byEx[a]);
  const palette = ['#2563eb', '#7c3aed', '#0891b2', '#db2777', '#65a30d', '#ca8a04', '#dc2626', '#0d9488', '#4f46e5', '#be185d'];
  state.charts['chart-pie'] = new Chart(ctx, {
    type: 'pie',
    data: { labels, datasets: [{ data: labels.map(l => byEx[l]), backgroundColor: labels.map((_, i) => palette[i % palette.length]) }] },
    options: { plugins: { legend: { position: 'right' } } }
  });
}
document.getElementById('dash-ex-select').onchange = loadDashboard;
document.getElementById('dash-range').onchange = loadDashboard;
async function fillDashboard() { await loadDashboard(); }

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
  if (typeof Chart === 'undefined') return;
  const d = await api('getMeasurements', scopePayload());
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
    if (btn.dataset.tab === 'journal') fillJournal();
    if (btn.dataset.tab === 'workout' && state.selectedExercise) selectExercise(state.selectedExercise);
  };
});
document.getElementById('user-scope').onchange = async () => {
  state.scope = document.getElementById('user-scope').value;
  if (state.selectedExercise) await selectExercise(state.selectedExercise);
  loadDashboard();
  fillJournal();
  loadMeasurements();
};
document.getElementById('lang-btn').onclick = () => {
  state.lang = state.lang === 'fr' ? 'en' : 'fr';
  localStorage.setItem('wt_lang', state.lang);
  applyI18n();
  if (state.selectedExercise) renderBestPerf();
};
document.getElementById('logout-btn').onclick = logout;
state.lang = localStorage.getItem('wt_lang') || 'fr';
applyI18n();
initAuth();
