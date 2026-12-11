import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Flashlight } from 'lucide-react';
import { MaintenanceClue, StationTerminal } from './SceneHotspot';
import { PixelAnomaly, type AnomalyKind } from './PixelAnomaly';
import { CityForeground, CitySkyline, drawCityGround } from './PixelCity';
import { drawStationPlatform, StationAtmosphere, type PlatformKind } from './StationPlatform';
import { TriageCurtain } from './TriageVisuals';
import '../styles/pixel-scene.css';

type Theme = readonly [wall: string, floor: string, shadow: string, accent: string, prop: string];
const themes: Record<string, Theme> = {
  'env-orientation': ['#34475c', '#293548', '#131e30', '#86caee', 'desk'],
  'env-yellow-hall': ['#76622e', '#51472e', '#252016', '#fff1a1', 'lockers'],
  'env-triage': ['#2c5a59', '#34494c', '#162e37', '#a7f3df', 'beds'],
  'env-static-city': ['#38425e', '#333c50', '#252b40', '#f5a46c', 'city'],
  'env-station': ['#444951', '#36383d', '#181e29', '#ffca65', 'rails'],
  'env-mall': ['#644761', '#433948', '#261e35', '#ff9bc8', 'shops'],
  'env-assembly': ['#45563e', '#3b493b', '#202c22', '#c6e878', 'sign'],
  'env-maintenance': ['#543c32', '#45352e', '#241c1e', '#eea06d', 'pipes'],
  'env-archive': ['#42406a', '#34324d', '#212037', '#a6a5fc', 'shelves'],
  'env-control-room': ['#254954', '#2b424c', '#102730', '#69eff4', 'monitors'],
};

