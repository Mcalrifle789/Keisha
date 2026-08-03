# Keisha

**Turn your ideas into projects.**

Keisha is a local-first, website-based personal AI agent you run from your terminal.
Chat with it, connect your favorite tools, and generate images, audio, music, video,
and code — all from a single galaxy-themed dashboard that runs on `localhost`.

> Status: **v1.0.0 (early)** — the core dashboard, setup flow, theming, slash-command
> palette, and OpenAI-compatible chat are working. Media generation and the full
> integration/agent set are in progress.

---

## Requirements

- **Node.js 18+** (tested on Node 24) — <https://nodejs.org>
- npm (ships with Node)
- A modern browser (Chrome, Edge, or Firefox)

Optional, for live chat responses: an API key from an OpenAI-compatible provider
(OpenRouter, OpenAI, Novita, LiteLLM, Perplexity, or Kimi).

---

## Installation Guide

### 1. Get the code

```bash
gh repo clone Mcalrifle789/Keisha
cd Keisha
```

(or `git clone https://github.com/Mcalrifle789/Keisha.git`)

### 2. Install dependencies

```bash
npm install
```

### 3. Build

```bash
npm run build
```

This compiles the TypeScript server to `dist/` and the browser code to `web/js/`.

### 4. Make the `keisha` command available (optional but recommended)

```bash
npm link
```

Now you can run `keisha` from anywhere. (Without linking, use `npm start` or
`node bin/keisha.js` from the project folder.)

---

## Usage

| Command          | Action                                                        |
| ---------------- | ------------------------------------------------------------- |
| `keisha`         | Starts Keisha and opens the app in your default browser.      |
| `keisha setup`   | Opens the setup page (account, providers, search, themes).    |
| `keisha --version` | Prints the version.                                         |
| `keisha --help`  | Shows usage.                                                  |

First run automatically opens **setup**. After that, `keisha` opens the main app.

The app serves on `http://127.0.0.1:8770` by default. Override with `--port=`:

```bash
keisha --port=9000
```

### Multiple instances

Run Keisha on different ports to have several instances side by side:

```bash
keisha --port=8770
keisha --port=8771
```

---

## Configuration

Your account, provider keys, and preferences are stored per-user at:

```
~/.keisha/config.json
```

API keys never leave your machine and are never sent to the browser.

---

## In the app

- **Background panel** — pick one of 10 themes, adjust particle opacity/animation, set an accent color.
- **Commands (48)** — click any command, or press `/` in the prompt to open the searchable palette.
- **Prompt** — type a message and press Enter. Press **Tab** on an empty prompt to toggle **Plan / Build** mode.

---

## Development

```bash
npm run build:server   # compile the gateway (src -> dist)
npm run build:web      # compile the browser code (web/ts -> web/js)
npm run watch          # recompile the server on change
```

Project layout:

```
bin/keisha.js      # CLI launcher
src/               # TypeScript: cli, gateway (http server), config, catalog, providers
web/               # index.html, setup.html, css/, ts/ (compiled to js/)
```

---

## License

Proprietary — © Michael. All rights reserved.
