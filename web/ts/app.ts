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

function activeIntegrations(): string[] {
  return lsGet<string[]>('keisha.integrations', catalog.integrations);
}

function renderIntegrations(): void {
  const host = $('integrations');
  host.innerHTML = '';
  for (const name of activeIntegrations()) {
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
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const skill = catalog.skills.find((s) => s.cmd === el.dataset.cmd);
      if (skill) openCommandMenu(skill, el);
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

// `display` is what shows as the user line; `prompt` (if given) is what the model actually receives.
async function sendMessage(display: string, prompt?: string): Promise<void> {
  addMessage('you>', display, 'user');
  addMessage('keisha>', '…', 'keisha');
  const last = $('chat').lastElementChild!;
  try {
    const res = await api<{ reply: string; stub?: boolean }>('/api/chat', {
      method: 'POST', body: JSON.stringify({ text: prompt ?? display }),
    });
    last.querySelector('.body')!.textContent = res.reply;
  } catch (e) {
    last.querySelector('.body')!.textContent = 'Error: ' + (e as Error).message;
  }
}

function notify(msg: string): void { addMessage('keisha>', msg, 'keisha'); }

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

/* ---------- command registry: every command does something ---------- */
type Opt = { label: string; run: () => void };

function lsGet<T>(k: string, d: T): T { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) as T : d; } catch { return d; } }
function lsSet(k: string, v: unknown): void { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore quota */ } }
function focusPrompt(prefix: string): void { const i = $('input') as HTMLInputElement; i.value = prefix; i.focus(); }
function purposeOf(cmd: string): string { return catalog.skills.find((s) => s.cmd === cmd)?.purpose ?? cmd; }
function stamp(): string { return new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '').slice(0, 14); }
function chatText(): string {
  return Array.from($('chat').querySelectorAll('.msg')).map((m) =>
    `${m.querySelector('.who')?.textContent ?? ''} ${m.querySelector('.body')?.textContent ?? ''}`.trim()).join('\n');
}
function download(name: string, text: string, type = 'text/plain'): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function pickFile(accept: string): Promise<File | null> {
  return new Promise((res) => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept;
    i.onchange = () => res(i.files?.[0] ?? null); i.click();
  });
}

// Commands whose function is to ask the model, each with a tailored prompt + example input.
const CHAT_PROMPT: Record<string, (a: string) => string> = {
  ask: (a) => a,
  summarize: (a) => `Summarize this clearly and concisely:\n\n${a}`,
  code: (a) => `Write clean, well-commented code for:\n\n${a}`,
  refactor: (a) => `Refactor this code for clarity and performance; explain the changes:\n\n${a}`,
  debug: (a) => `Diagnose the bug and give a corrected version:\n\n${a}`,
  explain: (a) => `Explain this in plain language:\n\n${a}`,
  test: (a) => `Write thorough unit tests for:\n\n${a}`,
  generate: (a) => `Generate:\n\n${a}`,
  translate: (a) => `Translate this (auto-detect the source; target English unless another language is named):\n\n${a}`,
  'ai-image': (a) => `Write a vivid, detailed text-to-image prompt (subject, style, lighting, composition) for: ${a}. Note: connect an image provider to render it.`,
  'generate-logo': (a) => `Give a logo design brief plus a text-to-image prompt for: ${a}. Note: connect an image provider to render it.`,
  'edit-image': (a) => `Describe precise edits to achieve: ${a}. Note: connect an image provider to apply them.`,
  mockup: (a) => `Describe a detailed UI mockup (layout, sections, components, copy) for: ${a}`,
  'video-edit': (a) => `Outline a short video edit (scenes, timing, transitions, captions) for: ${a}. Note: connect a video provider to render.`,
  palette: (a) => `Generate a cohesive 6-color palette with hex codes and usage notes for: ${a || 'a sleek dark app UI'}`,
  typography: (a) => `Suggest 3 font pairings (heading + body) with rationale and a type scale for: ${a || 'a modern web app'}`,
  'brand-kit': (a) => `Create a concise brand kit (palette w/ hex, fonts, logo direction, tone of voice) for: ${a || 'a new brand'}`,
  assets: (a) => `List and describe the design assets needed for: ${a || 'a product launch'}`,
  'design-canva': (a) => `Write a Canva design brief (dimensions, elements, copy) for: ${a || 'an Instagram post'}. Note: connect Canva to publish.`,
  'design-figma': (a) => `Outline a Figma layout (frames, components, tokens) for: ${a || 'a dashboard'}. Note: connect Figma to publish.`,
  docs: (a) => `Write clear documentation for: ${a || 'this project'}`,
  music: (a) => `Write song lyrics with structure (verse/chorus) and a production brief for: ${a || 'an upbeat track'}. Note: connect ElevenLabs/Suno to render audio.`,
  beat: (a) => `Describe a beat (BPM, and a kick/snare/hat step grid) for: ${a || 'a lo-fi hip hop beat'}`,
  webhook: (a) => `Explain and give an example webhook setup for: ${a || 'a new-signup event'}`,
  automation: (a) => `Design a step-by-step automation for: ${a || 'triaging new emails'}`,
  'zapier-flow': (a) => `Design a Zapier flow (trigger + actions) for: ${a || 'a new lead into a CRM'}`,
  deploy: (a) => `Give clear deployment steps for: ${a || 'a Node web app'}`,
  sync: (a) => `Explain how to sync: ${a || 'Google Drive files'}`,
};

