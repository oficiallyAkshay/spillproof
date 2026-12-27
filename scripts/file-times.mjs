// A test reporter that prints the seconds of each test file, slowest first, as the lines of test/timings.json. scripts/shard.mjs
// reads that file to give each part the same amount of work: copy the lines there when the parts drift apart.
export default async function* fileTimes(source) {
  const seconds = {};
  for await (const { type, data } of source) {
    if ((type !== 'test:pass' && type !== 'test:fail') || data.nesting !== 0 || !data.file) continue;
    const file = `test/${data.file.split('/').pop()}`;
    seconds[file] = (seconds[file] || 0) + data.details.duration_ms / 1000;
  }
  yield 'seconds of each file:\n';
  for (const [file, s] of Object.entries(seconds).sort((a, b) => b[1] - a[1])) yield `  "${file}": ${s.toFixed(1)},\n`;
}
