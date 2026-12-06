const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomValues(length: number) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
}

export function createInviteToken() {
  const bytes = randomValues(32);
  return Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
}

export function createShortCode() {
  const bytes = randomValues(4);
  const suffix = Array.from(bytes, (value) => ALPHABET[value % ALPHABET.length]).join("");
  return `MID-${suffix}`;
}
