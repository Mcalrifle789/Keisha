// Keisha CLI router.
//   keisha            -> start the app and open the main GUI
//   keisha start      -> same as above
//   keisha setup      -> start the gateway and open the setup page
//   keisha --version  -> print version
//   keisha --help     -> usage
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadConfig, isConfigured } from './config.js';
import { startGateway } from './gateway.js';

const here = dirname(fileURLToPath(import.meta.url));

function version(): string {
  try {
    const pkg = JSON.parse(readFileSync(join(here, '..', 'package.json'), 'utf8'));
    return pkg.version ?? '0.0.0';
  } catch {
    return '0.0.0';
  }
}

const K = '\x1b[38;5;171m'; // Keisha magenta
const G = '\x1b[38;5;215m'; // gold
const D = '\x1b[2m';
const R = '\x1b[0m';

function banner(): void {
  console.log('');
  console.log(`  ${K}Keisha${R} ${D}— Turn your ideas into projects${R}`);
  console.log('');
}

function usage(): void {
  banner();
  console.log('  Usage:');
  console.log(`    ${G}keisha${R}            Start Keisha and open the app`);
  console.log(`    ${G}keisha setup${R}      Open the setup page in your browser`);
  console.log(`    ${G}keisha --version${R}  Print the version`);
  console.log('');
}

async function run(): Promise<void> {
  const args = process.argv.slice(2);
  const cmd = args[0];

  if (cmd === '--version' || cmd === '-v') {
    console.log(version());
    return;
  }
  if (cmd === '--help' || cmd === '-h') {
    usage();
    return;
  }

  const portArg = args.find((a) => a.startsWith('--port='));
  const port = portArg ? Number(portArg.split('=')[1]) : undefined;

  if (cmd === 'setup') {
    banner();
    const { url } = await startGateway({ port, open: true, page: 'setup' });
    console.log(`  ${D}Setup running at${R} ${url}`);
    console.log(`  ${D}Opened your default browser. Press Ctrl+C to stop.${R}\n`);
    return;
  }

  if (!cmd || cmd === 'start') {
    banner();
    const cfg = loadConfig();
    const configured = isConfigured(cfg);
    const { url } = await startGateway({ port, open: true, page: configured ? 'index' : 'setup' });
    if (!configured) {
      console.log(`  ${D}First run — opening setup at${R} ${url}`);
    } else {
      console.log(`  ${D}Keisha is live at${R} ${url}`);
    }
    console.log(`  ${D}Press Ctrl+C to stop.${R}\n`);
    return;
  }

  console.log(`  Unknown command: ${cmd}`);
  usage();
  process.exitCode = 1;
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
