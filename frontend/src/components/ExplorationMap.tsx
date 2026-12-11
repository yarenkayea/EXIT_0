export interface VisitedRoom {
  id: string;
  title: string;
}

export function ExplorationMap({ visited, current }: {
  visited: VisitedRoom[];
  current: VisitedRoom;
}) {
  const trail = [...visited, current];
  return (
    <details className="exploration-map">
      <summary>Rota haritası <span>{new Set(trail.map(room => room.id)).size} keşfedilen oda</span></summary>
      <ol aria-label="Keşif sırası">
        {trail.map((room, index) => (
          <li key={`${room.id}-${index}`}
            aria-current={index === trail.length - 1 ? 'location' : undefined}>
            {room.title}
          </li>
        ))}
      </ol>
    </details>
  );
}
