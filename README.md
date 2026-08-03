<p align="center">
  <img src="web/assets/keisha-logo-clean.png" alt="Keisha — Turn your ideas into projects" width="620" />
</p>

<h1 align="center">Keisha</h1>
<p align="center"><b>Turn your ideas into projects.</b></p>

Keisha is a **local-first, website-based personal AI agent** you run from your own
computer. Chat with it, connect your favorite tools, and generate images, audio,
music, video, and code — all from a galaxy-themed dashboard that runs on `localhost`.

> **Local-first:** every person runs their **own** copy on their **own** machine.
> Nothing is hosted publicly — installing from this repo gives everyone the exact
> same app and UI you have. Your API keys stay on your machine and are never uploaded.

---

## Requirements

- **Node.js 18 or newer** — download from <https://nodejs.org> (the LTS build is fine).
  Verify with `node -v`.
- **Git** — <https://git-scm.com> (only needed to clone).
- A modern browser (Chrome, Edge, or Firefox).

Optional, for live AI replies: an API key from any OpenAI-compatible provider
(OpenRouter, OpenAI, Novita, LiteLLM, Perplexity, or Kimi).

---

## Install Guide

```bash
# 1. Get the code
git clone https://github.com/Mcalrifle789/Keisha.git
cd Keisha

# 2. Install (this also builds the app automatically)
npm install

# 3. (Recommended) enable the global `keisha` command so you can run it anywhere
npm link
```

That's it. `npm install` compiles everything for you (via the `prepare` step), so
there is no separate build command to remember.

> On Windows, if `npm link` needs permissions, just skip it — you can still launch
> with the double-click launcher or `npm start` (see below).

---

## Run Guide

Pick whichever is easiest for you:

### Easiest — no terminal

- **Windows:** double-click **`Keisha.cmd`** in the project folder.
- **macOS/Linux:** run **`./keisha.sh`** (first time: `chmod +x keisha.sh`).

The first double-click builds the app if needed, then launches it.

### From a terminal (run from anywhere if you did `npm link`)

```bash
keisha            # start Keisha and open the app in your browser
keisha setup      # open the setup page (account, providers, search, themes)
keisha --version  # print the version
keisha --help     # show usage
```

Without `npm link`, run these from inside the project folder instead:

```bash
npm start         # same as `keisha`
npm run setup     # same as `keisha setup`
```

Keisha serves at **http://127.0.0.1:8770**. Your browser opens automatically.
**First run opens the setup page**; after that it opens the dashboard.
Press **Ctrl+C** in the terminal to stop it.

### Make a desktop shortcut (Windows)

Right-click `Keisha.cmd` → **Send to → Desktop (create shortcut)**. Then right-click
the shortcut → **Properties → Change Icon…** and pick `web\assets\keisha.ico`.
Now you can launch Keisha by double-clicking the desktop icon — no folder needed.

### Run multiple instances

Use a different port for each:

```bash
keisha --port=8770
keisha --port=8771
```

---

## First-time setup

When the setup page opens you'll:

1. Create a **username and password** for this instance.
2. Select one or more **AI model providers** and paste your API key for each.
3. Choose exactly one **search provider**.
4. Toggle **themes** (10 wallpapers you can switch anytime from the Background panel).

Everything is saved locally to `~/.keisha/config.json`. Your password is hashed and
your API keys never leave your machine.

---

## Using the app

- **Background panel** — pick one of 10 themes, adjust particles, set an accent color.
- **Commands (48)** — click any command, or press `/` in the prompt for a searchable palette.
- **Prompt** — type and press Enter. Press **Tab** on an empty prompt to toggle **Plan / Build** mode.
- **Hide boxes** — the title-bar button collapses the side panels so the chat fills the screen.

---

## Updating to the latest version

```bash
cd Keisha
git pull
npm install     # rebuilds automatically
```

Then restart Keisha (Ctrl+C, then run it again).

## Uninstall

```bash
npm unlink -g keisha   # if you ran `npm link`
```

Then delete the `Keisha` folder. To also remove your settings, delete `~/.keisha`.

---

## Troubleshooting

- **`keisha` not recognized** — you skipped `npm link`, or need a new terminal. Use
  `npm start` from the project folder, or the `Keisha.cmd` launcher.
- **`'keisha' is not built yet`** — run `npm run build` (or just `npm install` again).
- **Port already in use** — start on another port: `keisha --port=8771`.
- **The page looks out of date after an update** — hard-refresh the tab
  (**Ctrl+Shift+R**) and restart Keisha so the latest server code loads.
- **Node not found** — install Node.js 18+ from <https://nodejs.org> and reopen the terminal.

---

## Project layout

```
Keisha.cmd / keisha.sh   # double-click launchers
bin/keisha.js            # CLI entry
src/                     # TypeScript: cli, gateway (HTTP server), config, catalog, providers
web/                     # index.html, setup.html, css/, ts/ (compiled to js/), assets/
```

## License

Proprietary — © Michael. All rights reserved.
