import { useState } from 'react';
import type { CSSProperties } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PixelSprite } from './PixelCrew';
import '../styles/pixel-anomaly.css';

export type AnomalyKind = 'bell' | 'cctv';

const recording = ['player', 'selin', 'aras', 'ece', 'kerem', 'deniz', 'lara'];
const lastFrame = 6;
const anomalyFrame = 2;

function CameraReview({ busy, onSave }: { busy: boolean; onSave?: () => void }) {
  const [frame, setFrame] = useState(lastFrame);
  const foundShadow = frame === anomalyFrame;

  return (
    <section className="pixel-anomaly pixel-anomaly--cctv" aria-label="Güvenlik kamerası kaydı">
      <div className="pixel-anomaly__recording">
        <span>CAM 07</span><span>KARE {frame + 1} / {lastFrame + 1}</span>
      </div>
      <div className="pixel-anomaly__figures" role="img" aria-label={foundShadow ? 'Sekiz figür' : 'Yedi figür'}
        style={{ '--recording-position': `${(frame - 3) * 1.6}%` } as CSSProperties}>
        {recording.map(code => <PixelSprite key={code} code={code} />)}
        {foundShadow && <span className="pixel-anomaly__shadow"><PixelSprite code="player" /></span>}
      </div>
      <div className="pixel-anomaly__controls">
        <button type="button" aria-label="Bir kare geri" disabled={busy || frame === 0}
          onClick={() => setFrame(value => Math.max(0, value - 1))}>
          <ChevronLeft size={15} aria-hidden="true" />
        </button>
        <input type="range" min={0} max={lastFrame} value={frame}
          aria-label="Kayıt karesi" aria-valuetext={`${frame + 1}. kare`} disabled={busy}
          onChange={event => setFrame(Number(event.target.value))} />
        <button type="button" aria-label="Bir kare ileri" disabled={busy || frame === lastFrame}
          onClick={() => setFrame(value => Math.min(lastFrame, value + 1))}>
          <ChevronRight size={15} aria-hidden="true" />
        </button>
      </div>
      <div className="pixel-anomaly__result">
        <span aria-live="polite">{foundShadow ? 'Sekizinci gölge bulundu.' : 'Kaydı kare kare incele.'}</span>
        {foundShadow && onSave && (
          <button type="button" disabled={busy} onClick={onSave}>Kanıtı kaydet</button>
        )}
      </div>
    </section>
  );
}

export function PixelAnomaly({ kind, busy = false, onSaveEvidence }: {
  kind: AnomalyKind;
  busy?: boolean;
  onSaveEvidence?: () => void;
}) {
  if (kind === 'bell') {
    return (
      <div className="pixel-anomaly pixel-anomaly--bell" role="img"
        aria-label="Lara yanındayken koridorun sonunda ona benzeyen bir suret yaklaşır">
        <PixelSprite code="lara" />
      </div>
    );
  }

  return <CameraReview busy={busy} onSave={onSaveEvidence} />;
}
