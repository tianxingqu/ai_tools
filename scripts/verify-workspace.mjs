import { existsSync, readFileSync } from 'node:fs';

const requiredFiles = [
  'package.json',
  'pnpm-workspace.yaml',
  'apps/api/package.json',
  'apps/web/package.json',
  'packages/shared/package.json',
];

for (const file of requiredFiles) {
  if (!existsSync(file)) {
    throw new Error(`Missing ${file}`);
  }
}

const rootPackage = JSON.parse(readFileSync('package.json', 'utf8'));

if (!rootPackage.scripts?.test) {
  throw new Error('Root package.json must define a test script');
}

if (!rootPackage.scripts?.['test:api']) {
  throw new Error('Root package.json must define a test:api script');
}

if (!rootPackage.scripts?.['test:web']) {
  throw new Error('Root package.json must define a test:web script');
}
