import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const projectRoot = path.resolve(__dirname, '..');
const sourceDir = path.resolve(projectRoot, '..', 'ken-japanese-learning', 'src', 'data');
const targetDir = path.resolve(projectRoot, 'src', 'data');

if (!fs.existsSync(sourceDir)) {
  console.error(`Source data directory not found: ${sourceDir}`);
  process.exit(1);
}

fs.mkdirSync(targetDir, { recursive: true });

const files = fs.readdirSync(sourceDir).filter((file) => file.endsWith('.js')).sort();
let totalBytes = 0;

for (const file of files) {
  const srcPath = path.join(sourceDir, file);
  const destPath = path.join(targetDir, file);
  fs.copyFileSync(srcPath, destPath);
  const stat = fs.statSync(destPath);
  totalBytes += stat.size;
}

console.log(`Synced ${files.length} data files (${(totalBytes / 1024).toFixed(1)} KB) -> ${targetDir}`);