function drawRoom(ctx: CanvasRenderingContext2D, theme: Theme, powered: boolean,
  crossing: boolean, flashlight: boolean, terminal: boolean, platform?: PlatformKind) {
  const [wall, floor, shadow, accent, prop] = theme;
  if (prop === 'city') {
    drawCityGround(ctx, crossing);
    return;
  }
  if (platform) {
    drawStationPlatform(ctx, platform);
    return;
  }
  function rect(x: number, y: number, width: number, height: number, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }

  if (prop === 'lockers') {
    rect(0, 0, 240, 120, '#2b251c');
    rect(0, 82, 240, 38, '#433e31');
    for (let y = 0; y < 89; y++) {
      const inset = Math.floor(Math.min(y, 89 - y) * 1.75);
      rect(0, y, inset, 1, '#736143');
      rect(240 - inset, y, inset, 1, '#66583a');
    }
    const doors = [
      { x: 15, y: 27, width: 46, height: 64 },
      { x: 70, y: 37, width: 25, height: 42 },
      { x: 101, y: 43, width: 12, height: 29 },
      { x: 128, y: 43, width: 12, height: 29 },
      { x: 147, y: 37, width: 25, height: 42 },
      { x: 180, y: 27, width: 46, height: 64 },
    ];
    const digits = ['110001110100111', '000000110000000', '110101110101110'];
    for (const { x, y, width, height } of doors) {
      rect(x, y, width, height, '#373021');
      rect(x + 2, y + 2, width - 4, height - 2, '#706045');
      rect(x + width - 6, y + Math.floor(height * .58), 3, 2, '#c8a45f');
      const plate = x + Math.floor((width - 12) / 2);
      rect(plate, y + 6, 12, 7, '#29251b');
      const ink = flashlight ? '#fff0b0' : '#746a4e';
      digits.forEach((grid, digit) => [...grid].forEach((cell, index) => {
        if (cell === '1') rect(plate + 1 + digit * 4 + index % 3, y + 7 + Math.floor(index / 3), 1, 1, ink);
      }));
    }
    for (const [x, y, width] of [[87, 6, 66], [103, 20, 34], [111, 30, 18], [115, 38, 10]]) {
      rect(x - 2, y - 1, width + 4, 5, '#b49552');
      rect(x, y, width, 2, '#fff1a1');
    }
    rect(115, 47, 11, 19, '#141e1d');
    rect(115, 44, 11, 2, '#7bc579');
    for (let y = 78; y < 120; y++) {
      const span = Math.floor((y - 77) * 1.7);
      rect(120 - span, y, 1, 1, '#b59158');
      rect(120 + span, y, 1, 1, '#b59158');
    }
    return;
  }

  rect(0, 0, 240, 120, shadow);
  rect(0, 19, 240, 60, wall);
  rect(0, 79, 240, 41, floor);
  rect(0, 75, 240, 4, shadow);
  rect(0, 20, 240, 3, floor);

  for (let x = 0; x < 240; x += 16) {
    rect(x, 81, 1, 37, shadow);
    rect(x + 1, 84, 13, 1, wall);
  }
  for (let y = 92; y < 120; y += 9) rect(0, y, 240, 1, shadow);

  for (const x of [24, 104, 184]) {
    rect(x, 11, 32, 8, floor);
    rect(x + 3, 13, 26, 3, accent);
    rect(x + 7, 17, 18, 1, '#ffffff49');
  }

  for (const x of [8, 205]) {
    rect(x, 28, 27, 51, shadow);
    rect(x + 2, 30, 23, 49, floor);
    rect(x + 4, 32, 19, 25, wall);
    rect(x + 16, 57, 4, 2, accent);
    rect(x + 6, 25, 15, 2, accent);
  }

  for (const x of [44, 84, 124, 164]) {
    switch (prop) {
      case 'shelves':
        rect(x, 33, 32, 42, shadow);
        for (const y of [38, 49, 60]) {
          for (let book = 0; book < 5; book++) {
            const height = 4 + ((book + x + y) % 5);
            rect(x + 3 + book * 5, y + 8 - height, 3, height, book % 2 ? wall : accent);
          }
          rect(x + 1, y + 8, 30, 2, floor);
        }
        break;
      case 'beds': {
        rect(x, 33, 32, 2, '#7ba498');
        rect(x + 1, 35, 2, 39, '#547a73');
        const curtainWidth = x % 3 === 0 ? 11 : 6;
        rect(x + 3, 35, curtainWidth, 24, '#6f9c8d');
        for (let fold = 4; fold < curtainWidth + 2; fold += 3) {
          rect(x + fold, 37, 1, 19, '#86ad9c');
        }
        rect(x + 3, 46, 20, 17, shadow);
        rect(x + 14, 37, 13, 8, shadow);
        rect(x + 16, 39, 9, 3, accent);
        rect(x, 60, 32, 8, accent);
        rect(x + 4, 57, 12, 3, '#e3faf8');
        rect(x + 3, 68, 3, 6, shadow);
        rect(x + 25, 68, 3, 6, shadow);
        rect(x + 3, 63, 26, 2, '#b3c6b6');
        rect(x + 23, 58, 2, 10, '#889f95');
        break;
      }
      case 'rails':
        rect(x, 40, 32, 22, shadow);
        rect(x + 2, 42, 28, 14, floor);
        rect(x + 2, 56, 28, 2, accent);
        rect(x + 3, 70, 26, 3, shadow);
        break;
      case 'pipes':
        rect(x, 28, 5, 40, shadow);
        rect(x + 1, 31, 3, 34, accent);
        rect(x, 47, 31, 6, shadow);
        rect(x + 4, 49, 25, 2, wall);
        break;
      case 'shops':
        rect(x, 29, 33, 47, shadow);
        rect(x + 2, 31, 29, 6, accent);
        rect(x + 3, 41, 27, 29, floor);
        for (let y = 43; y < 72; y += 3) rect(x + 3, y, 27, 1, wall);
        break;
      case 'sign':
        rect(x + 4, 38, 24, 20, shadow);
        rect(x + 6, 40, 20, 16, floor);
        rect(x + 11, 47, 10, 2, accent);
        rect(x + 18, 45, 3, 6, accent);
        rect(x + 22, 46, 2, 4, accent);
        rect(x + 15, 58, 2, 15, shadow);
        break;
      default:
        rect(x, 41, 30, 22, shadow);
        rect(x + 2, 43, 26, 13, floor);
        rect(x + 5, 46, 20, 2, accent);
        rect(x + 5, 50, 12, 2, accent + '70');
        rect(x - 1, 63, 33, 4, shadow);
        rect(x + 3, 67, 3, 7, shadow);
        rect(x + 24, 67, 3, 7, shadow);
    }
  }

  if (prop === 'rails') {
    rect(0, 86, 240, 2, accent);
    rect(0, 106, 240, 4, '#171e29');
    rect(0, 115, 240, 3, '#171e29');
    if (terminal) {
      rect(173, 45, 32, 30, '#151d27');
      rect(176, 48, 26, 18, '#34625b');
      rect(178, 50, 22, 14, '#163633');
      rect(181, 53, 15, 2, '#93ffba');
      rect(181, 57, 10, 1, '#64cb96');
      rect(181, 60, 13, 1, '#409877');
      rect(178, 69, 21, 3, '#63747d');
      rect(178, 73, 3, 7, '#151d27');
      rect(197, 73, 3, 7, '#151d27');
    }
  }

  if (prop === 'pipes') {
    rect(164, 44, 31, 27, '#141419');
    rect(166, 46, 27, 23, '#6b6660');
    for (const y of [49, 53, 57, 61, 65]) rect(167, y, 25, 2, '#29292b');
    for (const x of [167, 190]) {
      rect(x, 47, 2, 2, '#a9a195');
      rect(x, 66, 2, 2, '#a9a195');
    }
    for (const [x, y] of [[46, 42], [53, 48], [60, 50]]) {
      rect(x, y, 5, 2, '#c7886b');
      rect(x + 3, y + 2, 5, 2, '#c7886b');
      rect(x + 6, y + 4, 3, 2, '#c7886b');
    }
  }

  rect(190, 66, 10, 8, shadow);
  rect(193, 69, 4, 3, powered ? '#76ffb7' : '#ae534d');

}

