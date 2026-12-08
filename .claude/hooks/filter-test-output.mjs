// PreToolUse hook (spec section 2A, DECISIONS DEC-004).
// Rewrites plain test commands so only failure lines and the last lines of
// output reach the model. Compound commands are left untouched so the hook
// can never be used to skip an "ask" rule (e.g. `pnpm test && git push`).
// It never returns a permission decision: normal permission rules still apply.

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  let cmd = '';
  try {
    cmd = String(JSON.parse(raw)?.tool_input?.command ?? '').trim();
  } catch {
    return done();
  }

  const isTest =
    /^(npx\s+(-y\s+)?)?vitest(\s|$)/.test(cmd) ||
    /^npx\s+(-y\s+)?playwright\s+test(\s|$)/.test(cmd) ||
    /^(pnpm|npm|yarn)\s+(run\s+)?test(:[\w:-]+)?(\s|$)/.test(cmd) ||
    /^pnpm\s+(exec\s+)?(vitest|playwright\s+test)(\s|$)/.test(cmd);

  const isCompound = /&&|\|\||;|\||`|\$\(|\n|>|</.test(cmd);

  if (!isTest || isCompound) return done();

  // Keep failure context plus the summary at the end; preserve the exit code.
  const filtered =
    `set -o pipefail; ${cmd} 2>&1 | ` +
    `awk '{ buf[NR%60]=$0 } /FAIL|✗|×|Error|error:|failed/ { if (shown++ < 80) print } ` +
    `END { print "----- last lines -----"; s = NR>60 ? NR-59 : 1; for (i=s;i<=NR;i++) print buf[i%60] }'`;

  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        updatedInput: { command: filtered },
      },
    })
  );
});

function done() {
  process.stdout.write('{}');
}