const EXAMPLES: Record<string, string> = {
  ask: 'What can you help me build?', summarize: 'Keisha is a local-first terminal AI agent.',
  code: 'a TypeScript debounce function', refactor: 'function add(a,b){return a+b}',
  debug: "TypeError: cannot read properties of undefined (reading 'map')",
  explain: 'what a Promise is in JavaScript', test: 'function isEven(n){return n%2===0}',
  generate: 'a catchy tagline for a coffee brand', translate: 'Bonjour, comment ça va ?',
  'ai-image': 'a neon galaxy fox, cinematic', 'generate-logo': "a coffee shop called Orbit",
  'edit-image': 'make the sky sunset-orange', mockup: 'a SaaS pricing page',
  'video-edit': 'a 15s app promo', palette: 'a calm wellness app', typography: 'a fintech dashboard',
  'brand-kit': 'an indie game studio called Nova', assets: 'a product launch',
  'design-canva': 'an Instagram launch post', 'design-figma': 'a mobile onboarding flow',
  docs: 'a REST API for todos', music: 'an upbeat synthwave track', beat: 'a lo-fi beat at 82 BPM',
  webhook: 'a Slack ping on new signup', automation: 'save email attachments to Drive',
  'zapier-flow': 'Typeform response to Google Sheet', deploy: 'a Node app to a VPS', sync: 'Notion to local',
};

const TEMPLATES = ['Landing page', 'Dashboard', 'Blog', 'Portfolio', 'REST API', 'Mobile app'];

