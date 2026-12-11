import React from 'react';
import { Scene, CharacterState } from '../types/game';
import { UserCheck } from 'lucide-react';
import { PixelSprite } from './PixelCrew';
import { EdenTerminal } from './SceneMoments';

interface DialogueBoxProps {
  scene: Scene;
  lastOutcome?: string | null;
  character?: CharacterState;
  edenRecommendation?: string;
}

export const DialogueBox: React.FC<DialogueBoxProps> = ({ scene, lastOutcome, character, edenRecommendation }) => {
  const edenSpeaking = scene.speaker?.includes('EDEN');
  const stress = character?.stress ?? 0;
  const expression = character?.injured ? 'injured' : stress >= 75 ? 'startled' : stress >= 45 ? 'tense' : 'calm';
  const expressionLabel = { injured: 'Yaralı', startled: 'Ürkmüş', tense: 'Gergin', calm: 'Sakin' }[expression];
  return (
    <div
      className="glass-panel"
      style={{
        padding: '1.5rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        position: 'relative',
        zIndex: 1,
      }}
    >
      {/* Chapter & Zone Meta */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span className="badge badge-emergency">
            BÖLÜM {scene.chapter}
          </span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }} className="font-mono">
            {scene.zone}
          </span>
        </div>
        <span className="badge badge-cyan">
          METOT: {scene.decision_method}
        </span>
      </div>

      {/* Scene Title */}
      <div>
        <h1 style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
          {scene.title}
        </h1>
        {scene.subtitle && (
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }} className="font-mono">
            {scene.subtitle}
          </div>
        )}
      </div>

      {/* Previous Outcome Banner */}
      {lastOutcome && (
        <div
          style={{
            background: 'rgba(14, 165, 233, 0.12)',
            borderLeft: '3px solid #38bdf8',
            padding: '0.75rem 1rem',
            borderRadius: '4px',
            fontSize: '0.85rem',
            color: '#e0f2fe',
            lineHeight: 1.4,
          }}
        >
          <span style={{ fontWeight: 600, color: '#38bdf8' }}>SONUÇ: </span>
          {lastOutcome}
        </div>
      )}

      {/* Speaker Tag */}
      <EdenTerminal key={scene.id} recommendation={edenRecommendation} />
      {scene.speaker && !edenSpeaking && (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', alignSelf: 'flex-start' }}>
          {character && (
            <div className="dialogue-portrait" data-expression={expression}
              role="img" aria-label={expressionLabel}>
              <PixelSprite code={character.code} />
            </div>
          )}
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.2rem 0.6rem',
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid var(--border-active)',
              borderRadius: '4px',
              fontSize: '0.75rem',
              fontWeight: 600,
              color: '#f8fafc',
            }}
            className="font-mono"
          >
            <UserCheck size={12} color="#fbbf24" />
            {scene.speaker}
          </span>
        </div>
      )}

      {/* Narrative Body */}
      <div
        style={{
          fontSize: '1rem',
          lineHeight: 1.7,
          color: '#cbd5e1',
          whiteSpace: 'pre-line',
        }}
      >
        {scene.narrative}
      </div>
    </div>
  );
};
