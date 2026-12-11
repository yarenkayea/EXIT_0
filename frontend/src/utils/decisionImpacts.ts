type Tone = 'gain' | 'cost';

export interface DecisionImpact {
  key: string;
  label: string;
  value: string;
  tone: Tone;
  weight: number;
  detail?: string;
}

const metrics = [
  { key: 'group_cohesion', label: 'Grup uyumu', threshold: 8, higherIsBetter: true },
  { key: 'health', label: 'Sağlık', threshold: 8, higherIsBetter: true },
  { key: 'time_remaining_minutes', label: 'Kalan süre', threshold: 8, higherIsBetter: true, unit: ' dk' },
  { key: 'stress', label: 'Stres', threshold: 8, higherIsBetter: false },
  { key: 'energy', label: 'Enerji', threshold: 8, higherIsBetter: true },
  { key: 'resources', label: 'Kaynak', threshold: 10, higherIsBetter: true },
  { key: 'information', label: 'Bilgi', threshold: 10, higherIsBetter: true },
  { key: 'zone_stability', label: 'Bölge kararlılığı', threshold: 8, higherIsBetter: true },
] as const;

type ImpactState = Partial<Record<(typeof metrics)[number]['key'], unknown>> & {
  items?: unknown;
  evidence?: unknown;
};

const number = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 });

function labelEntries(value: unknown) {
  const entries = new Map<string, string>();
  if (!Array.isArray(value)) return entries;
  for (const entry of value) {
    if (typeof entry === 'string') {
      entries.set(entry, entry.replaceAll('_', ' '));
    } else if (entry && typeof entry === 'object' && typeof entry.code === 'string') {
      const label = entry.name ?? entry.title;
      entries.set(entry.code, typeof label === 'string' ? label : entry.code.replaceAll('_', ' '));
    }
  }
  return entries;
}

export function getDecisionImpacts(before: ImpactState, after: ImpactState): DecisionImpact[] {
  const impacts: DecisionImpact[] = [];
  for (const metric of metrics) {
    const previous = before[metric.key];
    const next = after[metric.key];
    if (typeof previous !== 'number' || typeof next !== 'number' ||
      !Number.isFinite(previous) || !Number.isFinite(next)) continue;

    const change = Math.round((next - previous) * 100) / 100;
    if (change === 0) continue;
    const unit = 'unit' in metric ? metric.unit : '';
    const tone = (change > 0) === metric.higherIsBetter ? 'gain' : 'cost';
    impacts.push({
      key: metric.key,
      label: metric.label,
      value: `${change > 0 ? '+' : '−'}${number.format(Math.abs(change))}${unit}`,
      tone,
      weight: Math.abs(change) / metric.threshold,
      detail: `${number.format(previous)}${unit} → ${number.format(next)}${unit}`,
    });
  }

  for (const type of ['items', 'evidence'] as const) {
    if (!Array.isArray(before[type]) || !Array.isArray(after[type])) continue;
    const previous = labelEntries(before[type]);
    const next = labelEntries(after[type]);
    for (const [code, label] of next) {
      if (!previous.has(code)) impacts.push({
        key: `${type}:${code}`,
        label,
        value: type === 'items' ? 'Alındı' : 'Kanıt bulundu',
        tone: 'gain',
        weight: 1.2,
      });
    }
    for (const [code, label] of previous) {
      if (!next.has(code)) impacts.push({
        key: `${type}:${code}`,
        label,
        value: type === 'items' ? 'Envanterden çıktı' : 'Kanıt havuzundan çıktı',
        tone: 'cost',
        weight: 1,
      });
    }
  }

  return impacts;
}

export function getShortImpacts(impacts: DecisionImpact[]) {
  const ranked = [...impacts].sort((left, right) => right.weight - left.weight);
  const first = ranked[0];
  if (!first || first.weight < 1) return [];
  const time = ranked.find(impact => impact.key === 'time_remaining_minutes');
  const ordered = [first, ...(time && time !== first ? [time] : [])];
  for (const impact of ranked) {
    if (ordered.length >= 3) break;
    if (impact.weight >= 1 && !ordered.includes(impact)) ordered.push(impact);
  }
  return ordered;
}
