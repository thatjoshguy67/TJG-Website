import { getOneUiSansFlexEnabled } from '../../../lib/getOneUiSansFlexFlag';
import { fontUrl, revision } from '../../../lib/flexFonts';

export async function GET(request: Request) {
  if (!(await getOneUiSansFlexEnabled())) {
    return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  }
  const face = new URL(request.url).searchParams.get('subset') === 'latin' ? 'Latin' : 'VF';
  const location = fontUrl(await revision(), face);
  return new Response(null, {
    status: 307,
    headers: { Location: location, 'Cache-Control': 'private, no-cache' },
  });
}
