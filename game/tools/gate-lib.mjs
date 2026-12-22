// Kapufuttato dontesi logikaja (W01 4.8): tiszta fuggvenyek, a
// selftest:gates es az egysegtesztek ezeket probaljak.

export const GATE_KINDS = ['static', 'build', 'functional', 'sim', 'perf', 'visual', 'owner'];

/**
 * A kapu vegso statusza. Szabalyok:
 * - CI profilon teljesitmeny- es latvanykapu nem adhat PASS-t: NOT RUN.
 * - Tulajdonosi kapu (owner) gepi futasbol nem PASS-olhato: a definicio
 *   holdStatus mezoje dont (HOLD vagy NOT RUN).
 * - maxStatus korlat (pl. bongeszos teszt nelkul QG-STAB-01 legfeljebb HOLD).
 * - Egyebkent a lepesek eredmenye dont: PASS vagy FAIL.
 */
export function decideGateStatus(definition, profile, stepsOk) {
  if ((definition.kind === 'perf' || definition.kind === 'visual') && profile === 'CI') {
    return 'NOT RUN';
  }
  if (!stepsOk) return 'FAIL';
  if (definition.kind === 'owner') return definition.holdStatus ?? 'HOLD';
  if (definition.maxStatus !== undefined) return definition.maxStatus;
  return 'PASS';
}

export function parseGateArgs(argv) {
  const parsed = { gate: undefined, sprint: undefined, profile: 'CI', scenario: undefined };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--sprint') parsed.sprint = argv[++i];
    else if (arg === '--profile') parsed.profile = argv[++i];
    else if (arg === '--scenario') parsed.scenario = argv[++i];
    else if (arg.startsWith('--')) throw new Error(`ismeretlen kapcsolo: ${arg}`);
    else if (parsed.gate === undefined) parsed.gate = arg;
    else throw new Error(`varatlan argumentum: ${arg}`);
  }
  return parsed;
}

const REQUIRED_EVIDENCE_FIELDS = [
  'schemaVersion',
  'sprint',
  'gate',
  'status',
  'buildId',
  'commit',
  'timestampUtc',
  'profile',
  'hardware',
  'browser',
  'scenario',
  'measurements',
  'thresholds',
  'runs',
  'operator',
  'attachments',
  'notes',
];

const STATUSES = ['PASS', 'HOLD', 'FAIL', 'NOT RUN'];
const PROFILES = ['D-REF', 'D-MIN', 'M-REF', 'CI'];

/** Visszaadja a bizonyitek-objektum problemait; ures lista = ervenyes. */
export function validateEvidence(evidence) {
  const issues = [];
  if (typeof evidence !== 'object' || evidence === null) return ['evidence: nem objektum'];
  for (const field of REQUIRED_EVIDENCE_FIELDS) {
    if (evidence[field] === undefined) issues.push(`evidence.${field}: hianyzik`);
  }
  if (evidence.schemaVersion !== 2) issues.push('evidence.schemaVersion: 2 kotelezo');
  if (!STATUSES.includes(evidence.status)) {
    issues.push(`evidence.status: ervenytelen '${String(evidence.status)}'`);
  }
  if (!PROFILES.includes(evidence.profile)) {
    issues.push(`evidence.profile: ervenytelen '${String(evidence.profile)}'`);
  }
  if (
    (evidence.gate?.startsWith('QG-PERF') || evidence.gate?.startsWith('QG-VIS')) &&
    evidence.profile === 'CI' &&
    evidence.status === 'PASS'
  ) {
    issues.push('evidence: teljesitmeny-/latvanykapu CI profilon nem lehet PASS');
  }
  if (evidence.scenario !== undefined && typeof evidence.scenario?.id !== 'string') {
    issues.push('evidence.scenario.id: sztring kotelezo');
  }
  return issues;
}
