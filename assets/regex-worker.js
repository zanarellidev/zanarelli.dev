// Evaluates a user pattern off the main thread; the page terminates it on timeout.
const MAX_KEPT = 500;
const MAX_COUNTED = 10000;

onmessage = ({ data: { pattern, flags, text } }) => {
  try {
    const global = flags.includes('g');
    const rx = new RegExp(pattern, global ? flags : flags + 'g');
    const matches = [];
    let total = 0;
    for (const m of text.matchAll(rx)) {
      total++;
      if (matches.length < MAX_KEPT) {
        const named = Object.entries(m.groups || {});
        const numbered = m.slice(1).map((value, i) => ['$' + (i + 1), value]);
        matches.push({ index: m.index, value: m[0], groups: named.length ? named : numbered });
      }
      // Without the g flag only the first match counts.
      if (!global || total >= MAX_COUNTED) break;
    }
    postMessage({ matches, total });
  } catch (error) {
    postMessage({ error: error.message });
  }
};
