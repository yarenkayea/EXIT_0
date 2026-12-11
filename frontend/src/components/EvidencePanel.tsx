import React from 'react';
import { EvidenceItem } from '../types/game';
import { Search, X } from 'lucide-react';
import { EvidencePreview } from './PixelArtifacts';

interface EvidencePanelProps {
  isOpen: boolean;
  onClose: () => void;
  evidence: EvidenceItem[];
  posterior: Record<string, number>;
}

export const EvidencePanel: React.FC<EvidencePanelProps> = ({
  isOpen,
  onClose,
  evidence,
  posterior,
}) => {
  if (!isOpen) return null;

  const hypothesisLabels: Record<string, string> = {
    environmental_corruption: 'Çevresel Bozulma (Environmental Corruption)',
    residual_entity: 'Artık Varlık / Bilinç (Residual Entity)',
    false_safe_zone: 'Sahte Güvenli Alan (False Safe-Zone)',
    participant_action: 'Katılımcı Müdahalesi (Participant Action)',
    instruction_system_error: 'Yönerge Sistem Hatası (System Instruction Error)',
  };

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
          maxWidth: '720px',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '1.75rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.25rem',
          border: '1px solid rgba(56, 189, 248, 0.4)',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Search size={20} color="#38bdf8" />
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)' }} className="font-mono">
              KANIT HAVUZU VE BAYES TEHDİT MODELİ
            </h2>
          </div>
          <button onClick={onClose} style={{ padding: '0.4rem', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        {/* Bayesian Threat Model Chart */}
        <div
          style={{
            background: 'rgba(0, 0, 0, 0.35)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '6px',
            padding: '1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#38bdf8' }} className="font-mono">
              GÜNCEL TEHDİT HİPOTEZİ DAĞILIMI (POSTERIOR)
            </span>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }} className="font-mono">
              P(H|E) = [P(E|H)*P(H)] / P(E)
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {Object.entries(posterior).map(([hKey, prob]) => {
              const pct = Math.round(prob * 100);
              const label = hypothesisLabels[hKey] || hKey;
              return (
                <div key={hKey}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.2rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
                    <span className="font-mono" style={{ fontWeight: 700, color: pct >= 40 ? '#f87171' : '#38bdf8' }}>
                      %{pct}
                    </span>
                  </div>
                  <div className="gauge-track">
                    <div
                      className="gauge-fill"
                      style={{
                        width: `${pct}%`,
                        background: pct >= 40 ? 'linear-gradient(90deg, #f59e0b, #ef4444)' : 'linear-gradient(90deg, #0284c7, #38bdf8)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Evidence List */}
        <div>
          <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.5rem' }} className="font-mono">
            TOPLANAN KANITLAR ({evidence.length})
          </div>

          {evidence.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--text-muted)', fontSize: '0.85rem' }} className="font-mono">
              Henüz doğrulanmış bir anomalik kanıt toplanmadı.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {evidence.map((ev) => (
                <div
                  key={ev.code}
                  style={{
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid var(--border-subtle)',
                    padding: '0.85rem',
                    borderRadius: '6px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                    <span style={{ fontWeight: 600, color: '#f8fafc', fontSize: '0.9rem' }}>
                      {ev.title}
                    </span>
                    <span className="badge badge-emergency" style={{ fontSize: '0.65rem' }}>
                      {ev.code}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                    {ev.description}
                  </div>
                  <EvidencePreview code={ev.code} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            alignSelf: 'flex-end',
            padding: '0.5rem 1.25rem',
            background: 'rgba(255, 255, 255, 0.08)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-primary)',
            borderRadius: '6px',
            fontSize: '0.85rem',
            cursor: 'pointer',
          }}
        >
          Kapat
        </button>
      </div>
    </div>
  );
};
