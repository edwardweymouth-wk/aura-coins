// Reads coin reactions from Slack channels. Needs a bot token with scopes
// channels:history (groups:history for private channels), reactions:read,
// users:read. The bot must be in each channel.
import type { Reaction } from "./ledger.ts";

async function slack<T>(
  method: string,
  params: Record<string, string>,
): Promise<T> {
  const url = new URL(`https://slack.com/api/${method}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url, {
    headers: { authorization: `Bearer ${process.env["SLACK_BOT_TOKEN"]}` },
  });
  const body = (await res.json()) as { ok: boolean; error?: string } & T;
  if (!body.ok) throw new Error(`Slack ${method}: ${body.error}`);
  return body;
}

interface HistoryPage {
  messages: {
    ts: string;
    user?: string;
    bot_id?: string;
    subtype?: string;
    reactions?: { name: string; users: string[] }[];
  }[];
  response_metadata?: { next_cursor?: string };
}

export async function fetchReactions(
  channel: string,
  emoji: string,
  sinceDays: number,
): Promise<Reaction[]> {
  const oldest = String(Date.now() / 1000 - sinceDays * 86400);
  const out: Reaction[] = [];
  let cursor = "";
  do {
    const page = await slack<HistoryPage>("conversations.history", {
      channel,
      oldest,
      limit: "200",
      ...(cursor && { cursor }),
    });
    for (const m of page.messages) {
      const author = m.bot_id || m.subtype ? "" : (m.user ?? "");
      const users = m.reactions?.find((r) => r.name === emoji)?.users ?? [];
      for (const reactor of users) {
        out.push({ channel, messageTs: m.ts, author, reactor });
      }
    }
    cursor = page.response_metadata?.next_cursor ?? "";
  } while (cursor);
  return out;
}

/** Slack user id to display name. */
export async function fetchNames(): Promise<Map<string, string>> {
  const names = new Map<string, string>();
  let cursor = "";
  do {
    const page = await slack<{
      members: { id: string; real_name?: string; name: string }[];
      response_metadata?: { next_cursor?: string };
    }>("users.list", { limit: "200", ...(cursor && { cursor }) });
    for (const m of page.members) names.set(m.id, m.real_name || m.name);
    cursor = page.response_metadata?.next_cursor ?? "";
  } while (cursor);
  return names;
}
