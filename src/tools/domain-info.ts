import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getClient } from "../lib/client-singleton.js";
import { DomainError } from "../lib/types.js";

export function registerDomainInfo(server: McpServer): void {
  server.tool(
    "domain_info",
    "Get detailed information about a specific domain — nameservers, expiry, auto-renew, lock status.",
    {
      domain: z.string().describe("Domain name (e.g. 'example.com')"),
    },
    async ({ domain }) => {
      try {
        const client = getClient();
        const d = await client.getDomain(domain);

        const lines: string[] = [];
        lines.push(`## ${d.domainName}\n`);
        lines.push(`- **Nameservers:** ${d.nameservers.length > 0 ? d.nameservers.join(", ") : "none set"}`);
        lines.push(`- **Expires:** ${d.expireDate || "unknown"}`);
        lines.push(`- **Auto-renew:** ${d.autoRenewEnabled ? "yes" : "no"}`);
        lines.push(`- **Locked:** ${d.locked ? "yes" : "no"}`);
        lines.push(`- **Privacy:** ${d.privacyEnabled ? "enabled" : "disabled"}`);

        return { content: [{ type: "text" as const, text: lines.join("\n") }] };
      } catch (err) {
        const message = err instanceof DomainError ? `${err.code}: ${err.message}` : String(err);
        return { content: [{ type: "text" as const, text: `Error: ${message}` }], isError: true };
      }
    },
  );
}
