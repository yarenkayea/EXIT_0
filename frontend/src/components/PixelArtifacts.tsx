import { useEffect, useRef } from 'react';
import '../styles/pixel-artifacts.css';

const equipment: Record<string, string[]> = {
  flashlight: ['     YYY  ', '    YGGGY ', '   YYGGGY ', '  DSSYYY  ', ' DSSSDY   ', 'DSSSD     ', 'DSSD      ', ' DD       '],
  first_aid_kit: ['   DDDD   ', '  D    D  ', ' DDWWWWDD ', 'DWWWRWWWWD', 'DWWRRRWWWD', 'DWWWRWWWWD', 'DWWWWWWWWD', ' DDDDDDDD '],
  access_card: [' DDDDDDDD ', 'DCCCCCCCCD', 'DCWWCCCDCD', 'DCWWCCCCCD', 'DCCCCCCCCD', 'DCDDDDDDCD', ' DDDDDDDD '],
  admin_card: [' DDDDDDDD ', 'DYYYYYYYYD', 'DYDDYYDYYD', 'DYDDYDDDYD', 'DYYYYYYYYD', 'DYDDDDDDYD', ' DDDDDDDD '],
  evacuation_map_fragment: ['DWWDDWWWD ', 'DWDDWDDWD ', 'DWGDWGWWD ', 'DWGDWGGGD ', 'DWWDWWGWD ', 'DWDDDDGWD ', 'DWGDDDWWD ', 'DDD  DDD  '],
  radio: ['       DD ', '       DD ', ' DDDDDDDD ', 'DPSSSSSPDD', 'DPWWWWSPDD', 'DPSSSSSPDD', 'DPSYSSSPDD', 'DPSSSSSPDD', ' DDDDDDDD '],
  battery_pack: ['    DD    ', ' DDDDDDDD ', 'DSSYYYYSSD', 'DSYYYYYYSD', 'DSYYDYYYSD', 'DSYDDYLYSD', 'DSYDYYLYSD', 'DSSYYYYSSD', ' DDDDDDDD '],
  maintenance_key: ['  DDDD    ', ' DY  YD   ', 'DY    YD  ', ' DY  YD   ', '  DYYYD   ', '    DYD   ', '    DYYYD ', '    DYD   ', '    DYYYD ', '    DDDDD '],
};
const palette: Record<string, string> = {
  D: '#283244', Y: '#fabd5c', G: '#80d3a5', S: '#839bad', W: '#e9efe9',
  R: '#e9636a', C: '#6acde6', P: '#9491e6', L: '#ffe9a0',
};

type Marks = (x: number, y: number, width: number, height: number, color: string) => void;

function usePixels(width: number, height: number, draw: (rect: Marks) => void) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    draw((x, y, rectWidth, rectHeight, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, rectWidth, rectHeight);
    });
  }, [width, height, draw]);
  return ref;
}

export function ItemPixelIcon({ code }: { code: string }) {
  const grid = equipment[code] ?? equipment.access_card;
  const ref = usePixels(13, 12, rect => {
    grid.forEach((row, y) => [...row].forEach((cell, x) => {
      if (palette[cell]) rect(x + 1, y + 1, 1, 1, palette[cell]);
    }));
  });
  return <canvas ref={ref} className="item-pixel-icon" width={13} height={12} aria-hidden="true" />;
}

type ArchiveArt = 'map' | 'camera' | 'audio' | 'record' | 'terminal' | 'clock';
const archiveArt: Record<string, ArchiveArt> = {
  conflicting_map: 'map', looped_safe_zone: 'map',
  duplicate_on_cctv: 'camera', duplicate_visual: 'camera',
  contradictory_announcement: 'audio', residual_future_statement: 'audio', duty_callback: 'audio', repeated_service: 'audio',
  bed_register: 'record', handoff_consent: 'record',
  exit0_not_physical: 'terminal', protocol_zero: 'terminal',
  relay_clock_offset: 'clock',
};

function drawArchive(rect: Marks, art: ArchiveArt) {
  rect(0, 0, 128, 64, '#0c1722');
  rect(2, 2, 124, 60, '#253945');
  rect(5, 5, 118, 54, '#0c1c28');

  if (art === 'map') {
    rect(26, 9, 77, 46, '#cfac76');
    rect(28, 10, 48, 40, '#e4ca9b');
    rect(78, 10, 23, 40, '#eed8b0');
    rect(53, 11, 2, 42, '#b78d5e');
    rect(76, 12, 1, 40, '#b78d5e');
    rect(33, 17, 28, 4, '#756e61');
    rect(57, 20, 4, 22, '#756e61');
    rect(57, 39, 33, 4, '#756e61');
    rect(88, 28, 4, 15, '#756e61');
    rect(45, 28, 29, 2, '#ae4447');
    rect(46, 25, 4, 8, '#ae4447');
    rect(66, 35, 23, 2, '#258069');
    rect(84, 32, 5, 7, '#258069');
    return;
  }

  if (art === 'camera') {
    rect(15, 9, 98, 46, '#61756f');
    rect(19, 13, 90, 38, '#2e4f4a');
    rect(47, 14, 34, 36, '#243b3c');
    rect(20, 44, 88, 6, '#60766a');
    for (const x of [44, 76]) {
      rect(x, 21, 8, 8, '#b0c6a9');
      rect(x - 2, 29, 12, 11, '#829e8c');
      rect(x, 40, 3, 7, '#bbc7a9');
      rect(x + 5, 40, 3, 7, '#bbc7a9');
    }
    for (let y = 13; y < 50; y += 4) rect(19, y, 90, 1, '#08181460');
    rect(20, 15, 4, 4, '#f47b76');
    return;
  }

  if (art === 'audio') {
    rect(17, 11, 94, 43, '#122e39');
    rect(23, 31, 82, 1, '#44727d');
    for (const [index, height] of [3, 5, 10, 20, 9, 17, 27, 9, 5, 7, 15, 24, 14, 7, 11, 3].entries()) {
      rect(24 + index * 5, 32 - Math.floor(height / 2), 2, height, '#80f6be');
    }
    return;
  }

  if (art === 'clock') {
    for (const [index, x] of [32, 73].entries()) {
      rect(x, 14, 24, 29, '#476075');
      rect(x + 2, 16, 20, 25, '#c4d9dc');
      rect(x + 11, 18, 2, 19, '#a5bebf');
      rect(x + 5, 28, 14, 1, '#a5bebf');
      rect(x + 11, 20, 2, 10, '#36475a');
      rect(x + (index ? 5 : 12), 28, 8, 2, '#c65162');
    }
    return;
  }

  const isTerminal = art === 'terminal';
  rect(20, 9, 88, 46, isTerminal ? '#163332' : '#d6be94');
  for (let row = 0; row < 6; row++) {
    rect(28, 16 + row * 6, 8, 2, isTerminal ? '#6df3a0' : '#886b4b');
    rect(40, 16 + row * 6, 53 - (row % 3) * 11, 2, isTerminal ? '#418777' : '#b39771');
  }
  rect(33, 39, 62, 3, isTerminal ? '#f2a272' : '#a05555');
}

export function EvidencePreview({ code }: { code: string }) {
  const art = archiveArt[code] ?? 'record';
  const ref = usePixels(128, 64, rect => drawArchive(rect, art));
  return (
    <details className="evidence-preview">
      <summary>Görseli incele</summary>
      <canvas ref={ref} width={128} height={64} role="img" aria-label="Kanıtın piksel çizimi" />
    </details>
  );
}
