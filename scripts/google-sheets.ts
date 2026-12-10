// Minimal Google Sheets client for a service account. No dependencies.
import { createSign } from "node:crypto";

const SCOPE = "https://www.googleapis.com/auth/spreadsheets";

interface ServiceAccount {
  client_email: string;
  private_key: string;
  token_uri: string;
}

const b64url = (input: string | Buffer) =>
  Buffer.from(input).toString("base64url");

export async function getAccessToken(sa: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const unsigned = [
    b64url(JSON.stringify({ alg: "RS256", typ: "JWT" })),
    b64url(
      JSON.stringify({
        iss: sa.client_email,
        scope: SCOPE,
        aud: sa.token_uri,
        iat: now,
        exp: now + 3600,
      }),
    ),
  ].join(".");
  const signature = createSign("RSA-SHA256")
    .update(unsigned)
    .sign(sa.private_key);
  const res = await fetch(sa.token_uri, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${b64url(signature)}`,
    }),
  });
  if (!res.ok) throw new Error(`Google token: HTTP ${res.status}`);
  return ((await res.json()) as { access_token: string }).access_token;
}

export class Sheet {
  constructor(
    private readonly token: string,
    private readonly id: string,
  ) {}

  private async call(path: string, init: RequestInit = {}) {
    const res = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${this.id}${path}`,
      {
        ...init,
        headers: {
          authorization: `Bearer ${this.token}`,
          "content-type": "application/json",
        },
      },
    );
    if (!res.ok)
      throw new Error(`Sheets ${path}: HTTP ${res.status} ${await res.text()}`);
    return res.json() as Promise<{ values?: string[][] }>;
  }

  async read(range: string): Promise<string[][]> {
    const enc = encodeURIComponent(range);
    return (await this.call(`/values/${enc}`)).values ?? [];
  }

  async append(range: string, rows: (string | number)[][]) {
    if (rows.length === 0) return;
    const enc = encodeURIComponent(range);
    await this.call(
      `/values/${enc}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
      { method: "POST", body: JSON.stringify({ values: rows }) },
    );
  }

  async replace(range: string, rows: (string | number)[][]) {
    const enc = encodeURIComponent(range);
    await this.call(`/values/${enc}:clear`, { method: "POST", body: "{}" });
    if (rows.length === 0) return;
    await this.call(`/values/${enc}?valueInputOption=RAW`, {
      method: "PUT",
      body: JSON.stringify({ values: rows }),
    });
  }
}
