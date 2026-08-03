// Shared catalogs: model providers, search providers, themes, and the skill/command palette.
// Kept server-side so the CLI and API can validate against the same source of truth.

export interface ProviderMeta {
  id: string;
  label: string;
  kind: 'model' | 'search';
  // OpenAI-compatible chat endpoint, when the provider exposes one.
  baseUrl?: string;
  defaultModel?: string;
}

// AI model providers offered in the setup flow.
export const MODEL_PROVIDERS: ProviderMeta[] = [
  { id: 'openrouter', label: 'OpenRouter', kind: 'model', baseUrl: 'https://openrouter.ai/api/v1', defaultModel: 'openai/gpt-4o-mini' },
  { id: 'opencode', label: 'OpenCode', kind: 'model' },
  { id: 'kilocode', label: 'Kilo Code', kind: 'model' },
  { id: 'litellm', label: 'LiteLLM', kind: 'model', baseUrl: 'http://localhost:4000/v1', defaultModel: 'gpt-4o-mini' },
  { id: 'novita', label: 'Novita', kind: 'model', baseUrl: 'https://api.novita.ai/v3/openai', defaultModel: 'meta-llama/llama-3.1-8b-instruct' },
  { id: 'anthropic', label: 'Anthropic', kind: 'model', defaultModel: 'claude-sonnet-4-6' },
  { id: 'openai', label: 'OpenAI', kind: 'model', baseUrl: 'https://api.openai.com/v1', defaultModel: 'gpt-4o-mini' },
  { id: 'perplexity', label: 'Perplexity', kind: 'model', baseUrl: 'https://api.perplexity.ai', defaultModel: 'sonar' },
  { id: 'higgsfield', label: 'Higgsfield', kind: 'model' },
  { id: 'gemini', label: 'Gemini', kind: 'model', defaultModel: 'gemini-2.5-flash' },
  { id: 'kimi', label: 'Kimi', kind: 'model', baseUrl: 'https://api.moonshot.cn/v1', defaultModel: 'moonshot-v1-8k' },
  { id: 'seedance', label: 'Seedance', kind: 'model' },
  { id: 'bedrock', label: 'Amazon Bedrock', kind: 'model' },
  { id: 'runway', label: 'Runway AI', kind: 'model' },
];

// Search providers — the user selects exactly one.
export const SEARCH_PROVIDERS: ProviderMeta[] = [
  { id: 'perplexity', label: 'Perplexity', kind: 'search' },
  { id: 'duckduckgo', label: 'DuckDuckGo', kind: 'search' },
  { id: 'parallel', label: 'Parallel', kind: 'search' },
  { id: 'parallel-free', label: 'Parallel Free', kind: 'search' },
];

export interface Theme {
  id: string;
  label: string;
  bg: string;      // base background
  accent: string;  // neon accent
  glow: string;    // secondary glow
}

// 10 selectable themes (mock-up shows 8; spec asks for 10).
export const THEMES: Theme[] = [
  { id: 'galaxy', label: 'Galaxy', bg: '#120a24', accent: '#c026d3', glow: '#7c3aed' },
  { id: 'aurora', label: 'Aurora', bg: '#0a1626', accent: '#22d3ee', glow: '#34d399' },
  { id: 'matrix', label: 'Matrix', bg: '#04120a', accent: '#22c55e', glow: '#16a34a' },
  { id: 'neon-grid', label: 'Neon Grid', bg: '#1a0a1e', accent: '#ec4899', glow: '#8b5cf6' },
  { id: 'sunset', label: 'Sunset', bg: '#1e0f12', accent: '#f97316', glow: '#f43f5e' },
  { id: 'minimal-dark', label: 'Minimal Dark', bg: '#0b0b0f', accent: '#a1a1aa', glow: '#52525b' },
  { id: 'cyberpunk', label: 'Cyberpunk', bg: '#160826', accent: '#f0abfc', glow: '#22d3ee' },
  { id: 'ocean', label: 'Ocean', bg: '#07172a', accent: '#38bdf8', glow: '#2dd4bf' },
  { id: 'ember', label: 'Ember', bg: '#1a0d08', accent: '#fb923c', glow: '#ef4444' },
  { id: 'lavender', label: 'Lavender', bg: '#140f24', accent: '#a78bfa', glow: '#f0abfc' },
];

export const ACCENT_COLORS = ['#ec4899', '#a855f7', '#22d3ee', '#3b82f6', '#22c55e', '#eab308', '#f97316', '#c4b5fd'];

export interface Skill {
  n: number;
  cmd: string;
  category: string;
  purpose: string;
}

