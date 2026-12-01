// Ejecuta toda la batería: motor, interfaz (móvil emulado) y paquete de producción.
import { spawn, spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const run = (cmd, args) => spawnSync(cmd, args, { cwd: root, stdio: 'inherit' }).status === 0;

if (!run('node', ['scripts/copy-vendor.mjs']) || !run('node', ['tests/make-samples.mjs'])) process.exit(1);

const vite = spawn('npx', ['vite', '--port', '5173', '--strictPort'], { cwd: root, stdio: 'ignore' });
let ok = false;
try {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch('http://localhost:5173/')).ok) break;
    } catch {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  ok = run('node', ['tests/core.mjs']) && run('node', ['tests/ui.mjs']);
} finally {
  vite.kill();
}
ok = ok && run('npx', ['vite', 'build']) && run('node', ['tests/smoke-dist.mjs']);
process.exit(ok ? 0 : 1);
