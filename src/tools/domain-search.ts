import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getClient } from "../lib/client-singleton.js";
import { DomainError } from "../lib/types.js";

export function registerDomainSearch(server: McpServer): void {
  server.tool(
    "domain_search",
    "Search for available domain names. Returns domains with availability and estimated prices (in dollars). Prices are estimates — final price is verified by the server at checkout.",
    {
      query: z.string().describe("Domain name or keyword to search (e.g. 'myproject', 'cool-startup.com')"),
      tlds: z
        .array(z.string())
        .optional()
        .describe("Optional TLD filter (e.g. ['com', 'io', 'dev']). Omit to search all TLDs."),
    },
    async ({ query, tlds }) => {
      try {
        const client = getClient();
        const results = await client.searchDomains(query, tlds);

        const available = results.filter((r) => r.purchasable);
        const unavailable = results.filter((r) => !r.purchasable);

        const lines: string[] = [];

        if (available.length > 0) {
          lines.push(`## Available (${available.length})\n`);
          for (const r of available) {
            const premium = r.premium ? " [PREMIUM]" : "";
            lines.push(`- **${r.domainName}** — $${r.purchasePrice.toFixed(2)}/yr${premium}`);
          }
        }

        if (unavailable.length > 0) {
          lines.push(`\n## Taken (${unavailable.length})\n`);
          for (const r of unavailable) {
            lines.push(`- ~~${r.domainName}~~`);
          }
        }

        if (results.length === 0) {
          lines.push("No results found. Try a different keyword or check spelling.");
        }

        lines.push("\n---\n*Use `domain_purchase` with domain names to buy. Prices verified at checkout.*");

        return { content: [{ type: "text" as const, text: lines.join("\n") }] };
      } catch (err) {
        const message = err instanceof DomainError ? `${err.code}: ${err.message}` : String(err);
        return { content: [{ type: "text" as const, text: `Error: ${message}` }], isError: true };
      }
    },
  );
}
