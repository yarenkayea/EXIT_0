import '../styles/station-platform.css';

export type PlatformKind = 'platform' | 'collapse';

export function drawStationPlatform(ctx: CanvasRenderingContext2D, kind: PlatformKind) {
  function rect(x: number, y: number, width: number, height: number, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }

  rect(0, 0, 240, 120, '#141823');
  rect(0, 12, 240, 54, '#344350');
  rect(0, 5, 240, 7, '#212a36');
  rect(0, 17, 240, 4, '#293642');
  rect(0, 53, 240, 11, '#29333e');
  rect(0, 61, 240, 2, '#60717a');

  for (const [x, width] of [[5, 17], [49, 12], [84, 8], [108, 6], [180, 7], [202, 10], [227, 13]]) {
    rect(x, 17, width, 49, '#232d37');
    rect(x + 2, 20, 2, 43, '#63717c');
    rect(x + width - 3, 23, 2, 36, '#1a232b');
  }

  for (const [x, y, width] of [[18, 11, 42], [67, 19, 29], [102, 26, 19], [169, 24, 24], [205, 13, 28]]) {
    rect(x - 2, y - 1, width + 4, 5, '#65737b');
    rect(x, y, width, 2, '#e6cd9a');
  }

  rect(20, 30, 49, 14, '#1c252f');
  rect(22, 32, 45, 10, '#2b3a44');
  rect(26, 36, 27, 2, '#c9a772');
  rect(57, 34, 6, 6, '#f6d68f');
  rect(59, 36, 2, 2, '#2b3a44');

  for (let y = 30; y < 65; y++) {
    const half = Math.min(19, 7 + Math.floor((y - 30) * 1.5));
    rect(146 - half - 2, y, half * 2 + 4, 1, '#657075');
    rect(146 - half, y, half * 2, 1, '#0a111c');
  }
  rect(136, 62, 20, 3, '#191c27');

  for (let y = 64; y < 120; y++) {
    const d = y - 64;
    const leftEdge = 127 - Math.floor(d * 1.25);
    const rightEdge = Math.min(235, 165 + Math.floor(d * 1.17));
    const leftRail = 139 - Math.floor(d * .71);
    const rightRail = 152 + Math.floor(d * .63);
    const paleStripe = d % 7 === 0 ? '#34323a' : '#292933';
    rect(0, y, leftEdge, 1, paleStripe);
    rect(rightEdge, y, 240 - rightEdge, 1, paleStripe);
    rect(leftEdge, y, 3, 1, '#b58754');
    rect(rightEdge - 3, y, 3, 1, '#b58754');
    if (d % 7 === 0) rect(leftRail - 4, y, rightRail - leftRail + 8, 1, '#543f3c');
    rect(leftRail, y, d > 30 ? 3 : 1, 1, '#81909a');
    rect(rightRail, y, d > 30 ? 3 : 1, 1, '#81909a');
  }

  if (kind === 'collapse') {
    rect(205, 93, 14, 4, '#131720');
    rect(198, 97, 27, 5, '#131720');
    rect(205, 102, 26, 6, '#141821');
    rect(226, 108, 11, 3, '#141821');
    rect(209, 100, 5, 3, '#786257');
    rect(226, 103, 6, 4, '#786257');
    rect(211, 111, 8, 2, '#66534d');
  }
}

export function StationAtmosphere({ kind }: { kind: PlatformKind }) {
  return (
    <div className="station-atmosphere" aria-hidden="true">
      <div className="station-atmosphere__mist"><i /><i /></div>
      {kind === 'platform' && <div className="station-atmosphere__lights"><i /><i /></div>}
    </div>
  );
}
