import '../styles/pixel-crew.css';

const sprites = import.meta.glob<string>('../assets/crew/*.png', {
  eager: true,
  import: 'default',
  query: '?url',
});

export interface PixelCrewMember {
  code: string;
  name: string;
  alive: boolean;
  injured: boolean;
  separated: boolean;
  stress?: number;
}

export interface CrewReaction {
  code: string;
  line: string;
  tone: 'alert' | 'observe' | 'care';
}

export function PixelSprite({ code }: { code: string }) {
  const sprite = sprites[`../assets/crew/${code.toLowerCase()}.png`] ??
    sprites['../assets/crew/player.png'];
  return <img className="pixel-crew__sprite" src={sprite} width={32} height={48}
    alt="" draggable={false} />;
}

export function PixelCrew({ characters, playerAlive, moving = false, inScene = false, reaction }: {
  characters: PixelCrewMember[];
  playerAlive: boolean;
  moving?: boolean;
  inScene?: boolean;
  reaction?: CrewReaction;
}) {
  const members: PixelCrewMember[] = [
    { code: 'player', name: 'Sen', alive: playerAlive, injured: false, separated: false },
    ...characters,
  ];

  return (
    <ul className={`pixel-crew${moving ? ' pixel-crew--moving' : ''}`} aria-label="Ekip">
      {members.map(member => {
        const status = !member.alive ? 'Kayıp' : member.separated ? 'Ayrıldı' : member.injured ? 'Yaralı' : '';
        const visible = member.alive && !member.separated;
        const tense = visible && (member.stress ?? 0) >= 45;
        const cue = visible && reaction?.code === member.code.toLowerCase() ? reaction : undefined;
        return (
          <li className="pixel-crew__member" key={member.code}>
            {cue && (
              <span className="pixel-crew__reaction" data-tone={cue.tone}>
                <span className="pixel-crew__reaction-mark" aria-hidden="true" />
                {cue.line}
              </span>
            )}
            <div className="pixel-crew__stage" data-state={
              !member.alive ? 'lost' : member.separated ? 'away' : member.injured ? 'injured' : 'present'
            } data-tense={tense || undefined}>
              {(!inScene || visible) && <PixelSprite code={member.code} />}
            </div>
            <span>{member.name}</span>
            {(status || tense) && <small>{status || 'Gergin'}</small>}
          </li>
        );
      })}
    </ul>
  );
}
