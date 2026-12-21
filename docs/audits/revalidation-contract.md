# Blog revalidation

POST `/api/revalidate-post` accepts a maximum 16 KiB JSON body. Authenticate with the Sanity webhook signature (`SANITY_WEBHOOK_SECRET`) or the `x-revalidate-token` header (`REVALIDATE_SECRET`). Unauthenticated calls are rejected in every environment. Tokens must not be included in query strings.

Payload:

```json
{"event":"update","slug":"current-slug","oldSlug":"previous-slug"}
```

`event` is `create`, `update` (default), or `delete`. Slugs can also have Sanity's `{ "current": "slug" } shape. Supply at least one valid slug, at most 200 ASCII letters, digits, and single separating hyphens. Renames must include both slugs; deletions can use only `oldSlug`.

Configure the Sanity webhook for post, category and tag create, update and delete events. The projection should include the document type on deletion as well.

```groq
{
  "_type": coalesce(after()._type, before()._type),
  "event": delta::operation(),
  "slug": after().slug.current,
  "oldSlug": before().slug.current
}
```

Categories and tags invalidate all article pages and do not require a slug. Post events still need a valid current or previous slug.

Accepted requests immediately expire the shared `blog` cache tag, invalidate the homepage, index, sitemap, RSS feed, both post URLs, and section pages. Both authenticated paths use the same contract. 400 means invalid JSON/payload, 401 means invalid/missing authentication, and 413 means too large. Retries are idempotent.

The remote webhook projection must be updated in the CMS before relying on rename/delete invalidation. Local unit tests exercise signature and token paths, malformed payloads, size limits, and invalidation targets; they do not prove a remote webhook has been configured.
