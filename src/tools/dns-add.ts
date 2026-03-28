import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getClient } from "../lib/client-singleton.js";
import { DomainError } from "../lib/types.js";
import type { DnsRecordType } from "../lib/types.js";

export function registerDnsAdd(server: McpServer): void {
  server.tool(
    "dns_add",
    "Add a DNS record to a domain. Supports A, AAAA, CNAME, MX, TXT, NS, SRV, and URL record types.",
    {
      domain: z.string().describe("Domain name (e.g. 'example.com')"),
      type: z
        .enum(["A", "AAAA", "ANAME", "CNAME", "MX", "NS", "SRV", "TXT", "URL"])
        .describe("DNS record type"),
      host: z.string().describe("Record host/name (e.g. '@' for root, 'www', 'mail')"),
      value: z.string().describe("Record value (e.g. IP address, CNAME target, TXT content)"),
      ttl: z.number().optional().describe("Time-to-live in seconds (default: 300)"),
      priority: z.number().optional().describe("Priority (required for MX and SRV records)"),
    },
    async ({ domain, type, host, value, ttl, priority }) => {
      try {
        const client = getClient();
        const record = await client.createDnsRecord(domain, {
          type: type as DnsRecordType,
          host,
          answer: value,
          ttl: ttl ?? 300,
          priority,
        });

        const lines: string[] = [];
        lines.push(`DNS record created for ${domain}:\n`);
        lines.push(`- **ID:** ${record.id}`);
        lines.push(`- **Type:** ${record.type}`);
        lines.push(`- **Host:** ${record.host}`);
        lines.push(`- **Value:** ${record.answer}`);
        lines.push(`- **TTL:** ${record.ttl}`);
        if (record.priority !== undefined) {
          lines.push(`- **Priority:** ${record.priority}`);
        }

        return { content: [{ type: "text" as const, text: lines.join("\n") }] };
      } catch (err) {
        const message = err instanceof DomainError ? `${err.code}: ${err.message}` : String(err);
        return { content: [{ type: "text" as const, text: `Error: ${message}` }], isError: true };
      }
    },
  );
}
