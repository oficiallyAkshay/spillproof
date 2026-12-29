// A test reporter that prints the seconds of each test file, slowest first, as the lines of test/timings.json. scripts/shard.mjs
// reads that file to give each part the same amount of work: copy the lines there when the parts drift apart.
// The time is the one the runner reports for the file it started (its summary), never the file that defines the tests:
// test/planted-matrix-N.test.mjs run their tests from the shared test/matrix-group.mjs.
export default async function* fileTimes(source) {
  const seconds = {};
  for await (const { type, data } of source) {
    if (type !== 'test:summary' || !data.file) continue;
    const file = `test/${data.file.split('/').pop()}`;
    seconds[file] = (seconds[file] || 0) + data.duration_ms / 1000;
  }
  yield 'seconds of each file:\n';
  for (const [file, s] of Object.entries(seconds).sort((a, b) => b[1] - a[1])) yield `  "${file}": ${s.toFixed(1)},\n`;
}
