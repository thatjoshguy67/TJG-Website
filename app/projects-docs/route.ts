export function GET() {
  return new Response(`# TJG Projects API

GET /projects.json lists published projects without authentication.
Use GET /projects.json?q=One%20UI to filter titles and descriptions by a
case-insensitive substring. Queries over 200 characters return HTTP 400.

The JSON response contains a projects array. Each project has a title,
description and absolute url. No matches returns an empty array.
`, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
