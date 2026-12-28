import { subscribe } from 'node:diagnostics_channel';
import type { ServerResponse } from 'node:http';
import onHeaders from 'on-headers';

// Next 16 replaces Vary when rendering an App Page. Merge at write time
// so HTML keeps both the negotiation key and Next's router cache keys.
subscribe('http.server.request.start', message => {
  const { response } = message as { response: ServerResponse };
  onHeaders(response, function () {
    if (!String(this.getHeader('Content-Type')).startsWith('text/html')) return;
    const vary = String(this.getHeader('Vary') || '');
    if (!/(^|,)\s*(accept|\*)\s*(,|$)/i.test(vary)) {
      this.setHeader('Vary', vary ? vary + ', Accept' : 'Accept');
    }
  });
});
