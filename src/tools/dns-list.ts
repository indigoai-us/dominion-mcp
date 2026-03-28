import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getClient } from "../lib/client-singleton.js";
import { DomainError } from "../lib/types.js";

export function registerDnsList(server: McpServer): void {
  server.tool(
    "dns_list",
    "List all DNS records for a domain. Shows record type, host, value, TTL, and priority.",
    {
      domain: z.string().describe("Domain name (e.g. 'example.com')"),
    },
    async ({ domain }) => {
      try {
        const client = getClient();
        const response = await client.listDnsRecords(domain);

        if (response.records.length === 0) {
          return { content: [{ type: "text" as const, text: `No DNS records found for ${domain}.` }] };
        }

        const lines: string[] = [];
        lines.push(`## DNS Records for ${domain} (${response.records.length})\n`);
        lines.push("| ID | Type | Host | Value | TTL | Priority |");
        lines.push("|---|---|---|---|---|---|");

        for (const r of response.records) {
          const priority = r.priority !== undefined ? String(r.priority) : "-";
          lines.push(`| ${r.id} | ${r.type} | ${r.host} | ${r.answer} | ${r.ttl} | ${priority} |`);
        }

        return { content: [{ type: "text" as const, text: lines.join("\n") }] };
      } catch (err) {
        const message = err instanceof DomainError ? `${err.code}: ${err.message}` : String(err);
        return { content: [{ type: "text" as const, text: `Error: ${message}` }], isError: true };
      }
    },
  );
}
