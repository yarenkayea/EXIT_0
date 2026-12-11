import React from 'react';
import { DecisionLog } from '../types/game';
import { Archive, X, CheckCircle2, AlertCircle, Scale } from 'lucide-react';
import { DecisionImpactDetails } from './DecisionImpact';
import { getDecisionImpacts } from '../utils/decisionImpacts';

interface DecisionHistoryProps {
  isOpen: boolean;
  onClose: () => void;
  logs: DecisionLog[];
  onOpenWhatIf: (log: DecisionLog) => void;
}

export const DecisionHistory: React.FC<DecisionHistoryProps> = ({
  isOpen,
  onClose,
  logs,
  onOpenWhatIf,
}) => {
  if (!isOpen) return null;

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
          maxWidth: '850px',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '1.75rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.25rem',
          border: '1px solid rgba(168, 85, 247, 0.4)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Archive size={20} color="#a855f7" />
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)' }} className="font-mono">
              KARAR GEÇMİŞİ VE PİŞMANLIK (REGRET) ANALİZİ
            </h2>
          </div>
          <button onClick={onClose} style={{ padding: '0.4rem', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
          Alınan her karar EDEN anlık puanı ve pişmanlık değeriyle arşivlenir. Herhangi bir geçmiş karara tıklayarak karşı-olgusal <strong>What-if Projeksiyonu</strong> çalıştırabilirsiniz.
        </div>

        {logs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }} className="font-mono">
            Henüz kaydedilmiş bir karar bulunmamaktadır.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {logs.map((log, index) => {
              const followed = log.followed_recommendation;
              const regret = log.regret || 0;

              return (
                <div
                  key={log.id}
                  style={{
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '6px',
                    padding: '1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.65rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span className="font-mono" style={{ fontSize: '0.8rem', fontWeight: 700, color: '#a855f7' }}>
                        #{index + 1}
                      </span>
                      <span className="badge badge-emergency" style={{ fontSize: '0.7rem' }}>
                        {log.scene_id}
                      </span>
                      <span className="badge badge-cyan" style={{ fontSize: '0.7rem' }}>
                        {log.method_used}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {followed ? (
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#34d399', fontSize: '0.75rem' }} className="font-mono">
                          <CheckCircle2 size={14} /> EDEN UYUMLU
                        </span>
                      ) : (
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#fbbf24', fontSize: '0.75rem' }} className="font-mono">
                          <AlertCircle size={14} /> ÖNERİ REDDEDİLDİ
                        </span>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.65rem', fontSize: '0.8rem' }}>
                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>SEÇİLEN ALTERNATİF:</div>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        {log.ranking.find((r) => r.choice_id === log.selected_choice_id)?.label || log.selected_choice_id}
                      </div>
                      {typeof log.selected_score === 'number' && (
                        <div className="font-mono" style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                          Puan: {log.selected_score.toFixed(2)}
                        </div>
                      )}
                    </div>

                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>EDEN ÖNERİSİ:</div>
                      <div style={{ fontWeight: 600, color: '#38bdf8' }}>
                        {log.ranking.find((r) => r.choice_id === log.recommended_choice_id)?.label || log.recommended_choice_id || 'Belirtilmedi'}
                      </div>
                      {typeof log.recommended_score === 'number' && (
                        <div className="font-mono" style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                          Puan: {log.recommended_score.toFixed(2)}
                        </div>
                      )}
                    </div>

                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>PİŞMANLIK (REGRET):</div>
                      <div className="font-mono" style={{ fontWeight: 700, color: regret > 0.1 ? '#f87171' : '#34d399', fontSize: '0.95rem' }}>
                        {regret.toFixed(2)}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        {regret === 0 ? 'Optimal KDS kararı' : 'Alternatif puan farkı'}
                      </div>
                    </div>
                  </div>

                  <DecisionImpactDetails impacts={getDecisionImpacts(log.state_before, log.state_after)} />

                  {/* What-If Button */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '0.5rem' }}>
                    <button
                      onClick={() => onOpenWhatIf(log)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        padding: '0.4rem 0.8rem',
                        background: 'rgba(168, 85, 247, 0.15)',
                        border: '1px solid rgba(168, 85, 247, 0.4)',
                        color: '#d8b4fe',
                        borderRadius: '4px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <Scale size={13} />
                      BU KARAR İÇİN WHAT-IF ANALİZİ YAP &rarr;
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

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
