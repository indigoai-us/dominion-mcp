import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getClient } from "../lib/client-singleton.js";
import { DomainError } from "../lib/types.js";

export function registerDomainTransfer(server: McpServer): void {
  server.tool(
    "domain_transfer",
    "Initiate a domain transfer into Dominion. Requires the domain to be unlocked at the current registrar and an EPP/auth code. Transfers typically take 5-7 business days.",
    {
      domain: z.string().describe("Domain name to transfer (e.g. 'example.com')"),
      auth_code: z.string().describe("EPP/authorization code from the current registrar"),
      slug: z.string().describe("Business account slug to associate the domain with"),
      email: z.string().describe("Email address for transfer status notifications"),
    },
    async ({ domain, auth_code, slug, email }) => {
      try {
        const client = getClient();
        const result = await client.initiateTransfer(domain, auth_code, slug, email);

        const lines: string[] = [];
        lines.push(`## Transfer Initiated\n`);
        lines.push(`- **Domain:** ${result.domain.domain}`);
        lines.push(`- **Status:** ${result.domain.status}`);
        lines.push(`- **Notifications:** ${email}`);
        lines.push(`\nTransfer typically completes in 5-7 business days.`);

        return { content: [{ type: "text" as const, text: lines.join("\n") }] };
      } catch (err) {
        const message = err instanceof DomainError ? `${err.code}: ${err.message}` : String(err);
        return { content: [{ type: "text" as const, text: `Error: ${message}` }], isError: true };
      }
    },
  );
}
