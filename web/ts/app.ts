// Main Keisha GUI controller: renders the dashboard from server catalog/state,
// wires the Background/theme controls, and runs the chat + slash-command prompt.

interface Skill { n: number; cmd: string; category: string; purpose: string; }
interface Theme { id: string; label: string; bg: string; accent: string; glow: string; wall: string; }
interface Catalog {
  modelProviders: { id: string; label: string }[];
  searchProviders: { id: string; label: string }[];
  themes: Theme[];
  accents: string[];
  skills: Skill[];
  integrations: string[];
}
interface State {
  configured: boolean;
  user: { username: string };
  theme: string;
  accent: string;
  themesEnabled: boolean;
}

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const starfield = (window as any).keishaStarfield;

let catalog: Catalog;
let state: State;
let mode: 'Interactive' | 'Plan' | 'Build' = 'Interactive';

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...init });
  return res.json() as Promise<T>;
}

function applyTheme(t: Theme, accent?: string): void {
  const root = document.documentElement.style;
  root.setProperty('--bg', t.bg);
  root.setProperty('--accent', accent ?? t.accent);
  root.setProperty('--glow', t.glow);
  document.body.style.background = t.wall;
  document.body.style.backgroundAttachment = 'fixed';
  $('theme-name').textContent = t.label;
}

function iconFor(name: string): string {
  return name.replace(/[^A-Za-z]/g, '').slice(0, 1).toUpperCase() || '•';
}

function renderIntegrations(): void {
  const host = $('integrations');
  host.innerHTML = '';
  for (const name of catalog.integrations) {
    const row = document.createElement('div');
    row.className = 'integration';
    row.innerHTML = `<div class="ico">${iconFor(name)}</div><div class="name">${name}</div><div class="status">Connected</div>`;
    host.appendChild(row);
  }
}

function renderCommands(): void {
  const host = $('cmd-cats');
  host.innerHTML = '';
  const cats = [...new Set(catalog.skills.map((s) => s.category))];
  for (const cat of cats) {
    const col = document.createElement('div');
    col.className = 'cmd-cat';
    const items = catalog.skills.filter((s) => s.category === cat);
    col.innerHTML = `<h4>${cat}</h4>` + items.map((s) =>
      `<div class="cmd" data-cmd="${s.cmd}" title="${s.purpose.replace(/"/g, '&quot;')}">
         <span class="n">${String(s.n).padStart(2, '0')}</span><span class="name">${s.cmd}</span>
       </div>`).join('');
    host.appendChild(col);
  }
  host.querySelectorAll<HTMLElement>('.cmd').forEach((el) => {
    el.addEventListener('click', () => {
      const input = $('input') as HTMLInputElement;
      input.value = '/' + el.dataset.cmd + ' ';
      input.focus();
      updateSlash();
    });
  });
  $('cmd-count').textContent = String(catalog.skills.length);
  $('cmd-total').textContent = String(catalog.skills.length);
  $('sb-skills').textContent = String(catalog.skills.length);
}

function renderThemes(): void {
  const host = $('themes');
  host.innerHTML = '';
  for (const t of catalog.themes) {
    const el = document.createElement('div');
    el.className = 'theme-swatch' + (t.id === state.theme ? ' active' : '');
    el.style.background = t.wall;
    el.textContent = t.label;
    el.addEventListener('click', async () => {
      state.theme = t.id;
      state.accent = t.accent; // adopt the theme's accent so the whole UI recolors cohesively
      applyTheme(t);
      host.querySelectorAll('.theme-swatch').forEach((s) => s.classList.remove('active'));
      el.classList.add('active');
      renderAccents();
      await api('/api/prefs', { method: 'POST', body: JSON.stringify({ theme: t.id, accent: t.accent }) });
    });
    host.appendChild(el);
  }
}

function renderAccents(): void {
  const host = $('accents');
  host.innerHTML = '';
  for (const c of catalog.accents) {
    const d = document.createElement('div');
    d.className = 'accent-dot' + (c === state.accent ? ' active' : '');
    d.style.background = c;
    d.addEventListener('click', async () => {
      state.accent = c;
      document.documentElement.style.setProperty('--accent', c);
      host.querySelectorAll('.accent-dot').forEach((s) => s.classList.remove('active'));
      d.classList.add('active');
      await api('/api/prefs', { method: 'POST', body: JSON.stringify({ accent: c }) });
    });
    host.appendChild(d);
  }
}

