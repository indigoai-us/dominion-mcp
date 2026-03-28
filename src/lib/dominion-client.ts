/**
 * Dominion API client.
 * Vendored from repos/private/dominion-cli/src/lib/dominion-client.ts
 *
 * Calls the dominion.sh API.
 * All prices returned include markup — the MCP server never sees wholesale.
 * Auth via Bearer token stored in ~/.dominion/config.json.
 */

import type {
  DnsRecord,
  DnsRecordInput,
  Domain,
  DomainSearchResult,
  ListDnsRecordsResponse,
  ListDomainsResponse,
  ManagedDomain,
  RenewDomainResponse,
} from "./types.js";
import { DomainError } from "./types.js";
import { ConfigManager } from "./config.js";

// ─── Client ──────────────────────────────────────────────────────────────────

const DEFAULT_BASE_URL = "https://dominion.sh/api";

export interface DominionClientConfig {
  token?: string;
  baseUrl?: string;
}

export interface VerifiedDomainPrice {
  domainName: string;
  retailPriceCents: number;
  available: boolean;
}

export class DominionClient {
  private readonly baseUrl: string;
  private readonly token: string;

  /**
   * Credentials resolved in order:
   * 1. Explicit config parameter
   * 2. ConfigManager (~/.dominion/config.json)
   * 3. DOMINION_API_KEY env var
   */
  constructor(config?: DominionClientConfig) {
    let token = config?.token;

    if (!token) {
      const configManager = new ConfigManager();
      const stored = configManager.load();
      if (stored.auth?.token) {
        token = stored.auth.token;
      }
    }

    token = token ?? process.env.DOMINION_API_KEY;

    if (!token) {
      throw new DomainError(
        "AUTH_ERROR",
        "Not authenticated. Run `dominion login` or set DOMINION_API_KEY env var.",
      );
    }

    this.token = token;
    this.baseUrl = config?.baseUrl ?? process.env.DOMINION_API_URL ?? DEFAULT_BASE_URL;
  }

  // ─── Domain Search ───────────────────────────────────────────────────────

  async searchDomains(
    query: string,
    tlds?: string[],
  ): Promise<DomainSearchResult[]> {
    const data = await this.request("GET", `/domains/search?query=${encodeURIComponent(query)}`);
    const results = (data as { results?: Array<Record<string, unknown>> }).results ?? [];

    const mapped = results.map((r) => ({
      domainName: r.domain as string,
      sld: (r.domain as string).split(".")[0],
      tld: (r.domain as string).split(".").slice(1).join("."),
      purchasable: r.available as boolean,
      premium: (r.premium as boolean) ?? false,
      purchasePrice: r.price as number, // Keep in dollars for MCP (no cents conversion)
      purchaseType: "registration",
      renewalPrice: r.price as number,
    }));

    if (tlds && tlds.length > 0) {
      const normalized = tlds.map((t) => t.toLowerCase().replace(/^\./, ""));
      return mapped.filter((r) => normalized.includes(r.tld.toLowerCase()));
    }

    return mapped;
  }

  // ─── Domain Management ───────────────────────────────────────────────────

  async getDomain(domain: string): Promise<Domain> {
    const data = await this.request("GET", `/domains/${domain}/settings`);
    const d = data as Record<string, unknown>;
    return {
      domainName: d.domain as string,
      nameservers: (d.nameservers as string[]) ?? [],
      contacts: { registrant: {} as never, admin: {} as never, tech: {} as never, billing: {} as never },
      privacyEnabled: true,
      locked: (d.locked as boolean) ?? false,
      autoRenewEnabled: (d.autoRenew as boolean) ?? false,
      expireDate: (d.expireDate as string) ?? "",
      createDate: "",
      renewalPrice: 0,
    };
  }

  async listDomains(): Promise<ListDomainsResponse> {
    const data = await this.request("GET", "/domains/list");
    const d = data as { domains?: Array<Record<string, unknown>>; count?: number };
    const domains: Domain[] = (d.domains ?? []).map((item) => ({
      domainName: (item.domain as string) ?? "",
      nameservers: [],
      contacts: { registrant: {} as never, admin: {} as never, tech: {} as never, billing: {} as never },
      privacyEnabled: true,
      locked: false,
      autoRenewEnabled: (item.autoRenew as boolean) ?? false,
      expireDate: (item.expiresAt as string) ?? "",
      createDate: (item.createdAt as string) ?? "",
      renewalPrice: 0,
    }));
    return { domains };
  }

