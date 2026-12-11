import { useEffect, useRef } from 'react';
import '../styles/pixel-city.css';

const skyline = [
  [-8, 30, 24], [16, 43, 16], [31, 24, 18], [50, 38, 21],
  [71, 28, 18], [90, 43, 18], [109, 17, 23], [132, 36, 17],
  [150, 26, 21], [171, 43, 18], [188, 29, 20], [208, 38, 19], [226, 25, 20],
] as const;

const buildings = [
  [-9, 39, 30, '#253848'], [20, 51, 21, '#354754'], [43, 35, 28, '#273c49'],
  [73, 45, 20, '#3f5057'], [98, 56, 15, '#3e4a51'], [119, 49, 20, '#354550'],
  [142, 32, 29, '#243b4a'], [173, 46, 22, '#384751'], [197, 36, 24, '#2a3c48'],
  [223, 49, 24, '#37454d'],
] as const;

function drawSky(ctx: CanvasRenderingContext2D) {
  const sky = ctx.createLinearGradient(0, 0, 0, 81);
  sky.addColorStop(0, '#142538');
  sky.addColorStop(.55, '#435064');
  sky.addColorStop(1, '#ba8975');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 240, 120);

  ctx.fillStyle = '#e5b299';
  for (let y = -13; y <= 13; y++) {
    const reach = Math.floor(Math.sqrt(169 - y * y));
    ctx.fillRect(181 - reach, 26 + y, reach * 2 + 1, 1);
  }
  ctx.fillStyle = '#dba18e';
  ctx.fillRect(167, 29, 28, 2);
  ctx.fillRect(167, 34, 27, 2);

  ctx.fillStyle = '#ad8e8d50';
  for (const [x, y, width] of [[5, 18, 63], [27, 20, 59], [125, 34, 96], [137, 38, 85]]) {
    ctx.fillRect(x, y, width, 2);
  }

  skyline.forEach(([x, roof, width], index) => {
    ctx.fillStyle = index % 3 === 0 ? '#625e6b' : '#555969';
    ctx.fillRect(x, roof, width, 83 - roof);
    ctx.fillRect(x + 4, roof - 3, width - 7, 3);
    if (index % 3 === 1) ctx.fillRect(x + 8, roof - 9, 1, 9);
    ctx.fillStyle = '#cd9a805c';
    for (let y = roof + 7; y < 73; y += 6) {
      for (let win = x + 4; win < x + width - 2; win += 6) {
        if ((win + y + index) % 5 === 0) ctx.fillRect(win, y, 2, 2);
      }
    }
  });
}

function drawBuildings(ctx: CanvasRenderingContext2D) {
  buildings.forEach(([x, roof, width, color], index) => {
    ctx.fillStyle = '#222e3b';
    ctx.fillRect(x + width - 1, roof + 4, 4, 86 - roof);
    ctx.fillStyle = color;
    ctx.fillRect(x, roof, width, 86 - roof);
    ctx.fillRect(x + 2, roof - 3, width - 4, 3);
    ctx.fillStyle = '#141f2a';
    ctx.fillRect(x + 2, roof + 3, width - 3, 2);
    for (let y = roof + 9; y < 76; y += 7) {
      for (let win = x + 4; win < x + width - 3; win += 6) {
        ctx.fillStyle = (win * 3 + y + index) % 9 === 1 ? '#d5a16e' : '#25333e';
        ctx.fillRect(win, y, 3, 3);
      }
    }
  });
  ctx.fillStyle = '#af8d795f';
  ctx.fillRect(0, 75, 240, 2);
  ctx.fillStyle = '#cfaa8833';
  ctx.fillRect(25, 79, 192, 2);
}

export function drawCityGround(ctx: CanvasRenderingContext2D, crossing: boolean) {
  function rect(x: number, y: number, width: number, height: number, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }

  ctx.clearRect(0, 0, 240, 120);
  rect(0, 80, 240, 40, '#37414d');
  rect(0, 81, 240, 3, '#152330');
  rect(0, 85, 240, 2, '#66747e');
  rect(0, 108, 240, 12, '#57555a');
  rect(0, 107, 240, 2, '#82767a');
  for (const x of [12, 83, 150, 222]) rect(x, 97, 24, 2, '#caad7e');
  for (const x of [12, 45, 86, 123, 163, 207]) rect(x, 109, 1, 11, '#393b45');
  rect(0, 114, 240, 1, '#443f48');
  rect(63, 91, 8, 1, '#8e7f73');
  rect(212, 102, 13, 1, '#8e7f73');

  if (!crossing) return;
  const breakRows = [
    [130, 87, 50, 4], [125, 91, 58, 5], [123, 96, 63, 5],
    [119, 101, 72, 6], [114, 107, 80, 7], [108, 114, 89, 6],
  ];
  for (const [x, y, width, height] of breakRows) {
    rect(x - 3, y, width + 6, height, '#725443');
    rect(x, y, width, height, '#090e19');
  }
  rect(147, 100, 9, 2, '#392e36');
  rect(172, 111, 12, 3, '#392e36');
  rect(187, 102, 8, 2, '#ae7756');
  rect(126, 89, 13, 2, '#c48b62');
  rect(104, 93, 21, 2, '#161924');
  rect(98, 95, 7, 2, '#161924');
  rect(181, 93, 22, 2, '#161924');
  rect(203, 91, 7, 2, '#161924');
}

export function CitySkyline() {
  const sky = useRef<HTMLCanvasElement>(null);
  const street = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const far = sky.current?.getContext('2d');
    const middle = street.current?.getContext('2d');
    if (far) drawSky(far);
    if (middle) {
      middle.clearRect(0, 0, 240, 120);
      drawBuildings(middle);
    }
  }, []);

  return (
    <>
      <canvas ref={sky} className="pixel-city__sky" width={240} height={120} aria-hidden="true" />
      <canvas ref={street} className="pixel-city__buildings" width={240} height={120} aria-hidden="true" />
    </>
  );
}

export function CityForeground({ crossing }: { crossing: boolean }) {
  return (
    <div className="pixel-city__foreground" aria-hidden="true">
      <span className="pixel-city__lamp pixel-city__lamp--near" />
      <span className="pixel-city__lamp pixel-city__lamp--far" />
      {!crossing && <span className="pixel-city__fence"><i /><i /><i /></span>}
      <span className="pixel-city__paper"><i /></span>
      <span className="pixel-city__paper pixel-city__paper--second"><i /></span>
    </div>
  );
}