// The 40 baseline commands shown in the mock-up + the new spec commands.
export const SKILLS: Skill[] = [
  // AI & Automation
  { n: 1, cmd: 'ask', category: 'AI & Automation', purpose: 'Ask Keisha anything; free-form Q&A with the active model.' },
  { n: 2, cmd: 'summarize', category: 'AI & Automation', purpose: 'Summarize pasted text, files, or a URL.' },
  { n: 3, cmd: 'code', category: 'AI & Automation', purpose: 'Generate code in any language from a prompt.' },
  { n: 4, cmd: 'refactor', category: 'AI & Automation', purpose: 'Refactor supplied code for clarity or performance.' },
  { n: 5, cmd: 'debug', category: 'AI & Automation', purpose: 'Diagnose an error and propose a fix.' },
  { n: 6, cmd: 'explain', category: 'AI & Automation', purpose: 'Explain code, a concept, or an error in plain language.' },
  { n: 7, cmd: 'test', category: 'AI & Automation', purpose: 'Write unit/integration tests for supplied code.' },
  { n: 8, cmd: 'generate', category: 'AI & Automation', purpose: 'Generate arbitrary content from a template or prompt.' },
  { n: 9, cmd: 'translate', category: 'AI & Automation', purpose: 'Translate text between languages.' },
  { n: 10, cmd: 'ai-image', category: 'AI & Automation', purpose: 'Generate an image from a text prompt.' },
  // Project & Files
  { n: 11, cmd: 'new-project', category: 'Project & Files', purpose: 'Scaffold a new project workspace.' },
  { n: 12, cmd: 'list-projects', category: 'Project & Files', purpose: 'List all Keisha projects.' },
  { n: 13, cmd: 'open', category: 'Project & Files', purpose: 'Open a project or file in the workspace.' },
  { n: 14, cmd: 'save', category: 'Project & Files', purpose: 'Save the current session or project state.' },
  { n: 15, cmd: 'export', category: 'Project & Files', purpose: 'Export a project or chat to disk.' },
  { n: 16, cmd: 'share', category: 'Project & Files', purpose: 'Create a shareable link/bundle of the current work.' },
  { n: 17, cmd: 'backup', category: 'Project & Files', purpose: 'Back up config and projects.' },
  { n: 18, cmd: 'restore', category: 'Project & Files', purpose: 'Restore from a previous backup.' },
  { n: 19, cmd: 'templates', category: 'Project & Files', purpose: 'Browse and apply project templates.' },
  { n: 20, cmd: 'docs', category: 'Project & Files', purpose: 'Generate or open documentation.' },
  // Design & Creative
  { n: 21, cmd: 'design-canva', category: 'Design & Creative', purpose: 'Create a design in Canva via integration.' },
  { n: 22, cmd: 'design-figma', category: 'Design & Creative', purpose: 'Create/update a Figma file via integration.' },
  { n: 23, cmd: 'brand-kit', category: 'Design & Creative', purpose: 'Generate a brand kit (colors, type, logo marks).' },
  { n: 24, cmd: 'mockup', category: 'Design & Creative', purpose: 'Produce a UI/product mock-up.' },
  { n: 25, cmd: 'palette', category: 'Design & Creative', purpose: 'Generate a color palette.' },
  { n: 26, cmd: 'typography', category: 'Design & Creative', purpose: 'Suggest font pairings and type scale.' },
  { n: 27, cmd: 'assets', category: 'Design & Creative', purpose: 'Generate or manage design assets.' },
  { n: 28, cmd: 'generate-logo', category: 'Design & Creative', purpose: 'Generate a logo from a brief.' },
  { n: 29, cmd: 'edit-image', category: 'Design & Creative', purpose: 'Edit or restyle an existing image.' },
  { n: 30, cmd: 'video-edit', category: 'Design & Creative', purpose: 'Generate or edit short video.' },
  // Connect & Integrate
  { n: 31, cmd: 'connect', category: 'Connect & Integrate', purpose: 'Connect a new integration/service.' },
  { n: 32, cmd: 'disconnect', category: 'Connect & Integrate', purpose: 'Disconnect an integration.' },
  { n: 33, cmd: 'integrations', category: 'Connect & Integrate', purpose: 'List and manage connected integrations.' },
  { n: 34, cmd: 'sync', category: 'Connect & Integrate', purpose: 'Sync data with a connected service.' },
  { n: 35, cmd: 'webhook', category: 'Connect & Integrate', purpose: 'Create or manage webhooks.' },
  { n: 36, cmd: 'automation', category: 'Connect & Integrate', purpose: 'Build a multi-step automation.' },
  { n: 37, cmd: 'zapier-flow', category: 'Connect & Integrate', purpose: 'Trigger or manage a Zapier flow.' },
  { n: 38, cmd: 'api-call', category: 'Connect & Integrate', purpose: 'Make an authenticated API call.' },
  { n: 39, cmd: 'import', category: 'Connect & Integrate', purpose: 'Import data or files into a session.' },
  { n: 40, cmd: 'deploy', category: 'Connect & Integrate', purpose: 'Deploy a project to a target.' },
  // New spec commands
  { n: 41, cmd: 'music', category: 'Music & Audio', purpose: 'Generate music via ElevenLabs, Deepgram, or SUNO MCP.' },
  { n: 42, cmd: 'import-audio', category: 'Music & Audio', purpose: 'Open the file explorer to import a pre-recorded audio file into chat.' },
  { n: 43, cmd: 'beat', category: 'Music & Audio', purpose: 'Generate a beat or customize a pre-recorded beat.' },
  { n: 44, cmd: 'audio-format-convert', category: 'Music & Audio', purpose: 'Type before dropping an audio file; presents conversion format options.' },
  { n: 45, cmd: 'theme', category: 'System', purpose: 'Open a dropdown to select one of the available themes.' },
  { n: 46, cmd: 'new', category: 'System', purpose: 'Create a new session for the active agent.' },
  { n: 47, cmd: 'sessions', category: 'System', purpose: 'Open a dropdown to switch between existing sessions.' },
  { n: 48, cmd: 'agent', category: 'System', purpose: 'Open a dropdown of agents (create / rename / delete).' },
];

// Integrations shown in the left panel of the mock-up.
export const INTEGRATIONS = [
  'Google Workspace', 'Canva', 'Figma', 'Higgsfield AI', 'Spotify', 'Apple Music',
  'Notion', 'Slack', 'GitHub', 'Drive', 'Zapier', 'OpenAI',
];
