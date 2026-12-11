import { useEffect } from 'react';
import type { CSSProperties } from 'react';
import type { Scene } from '../types/game';
import { PixelScene } from './PixelScene';
import { TreatmentCutaway } from './TriageVisuals';
import '../styles/scene-moments.css';

export interface TreatmentMoment {
  before: number;
  after: number;
  aid: 'kit' | 'bandage';
}

export function TreatmentScene({ treatment }: { treatment: TreatmentMoment }) {
  return (
    <div className="treatment-scene treatment-scene--cutaway" role="status">
      <TreatmentCutaway kit={treatment.aid === 'kit'} />
      <div className="treatment-scene__health">
        <strong>{treatment.aid === 'kit' ? 'Aras’a ilk yardım' : 'Geçici bandaj'}</strong>
        <div className="treatment-scene__meter" role="meter" aria-label="Aras’ın sağlığı"
          aria-valuenow={treatment.after} aria-valuemin={0} aria-valuemax={100}
          style={{ '--health-before': `${treatment.before}%`, '--health-after': `${treatment.after}%` } as CSSProperties}>
          <span />
        </div>
        <span>{Math.round(treatment.before) === Math.round(treatment.after)
          ? `Sağlık ${Math.round(treatment.after)} / 100`
          : `${Math.round(treatment.before)} → ${Math.round(treatment.after)}`}</span>
      </div>
    </div>
  );
}

export function EdenTerminal({ recommendation }: { recommendation?: string }) {
  return (
    <details className="eden-terminal">
      <summary>
        <span className="eden-terminal__face" aria-hidden="true"><i /><i /></span>
        <strong>EDEN</strong>
      </summary>
      <p>{recommendation || 'Bu sahne için öneri henüz hazır değil.'}</p>
    </details>
  );
}

const endingVisual: Record<string, { art: string; room: string; lamps?: number }> = {
  ending_relay: { art: 'ward', room: 'env-triage', lamps: 5 },
  ending_handoff: { art: 'ward', room: 'env-triage', lamps: 7 },
  ending_priority: { art: 'evacuate', room: 'env-station' },
  ending_safe_forever: { art: 'shelter', room: 'env-assembly' },
  ending_merge: { art: 'merge', room: 'env-control-room' },
  ending_purge: { art: 'blackout', room: 'env-control-room' },
  ending_true: { art: 'quarantine', room: 'env-control-room' },
  game_over_00: { art: 'blackout', room: 'env-control-room' },
};

export function EndingScene({ scene, onComplete }: { scene: Scene; onComplete: () => void }) {
  const visual = endingVisual[scene.id] ?? { art: 'quarantine', room: scene.background_key };
  useEffect(() => {
    const timer = window.setTimeout(onComplete, 2600);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <main className="ending-scene">
      <PixelScene background={visual.room}>
        <div className="ending-scene__animation" data-ending={visual.art} aria-hidden="true">
          {visual.lamps ? Array.from({ length: visual.lamps }, (_, i) => <i key={i} />) : <i />}
        </div>
      </PixelScene>
      <h1>{scene.title}</h1>
      <button type="button" onClick={onComplete}>Final raporuna geç</button>
    </main>
  );
}
