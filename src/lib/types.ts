/**
 * Types for the Dominion API client and domain operations.
 * Vendored from repos/private/dominion-cli/src/lib/types.ts
 */

// ─── Contact & WHOIS ─────────────────────────────────────────────────────────

export interface ContactInfo {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address1: string;
  address2?: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  organization?: string;
}

export interface Contacts {
  registrant: ContactInfo;
  admin: ContactInfo;
  tech: ContactInfo;
  billing: ContactInfo;
}

// ─── Domain Search ───────────────────────────────────────────────────────────

export interface DomainSearchResult {
  domainName: string;
  sld: string;
  tld: string;
  purchasable: boolean;
  premium: boolean;
  purchasePrice: number;
  purchaseType: string;
  renewalPrice: number;
}

export interface DomainSearchResponse {
  results: DomainSearchResult[];
}

// ─── Domain Availability ─────────────────────────────────────────────────────

export interface DomainAvailability {
  domainName: string;
  purchasable: boolean;
  premium: boolean;
  purchasePrice: number;
  renewalPrice: number;
}

// ─── Domain Registration ─────────────────────────────────────────────────────

export interface RegisterDomainRequest {
  domain: {
    domainName: string;
    purchasePrice: number;
    privacy: {
      enabled: boolean;
    };
    contacts: Contacts;
    nameservers?: string[];
    autoRenew?: boolean;
  };
}

// ─── Domain Record ───────────────────────────────────────────────────────────

export interface Domain {
  domainName: string;
  nameservers: string[];
  contacts: Contacts;
  privacyEnabled: boolean;
  locked: boolean;
  autoRenewEnabled: boolean;
  expireDate: string;
  createDate: string;
  renewalPrice: number;
}

export interface ListDomainsResponse {
  domains: Domain[];
  nextPage?: number;
  lastPage?: number;
}

// ─── DNS Records ─────────────────────────────────────────────────────────────

export type DnsRecordType =
  | "A"
  | "AAAA"
  | "ANAME"
  | "CNAME"
  | "MX"
  | "NS"
  | "SRV"
  | "TXT"
  | "URL";

export interface DnsRecord {
  id: number;
  domainName: string;
  host: string;
  fqdn: string;
  type: DnsRecordType;
  answer: string;
  ttl: number;
  priority?: number;
}

export interface DnsRecordInput {
  host: string;
  type: DnsRecordType;
  answer: string;
  ttl?: number;
  priority?: number;
}

export interface ListDnsRecordsResponse {
  records: DnsRecord[];
  nextPage?: number;
  lastPage?: number;
}

// ─── Renewal ─────────────────────────────────────────────────────────────────

export interface RenewDomainRequest {
  purchasePrice: number;
  years?: number;
}

export interface RenewDomainResponse {
  domain: Domain;
  order: number;
  totalPaid: number;
}

// ─── Error Handling ──────────────────────────────────────────────────────────

export type DomainErrorCode =
  | "INVALID_DOMAIN"
  | "DOMAIN_NOT_AVAILABLE"
  | "DOMAIN_NOT_FOUND"
  | "REGISTRATION_FAILED"
  | "DNS_ERROR"
  | "RENEWAL_FAILED"
  | "RATE_LIMITED"
  | "AUTH_ERROR"
  | "API_ERROR"
  | "VALIDATION_ERROR"
  | "NETWORK_ERROR";

export class DomainError extends Error {
  public readonly code: DomainErrorCode;
  public readonly details?: Record<string, unknown>;
  public readonly statusCode?: number;

  constructor(
    code: DomainErrorCode,
    message: string,
    details?: Record<string, unknown>,
    statusCode?: number,
  ) {
    super(message);
    this.name = "DomainError";
    this.code = code;
    this.details = details;
    this.statusCode = statusCode;
  }
}

// ─── Managed Domain (Dominion Internal Model) ────────────────────────────────

export interface ManagedDomain {
  id: string;
  slug: string;
  domain: string;
  registrar: "namecom" | "external";
  status: "pending" | "active" | "expired" | "transferring" | "dns-pending";
  purchasedAt: string | null;
  expiresAt: string | null;
  autoRenew: boolean;
  purchaseEmail?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── CLI Config ──────────────────────────────────────────────────────────────

/** Shape of ~/.dominion/config.json */
export interface DominionConfig {
  auth?: {
    token: string;
    email: string;
  };
  /** @deprecated — legacy direct auth, migrated to `auth` */
  namecom?: {
    username: string;
    token: string;
  };
  apiBaseUrl?: string;
  vercel?: {
    token: string;
    projectId: string;
    teamId?: string;
  };
  contactInfo?: ContactInfo;
  preferences: {
    defaultTlds: string[];
    outputFormat: "table" | "json";
  };
}
