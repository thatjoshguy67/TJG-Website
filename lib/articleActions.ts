/** A shared article command: copying always targets the article, without a section fragment. */
export async function copyArticleLink(url = window.location.href): Promise<string> {
  const link = new URL(url);
  link.hash = '';
  try { await navigator.clipboard.writeText(link.href); return 'Link copied'; }
  catch { return 'Couldn’t copy the link. Copy the address from your browser.'; }
}

export async function copyHeadingLink(id: string, url = window.location.href): Promise<string> {
  const link = new URL(url);
  link.hash = id;
  await navigator.clipboard.writeText(link.href);
  return link.href;
}
