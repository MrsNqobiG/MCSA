// web-push 4.0.0 ships no types; only what src/lib/server/staff-push.ts uses.
declare module 'web-push' {
  type Details = { method: string; headers: Record<string, string | number>; body: Uint8Array; endpoint: string };
  export function generateRequestDetails(
    sub: { endpoint: string; keys: { p256dh: string; auth: string } }, payload: string,
    options: { vapidDetails: { subject: string; publicKey: string; privateKey: string }; TTL: number; urgency: string; topic?: string }): Details;
  export function generateVAPIDKeys(): { publicKey: string; privateKey: string };
}
