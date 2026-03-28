# dominion-mcp

MCP server for Dominion domain management. Wraps the Dominion API at dominion.sh/api.

## Running

```bash
bun install
bun start          # or: npx tsx src/server.ts
```

## Auth

Reads `~/.dominion/config.json` (same creds as `dominion` CLI) or `DOMINION_API_KEY` env var.

## Vendored Files

`src/lib/` contains 3 files vendored from `repos/private/dominion-cli/src/lib/`:
- `dominion-client.ts` — API client (canonical copy in CLI)
- `config.ts` — ConfigManager for ~/.dominion/config.json
- `types.ts` — TypeScript interfaces + DomainError

If the CLI's API client changes, re-vendor these files.

## Purchase Safety

`domain_purchase` sends only domain names to the server. Server re-verifies prices from Name.com and returns a Stripe checkout URL. The user must open the URL to complete payment — no way for agents to spend money without human confirmation.
