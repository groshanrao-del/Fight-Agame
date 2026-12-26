import { RemotePlayer } from './RemotePlayer';
import { useMultiplayerStore } from './useMultiplayerStore';

/** Renders every connected remote player except the local client. */
export function RemotePlayersLayer() {
  const players = useMultiplayerStore((s) => s.players);
  const mySessionId = useMultiplayerStore((s) => s.mySessionId);

  return (
    <group name="remote-players-layer">
      {players
        .filter((p) => p.sessionId !== mySessionId)
        .map((player) => (
          <RemotePlayer key={player.sessionId} initial={player} />
        ))}
    </group>
  );
}
