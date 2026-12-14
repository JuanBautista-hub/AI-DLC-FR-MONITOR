import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

function findLcov(dir) {
  if (!existsSync(dir)) return null;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    let st;
    try {
      st = statSync(full);
    } catch {
      continue;
    }
    if (st.isDirectory()) {
      const nested = findLcov(full);
      if (nested) return nested;
    } else if (entry === 'lcov.info') {
      return full;
    }
  }
  return null;
}

const file = findLcov('coverage');
if (!file) {
  console.error('No se encontró coverage/**/lcov.info');
  process.exit(1);
}

let lf = 0;
let lh = 0;
for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
  if (line.startsWith('LF:')) lf += Number(line.slice(3));
  else if (line.startsWith('LH:')) lh += Number(line.slice(3));
}

if (lf === 0) {
  console.error(`El reporte de cobertura no contiene líneas: ${file}`);
  process.exit(1);
}

const pct = (lh / lf) * 100;
console.log(`Cobertura Angular: ${pct.toFixed(2)}% (${lh}/${lf} líneas) en ${file}`);
if (pct < 80) {
  console.error('Por debajo del piso de 80 % de líneas.');
  process.exit(1);
}
