import { useEffect, useRef } from 'react';
import '../styles/triage-visuals.css';

export function TreatmentCutaway({ kit }: { kit: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;

    const rect = (x: number, y: number, width: number, height: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, width, height);
    };

    rect(0, 0, 160, 68, '#15252e');
    rect(0, 46, 160, 22, '#1d343c');
    rect(15, 11, 131, 46, '#557071');
    rect(18, 14, 124, 39, '#83a7a1');
    rect(18, 50, 124, 4, '#5d7e7c');
    rect(19, 17, 112, 2, '#98b6a8');

    // Boot, trouser hem, and the exposed part of Aras's leg.
    rect(21, 37, 20, 10, '#222e3c');
    rect(18, 43, 28, 7, '#19242e');
    rect(18, 49, 30, 2, '#101921');
    rect(41, 34, 30, 14, '#3d5960');
    rect(45, 36, 20, 2, '#678184');
    rect(66, 32, 35, 17, '#c18b68');
    rect(72, 30, 33, 4, '#dea782');
    rect(69, 45, 36, 4, '#a86e59');
    rect(103, 31, 36, 18, '#425761');
    rect(108, 32, 24, 3, '#637d82');
    rect(82, 37, 8, 2, '#ae6d62');

    // Selin's hands and cuffs.
    rect(106, 6, 33, 11, '#416d61');
    rect(101, 15, 21, 9, '#5e9687');
    rect(99, 23, 14, 9, '#e6b290');
    rect(91, 27, 14, 5, '#e6b290');
    rect(91, 32, 9, 2, '#c78d72');
    rect(123, 53, 26, 12, '#416d61');
    rect(114, 49, 17, 10, '#5e9687');
    rect(103, 47, 16, 8, '#e6b290');
    rect(98, 45, 11, 4, '#e6b290');
    rect(101, 52, 11, 2, '#c78d72');

    if (kit) {
      rect(5, 51, 26, 14, '#a3b9b1');
      rect(7, 53, 22, 9, '#e4eee3');
      rect(17, 54, 3, 8, '#b44d51');
      rect(14, 57, 9, 2, '#b44d51');
    } else {
      rect(5, 57, 26, 7, '#d3d1b4');
      rect(8, 53, 18, 4, '#e8e4cb');
      rect(9, 58, 17, 1, '#a2ac95');
    }
  }, [kit]);

  return (
    <div className="treatment-cutaway" aria-hidden="true">
      <canvas ref={canvas} width={160} height={68} />
      <div className="treatment-cutaway__wrap"><i /><i /><i /></div>
    </div>
  );
}

export function TriageCurtain() {
  return <div className="triage-curtain" aria-hidden="true"><span /></div>;
}
