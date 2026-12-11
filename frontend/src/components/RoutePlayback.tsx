import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import type { RouteFrame } from '../types/game';
import { PixelCrew } from './PixelCrew';
import { PixelScene } from './PixelScene';
import '../styles/route-playback.css';

function RouteMeter({ label, value }: { label: string; value: number }) {
  const score = Math.round(value);

  return (
    <div className="route-playback__meter">
      <label>{label} <span>{score} / 100</span></label>
      <progress aria-label={label} value={score} max={100} />
    </div>
  );
}

export function RoutePlayback({ frames }: { frames: RouteFrame[] }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const last = frames.length - 1;
  const frame = frames[index];

  useEffect(() => {
    if (!playing || index >= last) return;
    const timer = window.setTimeout(() => {
      setIndex(index + 1);
      if (index + 1 === last) setPlaying(false);
    }, 1450);
    return () => window.clearTimeout(timer);
  }, [index, last, playing]);

  if (!frame) return null;

  function seek(target: number) {
    setPlaying(false);
    setIndex(target);
  }

  function togglePlayback() {
    if (index === last) setIndex(0);
    setPlaying(!playing);
  }

  return (
    <section className="route-playback" aria-label="Görsel rota oynatıcısı">
      <div className="route-playback__scene">
        <div key={index} aria-hidden="true"
          className={`scene-environment route-playback__environment ${frame.background_key || 'env-orientation'}`} />
        <div className="route-playback__overlay" aria-hidden="true" />
        <div className="route-playback__scene-content" aria-live={playing ? 'off' : 'polite'}>
          <div className="route-playback__step font-mono">{frame.choice === null ? 'FİNAL' : `KARAR ${index + 1} / ${last}`}</div>
          <h3>{frame.scene}</h3>
          {frame.choice !== null && (
            <p><span>{index === 0 ? 'Alternatif seçim' : 'EDEN’in seçimi'}</span> {frame.choice}</p>
          )}
        </div>
      </div>
      <div className="route-playback__dashboard">
        {frame.characters && (
          <PixelScene background={frame.background_key}>
            <PixelCrew characters={frame.characters} playerAlive={frame.health > 0} moving={playing} inScene />
          </PixelScene>
        )}
        <div className="route-playback__metrics">
          <RouteMeter label="Oyuncu sağlığı" value={frame.health} />
          <RouteMeter label="Grup uyumu" value={frame.group_cohesion} />
          <div className="route-playback__number">
            <span>Kalan süre</span>
            <strong>{frame.time_remaining_minutes} dk</strong>
          </div>
          <div className="route-playback__number">
            <span>Hayattaki ekip arkadaşları</span>
            <strong>{frame.living_companions} / {frame.total_companions}</strong>
          </div>
        </div>

        <div className="route-playback__controls">
          <button type="button" aria-label="Önceki sahne" disabled={index === 0} onClick={() => seek(index - 1)}>
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button className="route-playback__play" type="button" onClick={togglePlayback}>
            {playing ? <Pause size={16} aria-hidden="true" /> : index === last ? <RotateCcw size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
            {playing ? 'Duraklat' : index === last ? 'Tekrar oynat' : 'Oynat'}
          </button>
          <button type="button" aria-label="Sonraki sahne" disabled={index === last} onClick={() => seek(index + 1)}>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
          <input type="range" min={0} max={last} value={index}
            aria-label="Rotadaki sahne" aria-valuetext={frame.scene}
            onChange={event => seek(Number(event.target.value))} />
        </div>
      </div>
    </section>
  );
}
