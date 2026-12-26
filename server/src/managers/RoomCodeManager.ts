/**
 * Generates unique 6-character uppercase room codes and maps them to Colyseus roomIds
 * so players can create & join private matches cleanly.
 */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

class RoomCodeManager {
  private codeToRoomId = new Map<string, string>();
  private roomIdToCode = new Map<string, string>();

  public generateCode(roomId: string): string {
    const existing = this.roomIdToCode.get(roomId);
    if (existing) return existing;

    for (let attempt = 0; attempt < 200; attempt++) {
      let code = '';
      for (let i = 0; i < 6; i++) {
        code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
      }
      if (!this.codeToRoomId.has(code)) {
        this.codeToRoomId.set(code, roomId);
        this.roomIdToCode.set(roomId, code);
        return code;
      }
    }

    const fallback = roomId.slice(0, 6).toUpperCase();
    this.codeToRoomId.set(fallback, roomId);
    this.roomIdToCode.set(roomId, fallback);
    return fallback;
  }

  public getRoomId(code: string): string | undefined {
    return this.codeToRoomId.get(code.trim().toUpperCase());
  }

  public release(roomId: string): void {
    const code = this.roomIdToCode.get(roomId);
    if (code) {
      this.codeToRoomId.delete(code);
      this.roomIdToCode.delete(roomId);
    }
  }
}

export const roomCodeManager = new RoomCodeManager();
