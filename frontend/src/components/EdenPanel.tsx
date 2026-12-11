import React from 'react';
import { AnalysisResponse, GameSession } from '../types/game';
import {
  Cpu,
  X,
  AlertTriangle,
  Sliders,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

interface EdenPanelProps {
  isOpen: boolean;
  onClose: () => void;
  analysis: AnalysisResponse | null;
  session: GameSession;
  onOpenSensitivity: () => void;
}

export const EdenPanel: React.FC<EdenPanelProps> = ({
  isOpen,
  onClose,
  analysis,
  session,
  onOpenSensitivity,
}) => {
  if (!isOpen || !analysis) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(8px)',
        zIndex: 1000,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '1.5rem',
      }}
    >
      <div
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '780px',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '1.75rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.25rem',
          border: '1px solid rgba(56, 189, 248, 0.4)',
          boxShadow: '0 0 40px rgba(14, 165, 233, 0.25)',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Cpu size={20} color="#38bdf8" />
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '0.05em' }} className="font-mono">
                EDEN // DECISION ANALYSIS
              </h2>
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }} className="font-mono">
              EMERGENCY DECISION EVALUATION NETWORK — DSS SUB-MODULE
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              padding: '0.4rem',
              color: 'var(--text-muted)',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            <X size={20} />
          </button>
        </div>

        <div style={{ background: '#0d292b', border: '1px solid #407d76', borderRadius: '6px', padding: '0.85rem 1rem' }}>
          <h3 style={{ fontSize: '0.8rem', color: '#b8ffe9', margin: '0 0 0.3rem' }}>EDEN önerisi</h3>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: '#fff' }}>
            {analysis.recommended_choice_label || 'Bu sahnede önerilen bir seçenek yok.'}
          </div>
        </div>

        {/* Fundamental Principle Banner */}
        <div
          style={{
            background: 'rgba(255, 255, 255, 0.03)',
            borderLeft: '3px solid #0ea5e9',
            padding: '0.5rem 0.85rem',
            borderRadius: '4px',
            fontSize: '0.75rem',
            color: 'var(--text-secondary)',
            fontStyle: 'italic',
          }}
        >
          "Sistem karar vericiyi destekler; karar vericinin yerine karar vermez." Karar verici herhangi bir seçeneği tercih etmekte tamamen özgürdür.
        </div>

        {/* Dynamic Invalidation Notice */}
        {analysis.dynamic_notice && (
          <div
            style={{
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.5)',
              borderRadius: '6px',
              padding: '0.85rem 1rem',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.65rem',
            }}
          >
            <AlertTriangle size={20} color="#ef4444" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#f87171' }} className="font-mono">
                DİNAMİK GÜNCELLEME: ÖNCEKİ ÖNERİ İPTAL EDİLDİ
              </div>
              <div style={{ fontSize: '0.8rem', color: '#fecaca', marginTop: '0.2rem' }}>
                {analysis.dynamic_notice}
              </div>
            </div>
          </div>
        )}

        {/* Current State Snapshot & Method Meta */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: '0.65rem',
            background: 'rgba(0, 0, 0, 0.3)',
            padding: '0.85rem',
            borderRadius: '6px',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }} className="font-mono">KULLANILAN METOT</div>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#38bdf8' }} className="font-mono">
              {analysis.method}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }} className="font-mono">MODEL GÜVENİ (CONFIDENCE)</div>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#34d399' }} className="font-mono">
              %{Math.round(analysis.model_confidence * 100)}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }} className="font-mono">BİLGİ SEVİYESİ</div>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#fbbf24' }} className="font-mono">
              {session.information} / 100
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }} className="font-mono">BÖLGE KARARLILIĞI</div>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#f87171' }} className="font-mono">
              {session.zone_stability} / 100
            </div>
          </div>
        </div>

        {/* Criterion Weights (if available) */}
        {analysis.explanation.criteria_weights && Object.keys(analysis.explanation.criteria_weights).length > 0 && (
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.4rem' }} className="font-mono">
              {analysis.method === 'FINAL_TOPSIS' ? 'KRİTER AĞIRLIKLARI (FİNAL)' : 'KRİTER AĞIRLIKLARI (AHP ÖNCELİKLERİ)'}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {Object.entries(analysis.explanation.criteria_weights).map(([k, w]) => (
                <div
                  key={k}
                  style={{
                    background: 'rgba(255, 255, 255, 0.04)',
                    padding: '0.3rem 0.6rem',
                    borderRadius: '4px',
                    border: '1px solid var(--border-subtle)',
                    fontSize: '0.75rem',
                  }}
                >
                  <span style={{ color: 'var(--text-secondary)' }}>{k}: </span>
                  <span style={{ color: '#38bdf8', fontWeight: 600 }} className="font-mono">
                    {typeof w === 'number' ? (w < 1 ? w.toFixed(3) : w) : w}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Alternatives Ranking */}
        <div>
          <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.4rem' }} className="font-mono">
            ALTERNATİF SIRALAMASI // MODEL DEĞERLENDİRMESİ
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {analysis.ranking.map((item) => {
              const isBest = item.choice_id === analysis.recommended_choice_id;
              const pct = Math.max(10, Math.min(100, Math.round(item.score * 100)));

              return (
                <div
                  key={item.choice_id}
                  style={{
                    padding: '0.65rem 0.85rem',
                    background: isBest ? 'rgba(14, 165, 233, 0.1)' : 'rgba(255, 255, 255, 0.02)',
                    border: isBest ? '1px solid rgba(56, 189, 248, 0.5)' : '1px solid var(--border-subtle)',
                    borderRadius: '6px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span
                        style={{
                          width: '20px',
                          height: '20px',
                          borderRadius: '3px',
                          background: isBest ? '#0284c7' : 'rgba(255, 255, 255, 0.1)',
                          color: '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                        }}
                        className="font-mono"
                      >
                        {item.rank}
                      </span>
                      <span style={{ fontSize: '0.85rem', fontWeight: isBest ? 600 : 400, color: 'var(--text-primary)' }}>
                        {item.label}
                      </span>
                    </div>
                    <span className="font-mono" style={{ fontSize: '0.85rem', fontWeight: 700, color: isBest ? '#38bdf8' : 'var(--text-secondary)' }}>
                      {item.score.toFixed(2)}
                    </span>
                  </div>

                  <div className="gauge-track" style={{ height: '4px' }}>
                    <div
                      className="gauge-fill"
                      style={{
                        width: `${pct}%`,
                        background: isBest ? '#38bdf8' : 'rgba(255, 255, 255, 0.3)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Explainability Block */}
        <div
          style={{
            background: 'rgba(22, 29, 40, 0.6)',
            padding: '1rem',
            borderRadius: '6px',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.65rem',
          }}
        >
          <div style={{ fontSize: '0.85rem', color: '#e2e8f0', lineHeight: 1.5 }}>
            {analysis.explanation.summary}
          </div>

          {/* Advantages */}
          {analysis.explanation.advantages.length > 0 && (
            <div>
              <span style={{ fontSize: '0.7rem', fontWeight: 600, color: '#34d399' }} className="font-mono">
                AVANTAJLAR (+)
              </span>
              <ul style={{ listStyle: 'none', marginTop: '0.2rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                {analysis.explanation.advantages.map((adv, i) => (
                  <li key={i} style={{ fontSize: '0.8rem', color: '#a7f3d0', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <CheckCircle2 size={12} color="#34d399" /> {adv}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Disadvantages */}
          {analysis.explanation.disadvantages.length > 0 && (
            <div>
              <span style={{ fontSize: '0.7rem', fontWeight: 600, color: '#f87171' }} className="font-mono">
                RİSKLER VE DEZAVANTAJLAR (-)
              </span>
              <ul style={{ listStyle: 'none', marginTop: '0.2rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                {analysis.explanation.disadvantages.map((dis, i) => (
                  <li key={i} style={{ fontSize: '0.8rem', color: '#fecaca', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <XCircle size={12} color="#ef4444" /> {dis}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem' }}>
          {(analysis.method === 'TOPSIS' || analysis.method === 'FINAL_TOPSIS') ? (
            <button
              onClick={onOpenSensitivity}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.55rem 0.9rem',
                background: 'rgba(139, 92, 246, 0.15)',
                border: '1px solid rgba(139, 92, 246, 0.4)',
                color: '#c4b5fd',
                borderRadius: '6px',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Sliders size={14} /> DUYARLILIK ANALİZİ (SENSITIVITY)
            </button>
          ) : (
            <div />
          )}

          <button
            onClick={onClose}
            style={{
              padding: '0.55rem 1.25rem',
              background: '#0284c7',
              color: '#ffffff',
              borderRadius: '6px',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Anladım, Karar Ekranına Dön
          </button>
        </div>
      </div>
    </div>
  );
};
