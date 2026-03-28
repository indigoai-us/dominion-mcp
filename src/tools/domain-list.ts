import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getClient } from "../lib/client-singleton.js";
import { DomainError } from "../lib/types.js";

export function registerDomainList(server: McpServer): void {
  server.tool(
    "domain_list",
    "List all domains owned by the authenticated Dominion account. Shows domain name, status, expiry, and auto-renew setting.",
    {},
    async () => {
      try {
        const client = getClient();
        const response = await client.listDomains();

        if (response.domains.length === 0) {
          return { content: [{ type: "text" as const, text: "No domains found. Use `domain_search` and `domain_purchase` to register your first domain." }] };
        }

        const lines: string[] = [];
        lines.push(`## Domains (${response.domains.length})\n`);

        for (const d of response.domains) {
          const autoRenew = d.autoRenewEnabled ? "auto-renew" : "manual-renew";
          const expiry = d.expireDate ? `expires ${d.expireDate}` : "";
          lines.push(`- **${d.domainName}** — ${[expiry, autoRenew].filter(Boolean).join(", ")}`);
        }

        return { content: [{ type: "text" as const, text: lines.join("\n") }] };
      } catch (err) {
        const message = err instanceof DomainError ? `${err.code}: ${err.message}` : String(err);
        return { content: [{ type: "text" as const, text: `Error: ${message}` }], isError: true };
      }
    },
  );
}
