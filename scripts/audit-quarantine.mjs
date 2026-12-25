import fs from 'node:fs';
import path from 'node:path';
import { register } from 'tsx/esm/api';

register();

const { cullDuplicateSwitches } = await import('../src/utils/switchDeduplicator.ts');
const { formatQuarantineReasonBreakdown, summarizeQuarantineReasons } = await import('../src/utils/switchQuarantine.ts');

function auditSnapshot(label, switches) {
  const deduped = cullDuplicateSwitches(switches).switches;
  const summary = summarizeQuarantineReasons(deduped, 15);
  console.log(
    `[quarantine-audit] ${label}: total=${deduped.length} (raw=${switches.length}) active=${deduped.length - summary.totalQuarantined} quarantined=${summary.totalQuarantined}`
  );
  console.log(`  quarantineReason breakdown: ${formatQuarantineReasonBreakdown(summary)}`);
  if (summary.topFlagged.length > 0) {
    console.log('  top flagged:');
    for (const s of summary.topFlagged) {
      console.log(`    - [score=${s.score}] ${s.id} (${s.name}): ${s.reason} — ${s.detail}`);
    }
  }
  return summary;
}

const dataDir = path.resolve(process.cwd(), 'public/data');
const defaultSwitches = JSON.parse(fs.readFileSync(path.join(dataDir, 'default-switches.json'), 'utf8')).switches || [];
auditSnapshot('default', defaultSwitches);

const extDir = path.join(dataDir, 'extended');
if (fs.existsSync(extDir)) {
  const allExtended = [...defaultSwitches];
  for (const file of fs.readdirSync(extDir).filter((f) => f.endsWith('.json')).sort()) {
    const shard = JSON.parse(fs.readFileSync(path.join(extDir, file), 'utf8')).switches || [];
    auditSnapshot(`shard:${file}`, shard);
    allExtended.push(...shard);
  }
  auditSnapshot('default+extended', allExtended);
}
