// Transmissão da sala Daily para o YouTube. É cobrada por minuto na conta Daily do Williams,
// por isso só as empresas desta lista (e o administrador) podem transmitir.
const YOUTUBE_LIVE_SLUGS = ["roseliwagner"];
const YOUTUBE_INGEST = "rtmps://a.rtmps.youtube.com:443/live2/";
const DAILY_API = "https://api.daily.co/v1";
const MAX_LIVE_SECONDS = 2 * 60 * 60;

export function youtubeLiveEnabled(slug: string) {
  return YOUTUBE_LIVE_SLUGS.includes(slug);
}

export function canStreamToYoutube(slug: string, isAdmin: boolean, role: string | null | undefined) {
  return isAdmin || (role === "owner" && youtubeLiveEnabled(slug));
}

export function normalizeStreamKey(value: unknown) {
  const key = typeof value === "string" ? value.trim() : "";
  return /^[A-Za-z0-9_-]{16,80}$/.test(key) ? key : null;
}

export type LiveFailure = "billing" | "room" | "unavailable";

async function callDaily(apiKey: string, roomName: string, action: "start" | "stop", body?: object): Promise<LiveFailure | null> {
  let response: Response;
  try {
    response = await fetch(`${DAILY_API}/rooms/${encodeURIComponent(roomName)}/live-streaming/${action}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    return "unavailable";
  }
  if (response.ok) return null;
  // A resposta do Daily não é registrada nem devolvida: ela pode repetir a chave de transmissão.
  const detail = (await response.text().catch(() => "")).toLowerCase();
  if (response.status === 402 || /credit card|payment|billing|paid plan|upgrade/.test(detail)) return "billing";
  return response.status >= 500 ? "unavailable" : "room";
}

export function startYoutubeLive(apiKey: string, roomName: string, streamKey: string) {
  return callDaily(apiKey, roomName, "start", {
    rtmpUrl: `${YOUTUBE_INGEST}${streamKey}`,
    layout: { preset: "default" },
    width: 1280,
    height: 720,
    minIdleTimeOut: 60,
    maxDuration: MAX_LIVE_SECONDS,
  });
}

export function stopYoutubeLive(apiKey: string, roomName: string) {
  return callDaily(apiKey, roomName, "stop");
}