/* concrete functions for the non-chat commands */
function cmdNewProject(): void { const n = prompt('New project name:'); if (!n) return; const p = lsGet<string[]>('keisha.projects', []); p.push(n); lsSet('keisha.projects', p); notify(`Created project “${n}”. (${p.length} total)`); }
function cmdListProjects(): void { const p = lsGet<string[]>('keisha.projects', []); notify(p.length ? 'Projects:\n' + p.map((n, i) => `  ${i + 1}. ${n}`).join('\n') : 'No projects yet — use /new-project.'); }
function cmdOpenProject(): void { const p = lsGet<string[]>('keisha.projects', []); if (!p.length) { notify('No projects to open — use /new-project.'); return; } const i = Number(prompt('Open which project?\n' + p.map((n, x) => `${x + 1}. ${n}`).join('\n'))) - 1; if (p[i]) { lsSet('keisha.activeProject', p[i]); notify(`Opened “${p[i]}”.`); } }
function cmdSaveSession(): void { const s = lsGet<any[]>('keisha.sessions', []); s.push({ id: stamp(), at: new Date().toISOString(), text: chatText() }); lsSet('keisha.sessions', s); notify('Saved this session.'); }
function cmdNewSession(): void { if (chatText().trim()) cmdSaveSession(); $('chat').innerHTML = ''; notify('New session started.'); }
function cmdSessions(): void { const s = lsGet<any[]>('keisha.sessions', []); if (!s.length) { notify('No saved sessions yet — use /new or /save.'); return; } const i = Number(prompt('Switch to session:\n' + s.map((x, n) => `${n + 1}. ${x.id} (${(x.at || '').slice(0, 16).replace('T', ' ')})`).join('\n'))) - 1; if (s[i]) { $('chat').innerHTML = ''; addMessage('session>', s[i].text, 'keisha'); } }
function cmdExport(ext: string): void { download(`keisha-chat.${ext}`, chatText()); notify(`Exported the chat to keisha-chat.${ext}.`); }
async function cmdShare(): Promise<void> { try { await navigator.clipboard.writeText(chatText()); notify('Copied the chat to your clipboard.'); } catch { cmdExport('txt'); } }
function cmdBackup(): void { const data = { projects: lsGet('keisha.projects', []), sessions: lsGet('keisha.sessions', []), agents: lsGet('keisha.agents', []), integrations: activeIntegrations(), theme: state.theme, accent: state.accent }; download('keisha-backup.json', JSON.stringify(data, null, 2), 'application/json'); notify('Backed up projects, sessions, agents and settings to keisha-backup.json.'); }
async function cmdRestore(): Promise<void> { const f = await pickFile('application/json'); if (!f) return; try { const d = JSON.parse(await f.text()); ['projects', 'sessions', 'agents', 'integrations'].forEach((k) => { if (d[k]) lsSet('keisha.' + k, d[k]); }); renderIntegrations(); notify('Restored from backup.'); } catch { notify('That file was not a valid Keisha backup.'); } }
async function cmdImport(accept: string, label: string): Promise<void> { const f = await pickFile(accept); if (!f) return; notify(`Imported ${label}: ${f.name} (${Math.round(f.size / 1024)} KB${f.type ? ', ' + f.type : ''}). Attached to this session.`); }
function cmdIntegrations(): void { const on = activeIntegrations(); notify('Connected integrations:\n' + on.map((n) => `  ✓ ${n}`).join('\n')); }
function connectMenu(): Opt[] { const on = activeIntegrations(); const all = ['Google Workspace', 'Canva', 'Figma', 'Higgsfield AI', 'Spotify', 'Apple Music', 'Notion', 'Slack', 'GitHub', 'Drive', 'Zapier', 'OpenAI', 'Dropbox', 'Trello', 'Linear', 'Discord']; const avail = all.filter((s) => !on.includes(s)); return avail.length ? avail.map((s) => ({ label: `Connect ${s}`, run: () => { on.push(s); lsSet('keisha.integrations', on); renderIntegrations(); notify(`Connected ${s}.`); } })) : [{ label: 'Everything is connected', run: () => {} }]; }
function disconnectMenu(): Opt[] { const on = activeIntegrations(); return on.length ? on.map((s) => ({ label: `Disconnect ${s}`, run: () => { lsSet('keisha.integrations', on.filter((x) => x !== s)); renderIntegrations(); notify(`Disconnected ${s}.`); } })) : [{ label: 'Nothing connected', run: () => {} }]; }
async function cmdApiCall(): Promise<void> { const url = prompt('GET URL to call:'); if (!url) return; notify(`Calling ${url} …`); try { const r = await fetch(url); const t = await r.text(); notify(`${r.status} ${r.statusText}\n${t.slice(0, 600)}`); } catch (e) { notify('Request failed (the site may block cross-origin calls): ' + (e as Error).message); } }
function cmdAgentCreate(): void { const name = prompt('Agent name (e.g. Coding Agent):'); if (!name) return; const desc = prompt('What does this agent do?') || ''; const a = lsGet<any[]>('keisha.agents', []); a.push({ name, desc }); lsSet('keisha.agents', a); notify(`Created agent “${name}”${desc ? ' — ' + desc : ''}.`); }
function cmdAgentList(): void { const a = lsGet<any[]>('keisha.agents', []); notify((a.length ? 'Your agents:\n' + a.map((x, i) => `  ${i + 1}. ${x.name}${x.desc ? ' — ' + x.desc : ''}`).join('\n') + '\n\n' : 'No custom agents yet.\n\n') + 'Built-in: Plan Mode · Build Mode (press Tab to toggle).'); }
function cmdAgentRename(): void { const a = lsGet<any[]>('keisha.agents', []); if (!a.length) { notify('No agents to rename.'); return; } const i = Number(prompt('Rename which?\n' + a.map((x, n) => `${n + 1}. ${x.name}`).join('\n'))) - 1; if (a[i]) { const nn = prompt('New name:', a[i].name); if (nn) { a[i].name = nn; lsSet('keisha.agents', a); notify('Renamed.'); } } }
function cmdAgentDelete(): void { const a = lsGet<any[]>('keisha.agents', []); if (!a.length) { notify('No agents to delete.'); return; } const i = Number(prompt('Delete which?\n' + a.map((x, n) => `${n + 1}. ${x.name}`).join('\n'))) - 1; if (a[i]) { const n = a.splice(i, 1)[0].name; lsSet('keisha.agents', a); notify(`Deleted “${n}”.`); } }
function applyThemeById(id: string): void { const t = catalog.themes.find((x) => x.id === id); if (!t) return; state.theme = id; state.accent = t.accent; applyTheme(t); renderThemes(); renderAccents(); notify(`Theme set to ${t.label}.`); api('/api/prefs', { method: 'POST', body: JSON.stringify({ theme: id, accent: t.accent }) }); }

