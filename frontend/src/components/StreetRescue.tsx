import { PixelSprite } from './PixelCrew';

export type RescueMode = 'group' | 'solo';

export function StreetRescue({ mode }: { mode?: RescueMode }) {
  return (
    <div className="street-rescue" data-rescue={mode ?? 'waiting'}>
      <span className="street-rescue__debris" aria-hidden="true"><i /><i /><i /></span>
      <div className="street-rescue__helpers">
        {mode === 'group' && <PixelSprite code="selin" />}
        {mode === 'group' && <PixelSprite code="ece" />}
        <PixelSprite code="player" />
      </div>
      <div className="street-rescue__deniz">
        <PixelSprite code="deniz" />
        <span>Deniz</span>
      </div>
      <p className="street-rescue__caption" role="status">
        {mode === 'group' ? 'Selin ve Ece ile Deniz’i yukarı çekiyorsun.' :
          mode === 'solo' ? 'Deniz’in elini tek başına yakalıyorsun.' : 'Deniz kaldırımın kenarına tutunuyor.'}
      </p>
    </div>
  );
}
