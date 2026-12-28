# Agent discovery

The public project list powers GET /projects.json, the read-only MCP endpoint
at /mcp and the browser search_projects tool. The catalogs and skill use the
recognized request origin so beta links stay on beta. Markdown requests render public HTML without
session cookies. Hosted builds fetch the canonical edition, including on previews.

Run the agent-discovery Playwright suite against a running server with
`PLAYWRIGHT_BASE_URL=http://localhost:3000 npx playwright test agent-discovery --project=chromium`.
Repeat against production after deployment to check CDN headers and routing.

## DNS-AID for tjg.gg

Pending publication. Vercel DNS does not list SVCB among its supported records.
Once the public MCP endpoint and catalog are live, use a DNS provider supporting
SVCB and the draft parameter names below. Confirm draft key assignments with
the provider first. Preserve existing website and mail records.

```dns
tjg.gg.                3600 IN SVCB 1 . alpn=h2 proto=mcp path=/mcp
_mcp._agents.tjg.gg.   3600 IN SVCB 0 tjg.gg.
_index._agents.tjg.gg. 3600 IN SVCB 1 tjg.gg. alpn=h2 well-known=ai-catalog.json
```

Verify all three owner names with `dig TYPE64` against the authoritative
nameservers and a recursive resolver. Enable DNSSEC where supported.
