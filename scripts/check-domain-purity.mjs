import { readdirSync, readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DOMAIN_DIR = join(__dirname, '..', 'src', 'domain');

function collectFiles(dir) {
  const entries = readdirSync(dir, { withFileTypes: true });
  return entries.flatMap(e => {
    const full = join(dir, e.name);
    return e.isDirectory() ? collectFiles(full) : [full];
  });
}

const tsFiles = collectFiles(DOMAIN_DIR).filter(f => f.endsWith('.ts') || f.endsWith('.tsx'));
const violations = [];

for (const file of tsFiles) {
  const content = readFileSync(file, 'utf8');
  const lines = content.split('\n');
  lines.forEach((line, i) => {
    if (/from ['"]react['"]/.test(line) || /require\(['"]react['"]\)/.test(line)) {
      violations.push(`  ${file}:${i + 1}: ${line.trim()}`);
    }
  });
}

if (violations.length > 0) {
  console.error('ERRO: imports de React detectados em src/domain/:');
  violations.forEach(v => console.error(v));
  process.exit(1);
} else {
  console.log('OK: sem imports de React em src/domain/');
}
