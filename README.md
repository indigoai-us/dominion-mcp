# dominion-mcp

MCP server for [Dominion](https://dominion.sh) domain management. Search, purchase, and manage domains directly from Claude Code or any MCP client.

## Setup

### 1. Install

```bash
claude mcp add dominion-mcp -- npx dominion-mcp
```

### 2. Authenticate

Run the Dominion CLI to log in (creates `~/.dominion/config.json`):

```bash
npx dominion-cli login
```

Or set the `DOMINION_API_KEY` environment variable.

## Tools

| Tool | Description |
|------|-------------|
| `domain_search` | Search available domains with pricing |
| `domain_purchase` | Get a Stripe checkout URL to buy domains |
| `domain_list` | List all domains you own |
| `domain_info` | Get domain details (nameservers, expiry, lock status) |
| `dns_list` | List DNS records for a domain |
| `dns_add` | Add a DNS record (A, AAAA, CNAME, MX, TXT, etc.) |
| `dns_remove` | Remove a DNS record by ID |
| `nameservers_set` | Set nameservers (Vercel, Cloudflare, custom) |
| `domain_transfer` | Transfer a domain into Dominion |

## How purchasing works

`domain_purchase` sends only domain names to the Dominion API. The server verifies current prices from the registrar and returns a Stripe checkout URL. You open the URL to complete payment. No money changes hands without you actively completing checkout.

## Auth

The server reads credentials in this order:

1. `~/.dominion/config.json` (created by `dominion login`)
2. `DOMINION_API_KEY` environment variable

## License

MIT