const walkLimit = 3;

export function PixelScene({ background, flashlight = false, powered = false, exit, focus = false, crossing = false,
  explorable = false, controlsDisabled = false, children, hotspot, onInspectTerminal, maintenanceActions, anomaly, onSaveEvidence,
  stationPlatform }: {
  background?: string | null;
  flashlight?: boolean;
  powered?: boolean;
  exit?: 'left' | 'right';
  focus?: boolean;
  crossing?: boolean;
  explorable?: boolean;
  controlsDisabled?: boolean;
  children: ReactNode;
  hotspot?: ReactNode;
  onInspectTerminal?: () => void;
  maintenanceActions?: Partial<Record<'left' | 'right', () => void>>;
  anomaly?: AnomalyKind;
  onSaveEvidence?: () => void;
  stationPlatform?: PlatformKind;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [walk, setWalk] = useState({ position: 0, direction: 1, steps: 0 });
  const [settledStep, setSettledStep] = useState(0);
  const [lampOn, setLampOn] = useState(true);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const hasTerminal = Boolean(onInspectTerminal);
  const nearTerminal = walk.position >= 2;
  const roomLit = flashlight && lampOn;
  const city = background === 'env-static-city';
  const facing = (exit ?? (walk.direction === -1 ? 'left' : 'right'));
  const maintenanceAction = roomLit && !exit ? maintenanceActions?.[facing] : undefined;
  const theme = themes[background ?? ''] ?? themes['env-orientation'];

  function walkOneStep(direction: number) {
    if (controlsDisabled) return;
    if (hasTerminal && direction < 0) setTerminalOpen(false);
    setWalk(current => {
      const position = Math.max(-walkLimit, Math.min(walkLimit, current.position + direction));
      return position === current.position ? current : { position, direction, steps: current.steps + 1 };
    });
  }

  function handleStageKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (hasTerminal && event.key.toLowerCase() === 'e') {
      event.preventDefault();
      event.stopPropagation();
      if (nearTerminal && !controlsDisabled && !event.repeat) setTerminalOpen(open => !open);
      return;
    }
    if (event.target !== event.currentTarget || controlsDisabled) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      walkOneStep(event.key === 'ArrowLeft' ? -1 : 1);
    } else if (flashlight && event.key.toLowerCase() === 'f' && !event.repeat) {
      event.preventDefault();
      setLampOn(on => !on);
    }
  }

  useEffect(() => {
    if (settledStep === walk.steps) return;
    const timer = window.setTimeout(() => setSettledStep(walk.steps), 500);
    return () => window.clearTimeout(timer);
  }, [walk.steps, settledStep]);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (ctx) drawRoom(ctx, theme, powered, crossing, roomLit, hasTerminal, stationPlatform);
  }, [theme, powered, crossing, roomLit, hasTerminal, stationPlatform]);

  useLayoutEffect(() => {
    const room = stage.current;
    if ((!exit && !focus) || !room) return;
    const bounds = room.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > window.innerHeight) {
      room.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }, [exit, focus]);

  return (
    <div ref={stage} className="pixel-scene" data-room={background} data-anomaly={anomaly} data-crossing={crossing || undefined}
      data-platform={stationPlatform}
      data-exit={exit} data-flashlight={roomLit} data-explorable={explorable || undefined}
      data-walking={walk.steps !== settledStep && !controlsDisabled ? true : undefined}
      data-facing={facing}
      role={explorable ? 'region' : undefined}
      aria-label={explorable ? 'Keşif alanı. Ok tuşlarıyla yürü.' : undefined}
      tabIndex={explorable ? 0 : undefined} onKeyDown={explorable ? handleStageKeys : undefined}
      style={{ '--scene-accent': theme[3], '--crew-offset': `${walk.position * 4.5}%`,
        '--camera-offset': `${walk.position * -1.5}%`,
        '--city-sky-offset': `${walk.position * -.4}%`,
        '--city-building-offset': `${walk.position * -.9}%`,
        '--city-front-offset': `${walk.position * -2.1}%` } as CSSProperties}>
      {city && <CitySkyline />}
      <canvas ref={canvas} width={240} height={120} aria-hidden="true" />
      <div className="pixel-scene__lights" data-flicker={theme[4] === 'lockers'} aria-hidden="true" />
      {city && <CityForeground crossing={crossing} />}
      {stationPlatform ? <StationAtmosphere kind={stationPlatform} /> :
        <div className="pixel-scene__ambient" aria-hidden="true" />}
      {background === 'env-triage' && <TriageCurtain />}
      {background === 'env-maintenance' && <div className="pixel-scene__darkness" aria-hidden="true" />}
      {background === 'env-station' && (
        <div className="pixel-scene__clock" aria-hidden="true">
          <span>14:17</span><span>14:16</span><span>14:15</span>
        </div>
      )}
      <div className="pixel-scene__beam" aria-hidden="true" />
      <div className="pixel-scene__door" aria-hidden="true" />
      {anomaly && !exit && <PixelAnomaly kind={anomaly} busy={controlsDisabled} onSaveEvidence={onSaveEvidence} />}
      {explorable && walk.steps > 0 && !controlsDisabled && (
        <div key={walk.steps} className="pixel-scene__tracks" aria-hidden="true"><i /><i /><i /></div>
      )}
      <div className="pixel-scene__crew">{children}</div>
      {stationPlatform === 'platform' && <div className="station-atmosphere__wash" aria-hidden="true" />}
      {hotspot}
      {maintenanceAction && (
        <MaintenanceClue key={facing} side={facing} busy={controlsDisabled} onSelect={maintenanceAction} />
      )}
      {onInspectTerminal && (
        <StationTerminal nearby={nearTerminal} open={nearTerminal && terminalOpen} busy={controlsDisabled}
          onToggle={() => setTerminalOpen(open => !open)} onSelect={onInspectTerminal} />
      )}
      {explorable && (
        <div className="pixel-scene__controls">
          <button type="button" aria-label="Sola yürü" title="Sola yürü"
            disabled={controlsDisabled || walk.position === -walkLimit} onClick={() => walkOneStep(-1)}>
            <ChevronLeft size={19} aria-hidden="true" />
          </button>
          {flashlight && (
            <button type="button" aria-label="El feneri" title="El feneri"
              aria-pressed={lampOn} disabled={controlsDisabled} onClick={() => setLampOn(on => !on)}>
              <Flashlight size={17} aria-hidden="true" />
            </button>
          )}
          <button type="button" aria-label="Sağa yürü" title="Sağa yürü"
            disabled={controlsDisabled || walk.position === walkLimit} onClick={() => walkOneStep(1)}>
            <ChevronRight size={19} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
