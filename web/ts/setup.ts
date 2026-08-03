// Setup flow: renders providers/search from the catalog and persists to the gateway.
interface Catalog {
  modelProviders: { id: string; label: string }[];
  searchProviders: { id: string; label: string }[];
}

const $ = (id: string) => document.getElementById(id)!;

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...init });
  return res.json() as Promise<T>;
}

let themesEnabled = true;

async function boot(): Promise<void> {
  const catalog = await api<Catalog>('/api/catalog');

  // Model providers with per-provider key inputs.
  const provHost = $('providers');
  provHost.innerHTML = catalog.modelProviders.map((p) => `
    <div class="provider" data-id="${p.id}">
      <label class="top">
        <input type="checkbox" class="pick" />
        <span class="name">${p.label}</span>
      </label>
      <div class="field key">
        <input type="password" class="key-input" autocomplete="off" placeholder="${p.label} API key" />
      </div>
    </div>`).join('');
  provHost.querySelectorAll<HTMLElement>('.provider').forEach((el) => {
    const cb = el.querySelector<HTMLInputElement>('.pick')!;
    cb.addEventListener('change', () => el.classList.toggle('on', cb.checked));
  });

  // Search providers — single choice.
  const searchHost = $('search');
  searchHost.innerHTML = catalog.searchProviders.map((p, i) => `
    <label class="search-opt${i === 0 ? ' on' : ''}" data-id="${p.id}">
      <input type="radio" name="search" value="${p.id}" ${i === 0 ? 'checked' : ''} />
      <span>${p.label}</span>
    </label>`).join('');
  searchHost.querySelectorAll<HTMLInputElement>('input[name="search"]').forEach((r) => {
    r.addEventListener('change', () => {
      searchHost.querySelectorAll('.search-opt').forEach((o) => o.classList.remove('on'));
      r.closest('.search-opt')!.classList.add('on');
    });
  });

  // Themes toggle.
  $('themes-toggle').addEventListener('click', () => {
    themesEnabled = $('themes-toggle').classList.toggle('on');
  });

  $('skip').addEventListener('click', () => { window.location.href = '/'; });

  ($('setup-form') as HTMLFormElement).addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = ($('username') as HTMLInputElement).value.trim();
    const password = ($('password') as HTMLInputElement).value;
    if (!username || !password) { $('msg').textContent = 'Username and password are required.'; return; }

    const providers = Array.from(provHost.querySelectorAll<HTMLElement>('.provider.on')).map((el) => ({
      id: el.dataset.id,
      apiKey: el.querySelector<HTMLInputElement>('.key-input')!.value.trim(),
      enabled: true,
    }));
    const searchProvider = (searchHost.querySelector<HTMLInputElement>('input[name="search"]:checked')?.value) ?? null;

    $('msg').textContent = 'Saving…';
    await api('/api/setup', {
      method: 'POST',
      body: JSON.stringify({ username, password, providers, searchProvider, themesEnabled }),
    });
    $('msg').textContent = 'Saved. Launching Keisha…';
    setTimeout(() => { window.location.href = '/'; }, 500);
  });
}

boot();

export {};
