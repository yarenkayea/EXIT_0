import { useState } from 'react';
import type { CSSProperties } from 'react';
import { api } from '../api/client';
import type { RouteSimulationOption, RouteSimulationResult, RouteSummary } from '../types/game';
import { RoutePlayback } from './RoutePlayback';

const buttonStyle: CSSProperties = {
  padding: '0.65rem 1rem',
  background: '#0369a1',
  color: '#fff',
  borderRadius: '6px',
  fontWeight: 700,
};

const selectStyle: CSSProperties = {
  maxWidth: '100%',
  padding: '0.4rem',
  background: '#111827',
  color: 'var(--text-primary)',
  border: '1px solid #475569',
  borderRadius: '4px',
};

function evacuation(route: RouteSummary) {
  if (route.physical_evacuated_count !== null) {
    return `${route.physical_evacuated_count} / ${route.total_participants}`;
  }
  if (route.physical_evacuated_min > 0) {
    return `En az ${route.physical_evacuated_min} / ${route.total_participants}`;
  }
  return 'Belirsiz';
}

export function RouteSimulationPanel({ sessionId }: { sessionId: string }) {
  const [options, setOptions] = useState<RouteSimulationOption[] | null>(null);
  const [decisionId, setDecisionId] = useState<number>();
  const [choiceId, setChoiceId] = useState('');
  const [result, setResult] = useState<RouteSimulationResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const decision = options?.find(option => option.decision_log_id === decisionId);

  async function loadOptions() {
    setBusy(true);
    setError('');
    try {
      setOptions(await api.getRouteSimulationOptions(sessionId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Karar listesi yüklenemedi.');
    } finally {
      setBusy(false);
    }
  }

  async function simulate() {
    if (!decision || !choiceId) return;
    setBusy(true);
    setError('');
    setResult(null);
    try {
      setResult(await api.simulateRoute(sessionId, decision.decision_log_id, choiceId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Alternatif rota hesaplanamadı.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {options === null ? (
        <button type="button" disabled={busy} onClick={loadOptions} style={buttonStyle}>
          {busy ? 'Kararlar yükleniyor…' : 'Alternatif Rotayı Simüle Et'}
        </button>
      ) : (
        <>
          <h2>Alternatif rota</h2>
          {options.length === 0 ? <p>Bu oyunda simüle edilebilir alternatif karar bulunamadı.</p> : (
            <>
              <p>Geçmiş bir karar için alternatif seç. EDEN sonraki sahnelerde önerdiği seçenekleri uygular.</p>
              <div style={{ display: 'grid', gap: '0.75rem', justifyItems: 'start' }}>
                <label>
                  Karar{' '}
                  <select style={selectStyle} value={decisionId ?? ''} disabled={busy} onChange={event => {
                    setDecisionId(Number(event.target.value) || undefined);
                    setChoiceId('');
                    setResult(null);
                    setError('');
                  }}>
                    <option value="">Karar seç</option>
                    {options.map(option => (
                      <option key={option.decision_log_id} value={option.decision_log_id}>
                        {option.step}. {option.scene}
                      </option>
                    ))}
                  </select>
                </label>
                {decision && (
                  <>
                    <div>Oyundaki seçim: {decision.selected}</div>
                    <label>
                      Alternatif{' '}
                      <select style={selectStyle} value={choiceId} disabled={busy} onChange={event => {
                        setChoiceId(event.target.value);
                        setResult(null);
                        setError('');
                      }}>
                        <option value="">Alternatif seç</option>
                        {decision.alternatives.map(choice => (
                          <option key={choice.id} value={choice.id}>{choice.label}</option>
                        ))}
                      </select>
                    </label>
                  </>
                )}
                <button type="button" disabled={!choiceId || busy} onClick={simulate}
                  style={{ ...buttonStyle, opacity: !choiceId || busy ? 0.55 : 1 }}>
                  {busy ? 'Rota hesaplanıyor…' : 'Rotayı simüle et'}
                </button>
              </div>
            </>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {result && (
        <>
          <RoutePlayback frames={result.steps} />
          <div aria-live="polite" style={{ marginTop: '1rem', overflowX: 'auto' }}>
          <table style={{ textAlign: 'left', borderSpacing: '0.75rem' }}>
            <thead>
              <tr><th scope="col">Sonuç</th><th scope="col">Oynadığın rota</th><th scope="col">Alternatif rota</th></tr>
            </thead>
            <tbody>
              <tr><th scope="row">Final</th><td>{result.actual.ending_title}</td><td>{result.alternative.ending_title}</td></tr>
              <tr><th scope="row">Fiziksel tahliye</th><td>{evacuation(result.actual)}</td><td>{evacuation(result.alternative)}</td></tr>
              <tr>
                <th scope="row">Kalan süre</th>
                <td>{result.actual.time_remaining_minutes} dk</td>
                <td>{result.alternative.time_remaining_minutes} dk</td>
              </tr>
            </tbody>
          </table>
          </div>
        </>
      )}
    </>
  );
}
