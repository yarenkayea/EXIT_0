import type { DecisionImpact } from '../utils/decisionImpacts';
import '../styles/decision-impact.css';

export function DecisionImpactNotice({ impacts }: { impacts: DecisionImpact[] }) {
  if (!impacts.length) return null;
  return (
    <div className="decision-impact-notice" role="status">
      <strong>Kararın etkisi</strong>
      <ul>
        {impacts.map(impact => (
          <li key={impact.key}>
            {impact.label} <b data-tone={impact.tone}>{impact.value}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DecisionImpactDetails({ impacts }: { impacts: DecisionImpact[] }) {
  if (!impacts.length) return null;
  return (
    <details className="decision-impact-details">
      <summary>Kararın etkilerini incele</summary>
      <dl>
        {impacts.map(impact => (
          <div key={impact.key}>
            <dt>{impact.label}</dt>
            <dd>{impact.detail && <span>{impact.detail}</span>} <b data-tone={impact.tone}>{impact.value}</b></dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
