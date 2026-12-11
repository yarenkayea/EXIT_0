import React, { useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { PixelScene } from './PixelScene';
import { PixelSprite } from './PixelCrew';
import '../styles/pixel-artifacts.css';

const crew = ['selin', 'aras', 'ece', 'player', 'kerem', 'deniz', 'lara'];

interface StartScreenProps {
  onStartNew: (playerName: string, alpha: number) => void;
  onContinue?: () => void;
  hasExistingSession: boolean;
  isLoading?: boolean;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  onStartNew,
  onContinue,
  hasExistingSession,
  isLoading = false,
}) => {
  const [playerName, setPlayerName] = useState<string>('Subject 07');
  const [alpha, setAlpha] = useState<number>(0.5);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartNew(playerName.trim() || 'Subject 07', alpha);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '2rem',
        position: 'relative',
        zIndex: 1,
        background: 'radial-gradient(circle at 50% 30%, #151922 0%, #080a0f 70%, #030407 100%)',
      }}
    >
      <div
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '560px',
          padding: '2.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.75rem',
          border: '1px solid rgba(56, 189, 248, 0.3)',
          boxShadow: '0 0 50px rgba(0, 0, 0, 0.8), 0 0 20px rgba(14, 165, 233, 0.15)',
        }}
      >
        {/* Main Title & Glitch Subtitle */}
        <div style={{ textAlign: 'center' }}>
          <h1
            className="font-mono"
            data-text="EXIT_0"
            style={{
              fontSize: '3.5rem',
              fontWeight: 800,
              letterSpacing: '0.15em',
              color: '#ffffff',
              lineHeight: 1,
            }}
          >
            EXIT_0
          </h1>

          <div
            style={{
              fontSize: '0.7rem',
              color: 'var(--text-muted)',
              marginTop: '0.75rem',
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
              paddingTop: '0.75rem',
            }}
          >
            Afet tahliyesinde süre, güvenlik ve grup bütünlüğünü tartarak yedi kişinin sevkine karar ver.
          </div>
        </div>

        <div className="start-screen__preview" aria-hidden="true">
          <PixelScene background="env-orientation">
            <div className="start-screen__crew">
              {crew.map(code => <PixelSprite key={code} code={code} />)}
            </div>
          </PixelScene>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Player Name */}
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }} className="font-mono">
              KATILIMCI / KARAR VERİCİ ADI
            </label>
            <input
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Örn: Subject 07"
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                background: 'rgba(0, 0, 0, 0.4)',
                border: '1px solid var(--border-active)',
                borderRadius: '6px',
                color: '#ffffff',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.95rem',
              }}
            />
          </div>

          {/* Uncertainty Profile (Hurwicz Alpha) */}
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }} className="font-mono">
              BELİRSİZLİK TUTUMU (HURWICZ OPTİMİZM KATSAYISI α)
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
              {[
                { label: 'İhtiyatlı', val: 0.25, desc: 'α = 0.25 (Kötümser)' },
                { label: 'Dengeli', val: 0.50, desc: 'α = 0.50 (Dengeli)' },
                { label: 'İyimser', val: 0.75, desc: 'α = 0.75 (İyimser)' },
              ].map((opt) => (
                <button
                  type="button"
                  key={opt.val}
                  onClick={() => setAlpha(opt.val)}
                  style={{
                    padding: '0.65rem 0.5rem',
                    textAlign: 'center',
                    borderRadius: '6px',
                    background: alpha === opt.val ? 'rgba(14, 165, 233, 0.2)' : 'rgba(255, 255, 255, 0.03)',
                    border: alpha === opt.val ? '1px solid #38bdf8' : '1px solid var(--border-subtle)',
                    color: alpha === opt.val ? '#ffffff' : 'var(--text-secondary)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: '0.8rem' }}>{opt.label}</div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }} className="font-mono">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '0.5rem' }}>
            <button
              type="submit"
              disabled={isLoading}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                padding: '0.85rem',
                background: '#0284c7',
                color: '#ffffff',
                borderRadius: '6px',
                fontWeight: 700,
                fontSize: '0.95rem',
                letterSpacing: '0.05em',
                boxShadow: '0 4px 14px rgba(2, 132, 199, 0.4)',
                cursor: 'pointer',
              }}
            >
              <Play size={18} />
              SİMÜLASYONA BAŞLA
            </button>

            {hasExistingSession && onContinue && (
              <button
                type="button"
                onClick={onContinue}
                disabled={isLoading}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  padding: '0.75rem',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid var(--border-subtle)',
                  color: '#f8fafc',
                  borderRadius: '6px',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                }}
              >
                <RotateCcw size={16} />
                KAYITLI OTURUMU SÜRDÜR (CONTINUE)
              </button>
            )}

          </div>

        </form>
      </div>
    </div>
  );
};
