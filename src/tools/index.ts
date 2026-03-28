import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerDomainSearch } from "./domain-search.js";
import { registerDomainPurchase } from "./domain-purchase.js";
import { registerDomainList } from "./domain-list.js";
import { registerDomainInfo } from "./domain-info.js";
import { registerDnsList } from "./dns-list.js";
import { registerDnsAdd } from "./dns-add.js";
import { registerDnsRemove } from "./dns-remove.js";
import { registerNameserversSet } from "./nameservers-set.js";
import { registerDomainTransfer } from "./domain-transfer.js";

export function registerAllTools(server: McpServer): void {
  // Core purchase flow
  registerDomainSearch(server);
  registerDomainPurchase(server);
  registerDomainList(server);

  // Domain management
  registerDomainInfo(server);

  // DNS management
  registerDnsList(server);
  registerDnsAdd(server);
  registerDnsRemove(server);

  // Advanced
  registerNameserversSet(server);
  registerDomainTransfer(server);
}