// Chat commands: primary "Run" + an example + a description.
function chatOpts(cmd: string): Opt[] {
  const build = CHAT_PROMPT[cmd];
  const opts: Opt[] = [{ label: 'Run with your input…', run: () => focusPrompt('/' + cmd + ' ') }];
  const ex = EXAMPLES[cmd];
  if (ex !== undefined) opts.push({ label: `Example: “${ex}”`, run: () => sendMessage(`/${cmd} ${ex}`, build(ex)) });
  else opts.push({ label: 'Run', run: () => sendMessage(`/${cmd}`, build('')) });
  opts.push({ label: 'What does this do?', run: () => notify(purposeOf(cmd)) });
  return opts;
}

function optionsFor(skill: Skill): Opt[] {
  switch (skill.cmd) {
    case 'theme': return catalog.themes.map((t) => ({ label: 'Theme: ' + t.label, run: () => applyThemeById(t.id) }));
    case 'new': return [{ label: 'Start a new session', run: cmdNewSession }];
    case 'sessions': return [{ label: 'Switch session…', run: cmdSessions }, { label: 'Save current session', run: cmdSaveSession }];
    case 'agent': return [{ label: 'Create agent…', run: cmdAgentCreate }, { label: 'Rename agent…', run: cmdAgentRename }, { label: 'Delete agent…', run: cmdAgentDelete }, { label: 'List agents', run: cmdAgentList }];
    case 'new-project': return [{ label: 'Create a project…', run: cmdNewProject }];
    case 'list-projects': return [{ label: 'List projects', run: cmdListProjects }];
    case 'open': return [{ label: 'Open a project…', run: cmdOpenProject }];
    case 'save': return [{ label: 'Save this session', run: cmdSaveSession }];
    case 'export': return [{ label: 'Export chat (.txt)', run: () => cmdExport('txt') }, { label: 'Export chat (.md)', run: () => cmdExport('md') }];
    case 'share': return [{ label: 'Copy chat to clipboard', run: cmdShare }];
    case 'backup': return [{ label: 'Download backup (.json)', run: cmdBackup }];
    case 'restore': return [{ label: 'Restore from file…', run: cmdRestore }];
    case 'templates': return TEMPLATES.map((t) => ({ label: 'Template: ' + t, run: () => { const p = lsGet<string[]>('keisha.projects', []); p.push(`${t} project`); lsSet('keisha.projects', p); notify(`Created a “${t}” project from a template.`); } }));
    case 'import': return [{ label: 'Import a file…', run: () => cmdImport('*/*', 'file') }];
    case 'import-audio': return [{ label: 'Import an audio file…', run: () => cmdImport('audio/*', 'audio') }];
    case 'audio-format-convert': return ['MP3', 'WAV', 'FLAC', 'AAC', 'OGG', 'M4A'].map((f) => ({ label: 'Convert to ' + f, run: () => notify(`Ready to convert to ${f}. Drop your audio file into the chat to start.`) }));
    case 'integrations': return [{ label: 'List integrations', run: cmdIntegrations }];
    case 'connect': return connectMenu();
    case 'disconnect': return disconnectMenu();
    case 'api-call': return [{ label: 'Make a GET request…', run: cmdApiCall }];
    default: return chatOpts(skill.cmd);
  }
}

