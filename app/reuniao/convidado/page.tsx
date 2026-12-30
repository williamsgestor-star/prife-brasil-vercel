import type { Metadata } from "next";

import { verifyMeetingInvite } from "../../lib/meetings";
import { youtubeLiveEnabled } from "../../lib/youtube-live";
import GuestMeeting from "./GuestMeeting";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Convite para sala ao vivo", description: "Acesso por convite à sala de reuniões da Equipe iTERACARE Brasil.", robots: { index: false, follow: false } };

export default async function GuestMeetingPage({ searchParams }: { searchParams: Promise<{ convite?: string }> }) {
  const params = await searchParams;
  const invite = String(params.convite || "");
  const apiKey = process.env.DAILY_API_KEY;
  const payload = invite && apiKey ? await verifyMeetingInvite(invite, apiKey).catch(() => null) : null;
  return <GuestMeeting invite={invite} mayBeStreamed={Boolean(payload && youtubeLiveEnabled(payload.slug))} />;
}
