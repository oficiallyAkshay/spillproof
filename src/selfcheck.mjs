// The root of this package, and whether this checkout holds the suite's planted-leak builder (test/plants.mjs).
// An installed package ships neither the suite nor any sample: nothing is stored, so there is nothing to freeze.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PLANTS_MODULE = path.join(ROOT, 'test', 'plants.mjs');
export const hasPlants = () => fs.existsSync(PLANTS_MODULE);
