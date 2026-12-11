import type { InteractiveHtmlBlock } from './types';

export const INTERACTIVE_CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: https://cdn.sanity.io; media-src https://cdn.sanity.io; connect-src 'none'; font-src 'none'; frame-src 'none'; worker-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
const escapeAttribute = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Only use inside sandbox="allow-scripts". Never grant same-origin access. */
export function buildInteractiveDocument(block: InteractiveHtmlBlock, dark = false): string {
  const css = (block.css || '').slice(0, 100000).replace(/<\/style/gi, '<\\/style');
  const javascript = (block.javascript || '').slice(0, 100000).replace(/<\/script/gi, '<\\/script');
  return `<!doctype html><html lang="en" data-theme="${dark ? 'dark' : 'light'}"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${escapeAttribute(INTERACTIVE_CSP)}"><meta name="viewport" content="width=device-width, initial-scale=1"><style>
:root{color-scheme:light;--background:transparent;--foreground:#252528;--surface:#f3f3f5;--primary:#387aff;--outline:#ccccce;--radius:18px;font:16px/1.5 system-ui,sans-serif;color:var(--foreground);background:var(--background)}
:root[data-theme=dark]{color-scheme:dark;--background:transparent;--foreground:#e9e9ec;--surface:#252528;--primary:#598fff;--outline:#636368}
*{box-sizing:border-box}body{margin:0;padding:0}button,input,select{font:inherit;accent-color:var(--primary)}button{border:0;border-radius:var(--radius);padding:10px 18px;background:var(--primary);color:white;cursor:pointer}input,select{max-width:100%}img,svg,canvas{max-width:100%}:focus-visible{outline:2px solid var(--primary);outline-offset:3px}@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
${css}</style></head><body>${(block.html || '').slice(0, 100000)}<script>
addEventListener('message',function(event){if(event.source===parent&&event.data&&event.data.type==='tjg-theme'){document.documentElement.dataset.theme=event.data.dark?'dark':'light'}});
${javascript}
</script></body></html>`;
}
