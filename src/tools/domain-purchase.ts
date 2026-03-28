import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getClient } from "../lib/client-singleton.js";
import { DomainError } from "../lib/types.js";

export function registerDomainPurchase(server: McpServer): void {
  server.tool(
    "domain_purchase",
    "Purchase one or more domains. Returns a Stripe checkout URL — the user must open it to complete payment. Prices are verified server-side (never trust client prices). IMPORTANT: This creates a real payment session. Only call when the user has confirmed they want to buy.",
    {
      domains: z
        .array(z.string())
        .min(1)
        .describe("Domain names to purchase (e.g. ['mysite.com', 'mysite.io'])"),
    },
    async ({ domains }) => {
      try {
        const client = getClient();
        const checkoutPayload = domains.map((d) => ({ domain: d }));
        const result = await client.createCheckout(checkoutPayload);

        const lines: string[] = [];
        lines.push("## Checkout Ready\n");

        if (result.verifiedPrices && result.verifiedPrices.length > 0) {
          lines.push("**Server-verified prices:**\n");
          let total = 0;
          for (const vp of result.verifiedPrices) {
            const dollars = vp.retailPriceCents / 100;
            const status = vp.available ? "available" : "UNAVAILABLE";
            lines.push(`- ${vp.domainName} — $${dollars.toFixed(2)} (${status})`);
            if (vp.available) total += dollars;
          }
          lines.push(`\n**Total: $${total.toFixed(2)}**`);
        }

        lines.push(`\n**Checkout URL:** ${result.url}`);
        lines.push("\nOpen this URL to complete payment via Stripe.");

        return { content: [{ type: "text" as const, text: lines.join("\n") }] };
      } catch (err) {
        const message = err instanceof DomainError ? `${err.code}: ${err.message}` : String(err);
        return { content: [{ type: "text" as const, text: `Error: ${message}` }], isError: true };
      }
    },
  );
}
