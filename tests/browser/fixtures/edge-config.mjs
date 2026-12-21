import { createServer } from 'node:http';

// Home sections load on the server, outside Playwright's page.route interception.
const items = {
  'featured-stories': [{
    title: 'Featured story', site: 'Example', url: 'https://example.org/story',
    thumbnail: '/images/preview.png',
  }],
};

createServer((request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  const value = pathname === '/fixture/items' ? items
    : pathname === '/fixture/item/featured-stories' ? items['featured-stories'] : undefined;
  response.writeHead(value ? 200 : 404, { 'Content-Type': 'application/json', 'x-edge-config-digest': 'fixture' });
  response.end(JSON.stringify(value));
}).listen(3101, '127.0.0.1');
