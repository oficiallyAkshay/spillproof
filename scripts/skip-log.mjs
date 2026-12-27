// A test reporter that writes one line for each skipped (or todo) test: "<test name>". Used with scripts/no-skips.mjs in CI, so
// a skip never passes unseen. It prints nothing for a test that ran.
export default async function* skipLog(source) {
  for await (const event of source) {
    if (event.type !== 'test:pass' && event.type !== 'test:fail') continue;
    const d = event.data;
    if (d.details?.type === 'suite') continue;
    if (d.skip || d.todo) yield `${String(d.name).replace(/\s+/g, ' ')}\n`;
  }
}
