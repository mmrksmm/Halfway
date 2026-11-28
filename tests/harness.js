// Tiny zero-dependency test harness that runs in the browser.
const registered = [];

export function test(name, fn) {
  registered.push({ name, fn });
}

export async function run() {
  const out = [];
  for (const t of registered) {
    try {
      await t.fn();
      out.push({ name: t.name, ok: true });
    } catch (e) {
      out.push({ name: t.name, ok: false, error: String((e && e.message) || e) });
    }
  }
  return out;
}

const show = (v) => JSON.stringify(v);

export const assert = {
  ok(v, msg) {
    if (!v) throw new Error(msg || `expected truthy, got ${show(v)}`);
  },
  equal(actual, expected, msg) {
    if (actual !== expected) throw new Error(`${msg ? msg + ': ' : ''}expected ${show(expected)}, got ${show(actual)}`);
  },
  deepEqual(actual, expected, msg) {
    if (show(actual) !== show(expected)) throw new Error(`${msg ? msg + ': ' : ''}expected ${show(expected)}, got ${show(actual)}`);
  },
  match(str, re, msg) {
    if (typeof str !== 'string' || !re.test(str)) throw new Error(`${msg ? msg + ': ' : ''}${show(str)} does not match ${re}`);
  },
};
