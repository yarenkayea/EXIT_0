import { useEffect, useState } from 'react';
import { Minus, Plus, Radio } from 'lucide-react';
import { sfx } from '../utils/sfx';
import '../styles/radio-console.css';

const channels = {
  a: 'AEGIS Kentsel Kriz Eğitim Ortamına hoş geldiniz…',
  b: 'Şimdi masama bir şey bırakacağım. Beni duyuyor musunuz?',
} as const;

const maxTuning = 12;
const target = 8;

export function RadioConsole({ busy, portable, onConnect }: {
  busy: boolean;
  portable: boolean;
  onConnect: () => void;
}) {
  const [tuning, setTuning] = useState(2);
  const [channel, setChannel] = useState<keyof typeof channels>();
  const [recordingReplied, setRecordingReplied] = useState(false);
  const signal = Math.max(0, 100 - Math.abs(tuning - target) * 15);
  const locked = tuning === target;

  useEffect(() => () => sfx.stopRadioSpeech(), []);

  function tune(next: number) {
    const value = Math.max(0, Math.min(maxTuning, next));
    if (value === tuning) return;
    setTuning(value);
    setChannel(undefined);
    setRecordingReplied(false);
    sfx.stopRadioSpeech();
    if (value === target) sfx.playClick();
    else sfx.playRadioStatic(Math.max(0, 1 - Math.abs(value - target) * .15));
  }

  function listen(next: keyof typeof channels) {
    setChannel(next);
    setRecordingReplied(false);
    sfx.playRadioChannel(next === 'b', channels[next]);
  }

  function answer() {
    if (channel === 'b') onConnect();
    if (channel === 'a') {
      setRecordingReplied(true);
      sfx.playRadioChannel(false, channels.a);
    }
  }

  return (
    <section className="radio-console" aria-label="Çağrı kulübesi telsizi" data-lock={locked}>
      <header>
        <Radio size={19} aria-hidden="true" />
        <h2>{portable ? 'Taşınabilir telsiz' : 'Kulübenin alıcısı'}</h2>
        <output className="radio-console__frequency" aria-label="Frekans">
          {(91 + tuning * .5).toLocaleString('tr-TR', { minimumFractionDigits: 1 })} MHz
        </output>
      </header>
      <div className="radio-console__display">
        <div className="radio-console__signal" aria-hidden="true">
          {Array.from({ length: 10 }, (_, i) => <i key={i} data-lit={signal >= (i + 1) * 10} />)}
        </div>
        <meter className="radio-console__meter" min={0} max={100} value={signal} aria-label="Sinyal gücü" />
        <span aria-live="polite">{locked ? 'Sinyal net. İki yayın var.' : 'Frekansı ayarlayarak paraziti azalt.'}</span>
      </div>
      <div className="radio-console__tuning">
        <button type="button" aria-label="Frekansı azalt" disabled={busy || tuning === 0} onClick={() => tune(tuning - 1)}>
          <Minus size={16} aria-hidden="true" />
        </button>
        <input type="range" aria-label="Frekansı ayarla" min={0} max={maxTuning} value={tuning}
          aria-valuetext={`${91 + tuning * .5} MHz`} disabled={busy}
          onChange={event => tune(Number(event.target.value))} />
        <button type="button" aria-label="Frekansı artır" disabled={busy || tuning === maxTuning} onClick={() => tune(tuning + 1)}>
          <Plus size={16} aria-hidden="true" />
        </button>
      </div>
      {locked && (
        <div className="radio-console__channels">
          <div className="radio-console__channel-buttons">
            <button type="button" aria-pressed={channel === 'a'} disabled={busy} onClick={() => listen('a')}>Yayın A’yı dinle</button>
            <button type="button" aria-pressed={channel === 'b'} disabled={busy} onClick={() => listen('b')}>Yayın B’yi dinle</button>
          </div>
          {channel && (
            <div className="radio-console__transcript" aria-live="polite">
              <p>“{channels[channel]}”</p>
              {recordingReplied ? <p>Yanıt yok. Kayıt başa sardı.</p> :
                <button type="button" disabled={busy} onClick={answer}>Bu hatta cevap ver</button>}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