function renderActivity(): void {
  const rows = [
    { c: '#ec4899', label: 'ai-image "neon logo"', t: '12:54:02' },
    { c: '#22d3ee', label: 'connect canva', t: '12:53:44' },
    { c: '#34d399', label: 'new-project "Brand Kit"', t: '12:52:19' },
    { c: '#eab308', label: 'sync google-drive', t: '12:51:33' },
    { c: '#3b82f6', label: 'code generate app.js', t: '12:49:05' },
  ];
  $('activity').innerHTML = rows.map((r) =>
    `<div class="row"><span class="bullet" style="background:${r.c}"></span>
       <span class="label">${r.label}</span><span class="time">${r.t}</span></div>`).join('');
}

function renderQuick(): void {
  const actions = [
    ['▤', 'New Project', '/new-project'], ['✦', 'AI Image', '/ai-image'],
    ['◈', 'Canva Design', '/design-canva'], ['✎', 'Figma File', '/design-figma'],
    ['⌥', 'GitHub Repo', '/connect github'], ['▦', 'Docs', '/docs'],
    ['▥', 'Templates', '/templates'], ['⚙', 'Settings', 'setup'],
  ];
  $('quick').innerHTML = actions.map(([ico, label]) =>
    `<div class="qa" data-cmd="${label}"><span class="ico">${ico}</span><span>${label}</span></div>`).join('');
  $('quick').querySelectorAll<HTMLElement>('.qa').forEach((el, i) => {
    el.addEventListener('click', () => {
      const cmd = actions[i][2];
      if (cmd === 'setup') { window.location.href = '/setup'; return; }
      const input = $('input') as HTMLInputElement;
      input.value = cmd + ' ';
      input.focus();
    });
  });
}

function wireBackgroundControls(): void {
  const opacity = $('opacity') as HTMLInputElement;
  opacity.addEventListener('input', () => {
    $('opacity-val').textContent = opacity.value + '%';
    starfield?.setOpacity(Number(opacity.value) / 100);
  });
  ($('animation') as HTMLSelectElement).addEventListener('change', (e) => {
    starfield?.setMode((e.target as HTMLSelectElement).value);
  });
  $('particles').addEventListener('click', () => {
    const t = $('particles');
    const on = t.classList.toggle('on');
    starfield?.setEnabled(on);
  });
}

/* ---------- panel visibility ---------- */
function wirePanelControls(): void {
  // Individual close buttons hide their own panel.
  document.querySelectorAll<HTMLElement>('.panel-title .x').forEach((x) => {
    x.addEventListener('click', (e) => {
      e.stopPropagation();
      x.closest('.panel')?.classList.add('hidden');
    });
  });

  // Master toggle: hide every support box so the chat fills the screen.
  const grid = $('grid');
  const btn = $('focus-toggle') as HTMLButtonElement;
  btn.addEventListener('click', () => {
    const focus = grid.classList.toggle('focus');
    btn.textContent = focus ? '▣ Show boxes' : '⊟ Hide boxes';
    if (!focus) {
      // Restoring boxes also brings back any individually closed panels.
      document.querySelectorAll('.panel.hidden').forEach((p) => p.classList.remove('hidden'));
    }
  });
}

/* ---------- chat ---------- */
function addMessage(who: string, body: string, cls: string): void {
  const chat = $('chat');
  const el = document.createElement('div');
  el.className = 'msg ' + cls;
  el.innerHTML = `<span class="who">${who}</span> <span class="body"></span>`;
  el.querySelector('.body')!.textContent = body;
  chat.appendChild(el);
  chat.scrollTop = chat.scrollHeight;
}

async function sendMessage(text: string): Promise<void> {
  addMessage('you>', text, 'user');
  const thinking = { done: false };
  addMessage('keisha>', '…', 'keisha');
  const last = $('chat').lastElementChild!;
  try {
    const res = await api<{ reply: string; stub?: boolean }>('/api/chat', {
      method: 'POST', body: JSON.stringify({ text }),
    });
    last.querySelector('.body')!.textContent = res.reply;
  } catch (e) {
    last.querySelector('.body')!.textContent = 'Error: ' + (e as Error).message;
  }
  thinking.done = true;
}

