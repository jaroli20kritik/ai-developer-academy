// Runs every example marked "run" in content/days and compares it with the output shown. "@run" is filled in.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'days-')); let n = 0, bad = 0;
const only = process.argv[2];
for (const f of fs.readdirSync('content/days').filter(f => !only || f.includes(only))) {
  const p = `content/days/${f}`; let text = fs.readFileSync(p, 'utf8'), changed = false;
  text = text.replace(/```(csharp|python) run( web)?\n([\s\S]*?)```\n```out\n([\s\S]*?)```/g, (all, lang, web, code, want) => {
    n++; const file = path.join(tmp, `ex${n}.${lang === 'csharp' ? 'cs' : 'py'}`);
    fs.writeFileSync(file, lang === 'csharp' ? `${web ? '#:sdk Microsoft.NET.Sdk.Web\n' : ''}#:property PublishAot=false\n${code}` : code);
    const r = spawnSync(lang === 'csharp' ? 'dotnet' : 'python3', lang === 'csharp' ? ['run', file] : [file], { encoding: 'utf8', cwd: tmp });
    const got = r.stdout.split('\n').filter(l => !l.includes(': warning ')).map(l => l.trimEnd()).join('\n').trim();
    if (want.trim() === '@run' && r.status === 0) { changed = true; return all.replace('@run', () => got); }
    if (got !== want.split('\n').map(l => l.trimEnd()).join('\n').trim()) { bad++; console.log(`MISMATCH ${f} #${n}\n--- shown\n${want}--- real\n${got}\n${r.stderr.slice(0, 600)}`); }
    return all;
  });
  if (changed) fs.writeFileSync(p, text);
}
console.log(`${n} examples run, ${bad} mismatches`); process.exit(bad ? 1 : 0);
