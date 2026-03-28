import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getClient } from "../lib/client-singleton.js";
import { DomainError } from "../lib/types.js";

export function registerDnsRemove(server: McpServer): void {
  server.tool(
    "dns_remove",
    "Remove a DNS record from a domain by record ID. Use dns_list first to find the record ID.",
    {
      domain: z.string().describe("Domain name (e.g. 'example.com')"),
      record_id: z.number().describe("DNS record ID to delete (get from dns_list)"),
    },
    async ({ domain, record_id }) => {
      try {
        const client = getClient();
        await client.deleteDnsRecord(domain, record_id);

        return {
          content: [{ type: "text" as const, text: `DNS record ${record_id} deleted from ${domain}.` }],
        };
      } catch (err) {
        const message = err instanceof DomainError ? `${err.code}: ${err.message}` : String(err);
        return { content: [{ type: "text" as const, text: `Error: ${message}` }], isError: true };
      }
    },
  );
}