/* ---------- slash palette ---------- */
let slashSel = 0;
function slashMatches(q: string): Skill[] {
  const term = q.replace(/^\//, '').toLowerCase();
  return catalog.skills.filter((s) => s.cmd.toLowerCase().includes(term)).slice(0, 30);
}
function updateSlash(): void {
  const input = $('input') as HTMLInputElement;
  const box = $('slash');
  const v = input.value;
  if (!v.startsWith('/') || v.includes(' ')) { box.classList.remove('open'); return; }
  const matches = slashMatches(v);
  if (!matches.length) { box.classList.remove('open'); return; }
  slashSel = Math.min(slashSel, matches.length - 1);
  box.innerHTML = matches.map((s, i) =>
    `<div class="item ${i === slashSel ? 'sel' : ''}" data-cmd="${s.cmd}">
       <span class="cmd">/${s.cmd}</span><span class="desc">${s.purpose}</span></div>`).join('');
  box.classList.add('open');
  box.querySelectorAll<HTMLElement>('.item').forEach((el) => {
    el.addEventListener('click', () => { input.value = '/' + el.dataset.cmd + ' '; box.classList.remove('open'); input.focus(); });
  });
}

function toggleMode(): void {
  mode = mode === 'Build' ? 'Plan' : 'Build';
  $('mode').textContent = mode + ' Mode';
  $('sb-mode').textContent = mode.toLowerCase();
  addMessage('system', `Switched to ${mode} Mode.`, 'keisha');
}

function wirePrompt(): void {
  const input = $('input') as HTMLInputElement;
  const box = $('slash');
  input.addEventListener('input', () => updateSlash());
  input.addEventListener('keydown', (e) => {
    const open = box.classList.contains('open');
    if (e.key === 'Tab') {
      e.preventDefault();
      if (open) {
        const sel = box.querySelector<HTMLElement>('.item.sel');
        if (sel) { input.value = '/' + sel.dataset.cmd + ' '; box.classList.remove('open'); }
      } else if (!input.value.trim()) {
        toggleMode();
      }
      return;
    }
    if (open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      const n = slashMatches(input.value).length;
      slashSel = (slashSel + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
      updateSlash();
      return;
    }
    if (e.key === 'Escape') { box.classList.remove('open'); return; }
    if (e.key === 'Enter') {
      if (open) {
        const sel = box.querySelector<HTMLElement>('.item.sel');
        if (sel) { input.value = '/' + sel.dataset.cmd + ' '; box.classList.remove('open'); return; }
      }
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      box.classList.remove('open');
      handleSubmit(text);
    }
  });
}

function handleSubmit(text: string): void {
  if (text.startsWith('/theme')) { addMessage('keisha>', 'Pick a theme from the Background panel →', 'keisha'); return; }
  if (text.startsWith('/agent')) { addMessage('keisha>', 'Agents: create · rename · delete (coming online). Plan/Build system agents are built in — press Tab to switch.', 'keisha'); return; }
  if (text.startsWith('/')) {
    const cmd = text.slice(1).split(' ')[0];
    const skill = catalog.skills.find((s) => s.cmd === cmd);
    if (skill) { sendMessage(`Run the "${skill.cmd}" skill: ${skill.purpose}\n\n${text}`); return; }
  }
  sendMessage(text);
}

/* ---------- boot ---------- */
function startClock(): void {
  const tick = () => {
    const now = new Date();
    $('clock').textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  tick();
  setInterval(tick, 1000);
}

async function boot(): Promise<void> {
  catalog = await api<Catalog>('/api/catalog');
  state = await api<State>('/api/state');

  const theme = catalog.themes.find((t) => t.id === state.theme) ?? catalog.themes[0];
  applyTheme(theme, state.accent);

  const uname = state.user.username || 'keisha';
  $('user').textContent = `${uname}@workspace.local`;
  $('sb-user').textContent = `${uname}@workspace`;
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  $('session').textContent = `${stamp}_keisha_Terminal`;

  renderIntegrations();
  renderCommands();
  renderThemes();
  renderAccents();
  renderActivity();
  renderQuick();
  wireBackgroundControls();
  wirePanelControls();
  wirePrompt();
  startClock();

  addMessage('keisha>', 'Welcome to Keisha. Type a message, or press / for commands. Tip: press Tab to toggle Plan / Build mode.', 'keisha');
}

boot();

export {};
