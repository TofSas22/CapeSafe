// CS-XXXXX case numbers. No 0/O or 1/I/L, so they are easy to read out on the phone.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

export function makeCaseRef() {
  const bytes = new Uint8Array(5)
  crypto.getRandomValues(bytes)
  return 'CS-' + Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('')
}