// Running a command directly (from Enter or the slash palette).
function runCommand(cmd: string, arg = ''): void {
  if (CHAT_PROMPT[cmd]) { sendMessage(`/${cmd}${arg ? ' ' + arg : ''}`, CHAT_PROMPT[cmd](arg)); return; }
  const skill = catalog.skills.find((s) => s.cmd === cmd);
  if (skill) { const opts = optionsFor(skill); if (opts[0]) opts[0].run(); return; }
  sendMessage('/' + cmd + (arg ? ' ' + arg : ''));
}

/* ---------- command dropdown ---------- */
let cmdMenu: HTMLDivElement | null = null;
function closeCommandMenu(): void { cmdMenu?.remove(); cmdMenu = null; document.removeEventListener('click', onDocClick, true); }
function onDocClick(e: MouseEvent): void { if (cmdMenu && !cmdMenu.contains(e.target as Node)) closeCommandMenu(); }
function openCommandMenu(skill: Skill, anchor: HTMLElement): void {
  closeCommandMenu();
  const opts = optionsFor(skill);
  const menu = document.createElement('div');
  cmdMenu = menu;
  menu.className = 'cmd-menu';
  menu.innerHTML = `<div class="cm-head"><span class="cm-cmd">/${skill.cmd}</span><span class="cm-desc">${skill.purpose}</span></div>`;
  const list = document.createElement('div'); list.className = 'cm-list';
  opts.forEach((o) => {
    const item = document.createElement('div'); item.className = 'cm-item'; item.textContent = o.label;
    item.addEventListener('click', (e) => { e.stopPropagation(); closeCommandMenu(); o.run(); });
    list.appendChild(item);
  });
  menu.appendChild(list);
  document.body.appendChild(menu);
  const r = anchor.getBoundingClientRect();
  const w = 300;
  menu.style.left = Math.round(Math.min(r.left, window.innerWidth - w - 12)) + 'px';
  const top = r.bottom + 6;
  if (top + menu.offsetHeight > window.innerHeight - 10) menu.style.top = Math.max(10, r.top - menu.offsetHeight - 6) + 'px';
  else menu.style.top = top + 'px';
  setTimeout(() => document.addEventListener('click', onDocClick, true), 0);
}

function handleSubmit(text: string): void {
  if (text.startsWith('/')) {
    const parts = text.slice(1).split(' ');
    const cmd = parts[0];
    const arg = parts.slice(1).join(' ');
    if (catalog.skills.some((s) => s.cmd === cmd)) { runCommand(cmd, arg); return; }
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

  addMessage('keisha>', 'Welcome to Keisha. Click any command for its actions, type a message, or press / for the command palette. Tip: press Tab to toggle Plan / Build mode.', 'keisha');
}

boot();

export {};
