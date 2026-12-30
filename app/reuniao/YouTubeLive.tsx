"use client";

import { useState, type FormEvent } from "react";
import type { SiteLanguage } from "../lib/site-language";
import styles from "./MeetingRoom.module.css";

const texts = {
  pt: {
    open: "Transmitir no YouTube", live: "Transmitindo", title: "Transmitir no YouTube", close: "Fechar",
    step1: "No YouTube Studio, toque em Criar › Transmitir ao vivo.", step2: "Copie a “Chave de transmissão”.", step3: "Cole aqui e toque em Iniciar.",
    studio: "Abrir o YouTube Studio", key: "Chave de transmissão", keyHelp: "É como uma senha: não mande para ninguém. Ela não fica salva aqui.",
    informed: "Avisei os participantes que a sala será transmitida ao vivo.", start: "Iniciar transmissão", starting: "Iniciando…", stop: "Parar transmissão", stopping: "Parando…",
    sent: "Enviando para o YouTube. A imagem costuma aparecer no YouTube Studio em cerca de 1 minuto. Confira lá se a live entrou no ar.",
    stopped: "Transmissão encerrada. Confira no YouTube Studio se a live terminou.",
    errors: { key: "Confira a chave: ela parece incompleta.", consent: "Marque que os participantes foram avisados.", billing: "A transmissão ainda não foi liberada na conta da sala. Fale com o suporte.", room: "Não foi possível agora. Entre na chamada antes de iniciar e tente de novo.", forbidden: "Só o responsável pela sala pode transmitir.", auth: "Sua sessão terminou. Entre de novo.", other: "Não foi possível agora. Tente de novo em instantes." },
  },
  es: {
    open: "Transmitir en YouTube", live: "Transmitiendo", title: "Transmitir en YouTube", close: "Cerrar",
    step1: "En YouTube Studio, toca Crear › Transmitir en vivo.", step2: "Copia la “Clave de transmisión”.", step3: "Pégala aquí y toca Iniciar.",
    studio: "Abrir YouTube Studio", key: "Clave de transmisión", keyHelp: "Es como una contraseña: no la envíes a nadie. No queda guardada aquí.",
    informed: "Avisé a los participantes que la sala se transmitirá en vivo.", start: "Iniciar transmisión", starting: "Iniciando…", stop: "Detener transmisión", stopping: "Deteniendo…",
    sent: "Enviando a YouTube. La imagen suele aparecer en YouTube Studio en cerca de 1 minuto. Verifica allí si ya está en vivo.",
    stopped: "Transmisión finalizada. Verifica en YouTube Studio si terminó.",
    errors: { key: "Revisa la clave: parece incompleta.", consent: "Marca que los participantes fueron avisados.", billing: "La transmisión aún no está habilitada en la cuenta de la sala. Contacta al soporte.", room: "No fue posible ahora. Entra en la llamada antes de iniciar e inténtalo de nuevo.", forbidden: "Solo el responsable de la sala puede transmitir.", auth: "Tu sesión terminó. Vuelve a entrar.", other: "No fue posible ahora. Inténtalo de nuevo en unos instantes." },
  },
  en: {
    open: "Stream to YouTube", live: "Streaming", title: "Stream to YouTube", close: "Close",
    step1: "In YouTube Studio, tap Create › Go live.", step2: "Copy the “Stream key”.", step3: "Paste it here and tap Start.",
    studio: "Open YouTube Studio", key: "Stream key", keyHelp: "It works like a password: do not share it. It is not saved here.",
    informed: "I told the participants that the room will be streamed live.", start: "Start streaming", starting: "Starting…", stop: "Stop streaming", stopping: "Stopping…",
    sent: "Sending to YouTube. The picture usually shows up in YouTube Studio in about 1 minute. Check there that you are live.",
    stopped: "Streaming stopped. Check in YouTube Studio that the live has ended.",
    errors: { key: "Check the key: it looks incomplete.", consent: "Confirm that the participants were told.", billing: "Streaming is not enabled on the room account yet. Contact support.", room: "Not possible right now. Join the call before starting and try again.", forbidden: "Only the room owner can stream.", auth: "Your session has ended. Sign in again.", other: "Not possible right now. Try again shortly." },
  },
};

export default function YouTubeLive({ language }: { language: SiteLanguage }) {
  const copy = texts[language];
  const [open, setOpen] = useState(false);
  const [live, setLive] = useState(false);
  const [busy, setBusy] = useState<"" | "start" | "stop">("");
  const [streamKey, setStreamKey] = useState("");
  const [informed, setInformed] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function send(action: "start" | "stop") {
    setBusy(action); setError(""); setNotice("");
    try {
      const response = await fetch("/api/meetings/youtube", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action === "start" ? { action, streamKey, participantsInformed: informed } : { action }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({})) as { code?: string };
        setError(copy.errors[data.code as keyof typeof copy.errors] || copy.errors.other);
        return;
      }
      if (action === "start") { setStreamKey(""); setInformed(false); }
      setLive(action === "start");
      setNotice(action === "start" ? copy.sent : copy.stopped);
    } catch {
      setError(copy.errors.other);
    } finally { setBusy(""); }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send("start");
  }

  return <>
    <button type="button" className={`${styles.youtubeButton} ${live ? styles.youtubeButtonLive : ""}`} aria-expanded={open} aria-controls="youtube-live-panel" onClick={() => setOpen((current) => !current)}>
      <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="2.6" /><path d="M7.4 16.6a6.5 6.5 0 0 1 0-9.2m9.2 0a6.5 6.5 0 0 1 0 9.2M4.2 19.8a11 11 0 0 1 0-15.6m15.6 0a11 11 0 0 1 0 15.6" /></svg>
      <span>{live ? copy.live : copy.open}</span>
    </button>
    {open && <section id="youtube-live-panel" className={styles.youtubePanel} aria-label={copy.title}>
      <button type="button" className={styles.closeInvite} onClick={() => setOpen(false)} aria-label={copy.close}>×</button>
      <strong>{copy.title}</strong>
      {!live && <form onSubmit={submit}>
        <ol><li>{copy.step1}</li><li>{copy.step2}</li><li>{copy.step3}</li></ol>
        <a href="https://studio.youtube.com/" target="_blank" rel="noopener noreferrer">{copy.studio}</a>
        <label htmlFor="youtube-stream-key">{copy.key}</label>
        <input id="youtube-stream-key" type="password" autoComplete="off" spellCheck={false} maxLength={80} value={streamKey} onChange={(event) => { setStreamKey(event.target.value); setError(""); }} aria-describedby="youtube-key-help" />
        <small id="youtube-key-help">{copy.keyHelp}</small>
        <label className={styles.youtubeCheck}><input type="checkbox" checked={informed} onChange={(event) => setInformed(event.target.checked)} /><span>{copy.informed}</span></label>
        <button type="submit" className={styles.youtubeStart} disabled={Boolean(busy) || !informed || streamKey.trim().length < 16}>{busy === "start" ? copy.starting : copy.start}</button>
      </form>}
      {notice && <p role="status">{notice}</p>}
      {error && <p className={styles.youtubeError} role="alert">{error}</p>}
      <button type="button" className={styles.youtubeStop} onClick={() => void send("stop")} disabled={Boolean(busy)}>{busy === "stop" ? copy.stopping : copy.stop}</button>
    </section>}
  </>;
}
