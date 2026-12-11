import type { Scene } from '../types/game';

const points: Record<string, { choice: string; name: string; art: string }> = {
  school_01: { choice: 'school_inspect_map', name: 'Yangın planı', art: 'map' },
  triage_01: { choice: 'triage_pharmacy', name: 'İlaç dolabı', art: 'kit' },
};

export function SceneHotspot({ scene, busy, onSelect }: {
  scene: Scene;
  busy: boolean;
  onSelect: (id: string) => void;
}) {
  const point = points[scene.id];
  const choice = point && scene.choices.find(entry => entry.id === point.choice && entry.is_available !== false);
  if (!point || !choice) return null;

  return (
    <details className="scene-hotspot" data-art={point.art}>
      <summary aria-label={point.name}><span aria-hidden="true" /></summary>
      <div className="scene-hotspot__closeup">
        <span className="scene-hotspot__object" aria-hidden="true" />
        <div>
          <strong>{point.name}</strong>
          <button type="button" disabled={busy} onClick={() => onSelect(choice.id)}
            aria-label={choice.label}>İncele</button>
        </div>
      </div>
    </details>
  );
}

export function StationTerminal({ nearby, open, busy, onToggle, onSelect }: {
  nearby: boolean;
  open: boolean;
  busy: boolean;
  onToggle: () => void;
  onSelect: () => void;
}) {
  return (
    <div className="station-terminal" data-nearby={nearby}>
      {nearby ? (
        <button type="button" className="station-terminal__prompt" onClick={onToggle}
          aria-expanded={open} disabled={busy}>
          <kbd>E</kbd> İncele
        </button>
      ) : (
        <span className="station-terminal__prompt">Terminale yaklaş →</span>
      )}
      {open && (
        <div className="station-terminal__screen">
          <div className="station-terminal__scan" aria-hidden="true"><i /><i /><i /></div>
          <strong>AEGIS CRASH LOG</strong>
          <button type="button" disabled={busy} onClick={onSelect}>Veri logunu kopyala</button>
        </div>
      )}
    </div>
  );
}

export function MaintenanceClue({ side, busy, onSelect }: {
  side: 'left' | 'right';
  busy: boolean;
  onSelect: () => void;
}) {
  const isVent = side === 'right';
  return (
    <details className="maintenance-clue" data-side={side}>
      <summary>{isVent ? 'Havalandırma ızgarası' : 'Duvardaki izler'}</summary>
      <div>
        <p>{isVent ? 'Izgaranın arkasından serin hava geliyor.' : 'Çizikler servis terminaline doğru uzanıyor.'}</p>
        <button type="button" disabled={busy} onClick={onSelect}>
          {isVent ? 'Hava akımını izle' : 'Servis terminaline yönel'}
        </button>
      </div>
    </details>
  );
}
