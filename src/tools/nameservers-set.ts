import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getClient } from "../lib/client-singleton.js";
import { DomainError } from "../lib/types.js";

export function registerNameserversSet(server: McpServer): void {
  server.tool(
    "nameservers_set",
    "Set nameservers for a domain. Common presets: Vercel (ns1.vercel-dns.com, ns2.vercel-dns.com), Cloudflare, or custom nameservers.",
    {
      domain: z.string().describe("Domain name (e.g. 'example.com')"),
      nameservers: z
        .array(z.string())
        .min(1)
        .describe("Nameserver hostnames (e.g. ['ns1.vercel-dns.com', 'ns2.vercel-dns.com'])"),
    },
    async ({ domain, nameservers }) => {
      try {
        const client = getClient();
        const result = await client.setNameservers(domain, nameservers);

        const lines: string[] = [];
        lines.push(`Nameservers updated for ${result.domainName}:\n`);
        for (const ns of result.nameservers) {
          lines.push(`- ${ns}`);
        }
        lines.push("\nDNS propagation may take up to 48 hours.");

        return { content: [{ type: "text" as const, text: lines.join("\n") }] };
      } catch (err) {
        const message = err instanceof DomainError ? `${err.code}: ${err.message}` : String(err);
        return { content: [{ type: "text" as const, text: `Error: ${message}` }], isError: true };
      }
    },
  );
}
