import crypto from 'crypto';

/**
 * Generates unique, cryptographically secure 6-character uppercase room codes
 * and maps them to active Colyseus roomIds for private room discovery.
 */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_PATTERN = /^[A-Z2-9]{4,8}$/;

class RoomCodeManager {
  private codeToRoomId = new Map<string, string>();
  private roomIdToCode = new Map<string, string>();

  public isValidFormat(code: string): boolean {
    return CODE_PATTERN.test(code.trim().toUpperCase());
  }

  public generateCode(roomId: string): string {
    const existing = this.roomIdToCode.get(roomId);
    if (existing) return existing;

    for (let attempt = 0; attempt < 250; attempt++) {
      let code = '';
      for (let i = 0; i < 6; i++) {
        code += ALPHABET[crypto.randomInt(0, ALPHABET.length)];
      }
      if (!this.codeToRoomId.has(code)) {
        this.codeToRoomId.set(code, roomId);
        this.roomIdToCode.set(roomId, code);
        return code;
      }
    }

    // Ultra-rare fallback: append random bytes until unique
    let fallback = '';
    do {
      fallback = crypto.randomBytes(4).toString('hex').slice(0, 6).toUpperCase().replace(/[01IO]/g, 'X');
    } while (this.codeToRoomId.has(fallback));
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
