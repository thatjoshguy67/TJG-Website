# Agent discovery

The public project list powers GET /projects.json, the read-only MCP endpoint
at /mcp and the browser search_projects tool. The catalogs and skill use the
recognized request origin so beta links stay on beta. Markdown requests render public HTML without
session cookies. Hosted builds fetch the canonical edition, including on previews.

Run `npx playwright test agent-discovery` after a production build.
Verify the deployed site separately to check CDN routing and headers.

## DNS-AID for tjg.gg

The Vercel discovery index uses an HTTPS service record and a TXT index.
The HTTPS record targets the site over HTTP/2. Vercel does not accept the
draft well-known parameter. The homepage Link header advertises the catalog.

```dns
_index._agents.tjg.gg. 60 IN HTTPS 1 tjg.gg. alpn=h2
_index._agents.tjg.gg. 60 IN TXT "agents=projects:mcp"
```

Beta uses the corresponding index under beta.tjg.gg. Preserve the explicit
beta and wildcard beta aliases. Child DNS records can shadow wildcard routing.
