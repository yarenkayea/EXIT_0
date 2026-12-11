import React from 'react';
import { CharacterState } from '../types/game';
import { Users, X } from 'lucide-react';
import { PixelSprite } from './PixelCrew';

interface CharacterStatusProps {
  isOpen: boolean;
  onClose: () => void;
  characters: CharacterState[];
}

export const CharacterStatus: React.FC<CharacterStatusProps> = ({ isOpen, onClose, characters }) => {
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
          maxWidth: '780px',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '1.75rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.25rem',
          border: '1px solid rgba(96, 165, 250, 0.4)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Users size={20} color="#60a5fa" />
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)' }} className="font-mono">
              GRUP DURUMU // KATILIMCILAR
            </h2>
          </div>
          <button onClick={onClose} style={{ padding: '0.4rem', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '0.75rem' }}>
          {characters.map((c) => {
            const isAlive = c.alive;
            return (
              <div
                key={c.character_id}
                style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '6px',
                  padding: '1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                  opacity: isAlive ? 1 : 0.5,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                    <PixelSprite code={c.code} />
                    <div>
                      <span style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {c.name}
                      </span>
                      {c.role && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          {c.role}
                        </div>
                      )}
                    </div>
                  </div>

                  <span
                    className={`badge ${!isAlive ? 'badge-danger' : c.injured ? 'badge-emergency' : 'badge-success'}`}
                    style={{ fontSize: '0.65rem' }}
                  >
                    {!isAlive ? 'KAYIP / ÖLÜ' : c.injured ? 'YARALI' : c.separated ? 'AYRILMIŞ' : 'GÜVENDE'}
                  </span>
                </div>

                {/* Vitals */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', marginTop: '0.25rem' }}>
                  {/* Health */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Sağlık:</span>
                      <span className="font-mono">{Math.round(c.health)}%</span>
                    </div>
                    <div className="gauge-track" style={{ height: '4px' }}>
                      <div className="gauge-fill" style={{ width: `${c.health}%`, background: '#ef4444' }} />
                    </div>
                  </div>

                  {/* Trust */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Güven:</span>
                      <span className="font-mono">{Math.round(c.trust)}%</span>
                    </div>
                    <div className="gauge-track" style={{ height: '4px' }}>
                      <div className="gauge-fill" style={{ width: `${c.trust}%`, background: '#38bdf8' }} />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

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