  async setNameservers(domain: string, nameservers: string[]): Promise<Domain> {
    const data = await this.request("POST", `/domains/${domain}/nameservers`, { nameservers });
    const d = data as Record<string, unknown>;
    return {
      domainName: (d.domain as string) ?? domain,
      nameservers: (d.nameservers as string[]) ?? nameservers,
      contacts: { registrant: {} as never, admin: {} as never, tech: {} as never, billing: {} as never },
      privacyEnabled: true,
      locked: false,
      autoRenewEnabled: false,
      expireDate: "",
      createDate: "",
      renewalPrice: 0,
    };
  }

  // ─── DNS Records ─────────────────────────────────────────────────────────

  async createDnsRecord(
    domain: string,
    record: DnsRecordInput,
  ): Promise<DnsRecord> {
    const data = await this.request("POST", `/domains/${domain}/dns`, record);
    const r = (data as { record: DnsRecord }).record;
    return r;
  }

  async listDnsRecords(domain: string): Promise<ListDnsRecordsResponse> {
    const data = await this.request("GET", `/domains/${domain}/dns`);
    return {
      records: (data as { records?: DnsRecord[] }).records ?? [],
    };
  }

  async deleteDnsRecord(domain: string, id: number): Promise<void> {
    await this.request("DELETE", `/domains/${domain}/dns/${id}`);
  }

  // ─── Renewal ─────────────────────────────────────────────────────────────

  async renewDomain(
    domain: string,
  ): Promise<RenewDomainResponse & { checkoutUrl?: string }> {
    const data = await this.request("POST", `/domains/${domain}/renew`);
    const d = data as Record<string, unknown>;
    return {
      domain: { domainName: domain } as Domain,
      order: 0,
      totalPaid: 0,
      checkoutUrl: d.url as string | undefined,
    };
  }

  // ─── Transfer ─────────────────────────────────────────────────────────

  async initiateTransfer(
    domain: string,
    authCode: string,
    slug: string,
    email: string,
  ): Promise<{ success: boolean; domain: ManagedDomain }> {
    const data = await this.request("POST", "/domains/transfer", { domain, authCode, slug, email });
    const d = data as { success: boolean; domain: ManagedDomain };
    return { success: d.success ?? true, domain: d.domain };
  }

  async getTransferStatus(
    domain: string,
  ): Promise<{ domain: string; status: string }> {
    const data = await this.request("GET", `/domains/transfer?domain=${encodeURIComponent(domain)}`);
    const d = data as { domain: string; status: string };
    return { domain: d.domain, status: d.status };
  }

  // ─── Checkout ─────────────────────────────────────────────────────────

  async createCheckout(
    domains: Array<{ domain: string }>,
  ): Promise<{ url: string; verifiedPrices: VerifiedDomainPrice[] }> {
    const data = await this.request("POST", "/domains/checkout", { domains });
    const d = data as { url: string; verifiedPrices?: VerifiedDomainPrice[] };
    return { url: d.url, verifiedPrices: d.verifiedPrices ?? [] };
  }

  // ─── HTTP Layer ──────────────────────────────────────────────────────────

  private async request(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<Record<string, unknown>> {
    const url = `${this.baseUrl}${path}`;
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    };

    const init: RequestInit = { method, headers };
    if (body !== undefined && method !== "GET" && method !== "DELETE") {
      init.body = JSON.stringify(body);
    }

    let response: Response;
    try {
      response = await fetch(url, init);
    } catch (err) {
      throw new DomainError(
        "NETWORK_ERROR",
        `Failed to connect to Dominion API: ${(err as Error).message}`,
        { url, method },
      );
    }

    if (response.status === 204) {
      return {};
    }

    let data: unknown;
    try {
      data = await response.json();
    } catch {
      throw new DomainError(
        "API_ERROR",
        `Invalid response from Dominion API (${response.status})`,
        { url, method, status: response.status },
        response.status,
      );
    }

    if (!response.ok) {
      this.handleApiError(response.status, data);
    }

    return data as Record<string, unknown>;
  }

  private handleApiError(status: number, data: unknown): never {
    const errorData = data as { error?: string; code?: string } | null;
    const message = errorData?.error ?? `API error (${status})`;

    if (status === 401 || status === 403) {
      throw new DomainError(
        "AUTH_ERROR",
        "Authentication failed. Run `dominion login` or check your DOMINION_API_KEY.",
        {},
        status,
      );
    }

    if (status === 404) {
      throw new DomainError(
        "DOMAIN_NOT_FOUND",
        message,
        {},
        status,
      );
    }

    if (status === 429) {
      throw new DomainError(
        "RATE_LIMITED",
        "Rate limit exceeded. Please try again later.",
        {},
        status,
      );
    }

    throw new DomainError(
      "API_ERROR",
      message,
      { statusCode: status },
      status,
    );
  }
}
