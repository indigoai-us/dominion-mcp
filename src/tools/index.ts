import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerDomainSearch } from "./domain-search";
import { registerDomainPurchase } from "./domain-purchase";
import { registerDomainList } from "./domain-list";
import { registerDomainInfo } from "./domain-info";
import { registerDnsList } from "./dns-list";
import { registerDnsAdd } from "./dns-add";
import { registerDnsRemove } from "./dns-remove";
import { registerNameserversSet } from "./nameservers-set";
import { registerDomainTransfer } from "./domain-transfer";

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
