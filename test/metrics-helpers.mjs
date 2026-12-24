import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
export const mk = () => fs.mkdtempSync(path.join(os.tmpdir(), 'lg-metrics-'));
