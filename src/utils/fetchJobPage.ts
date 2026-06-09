export class FetchBlockedError extends Error {
  constructor() {
    super('Unable to fetch job page');
  }
}

function htmlToText(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  // Remove script/style tags
  doc.querySelectorAll('script, style, noscript, header, footer, nav').forEach(el => el.remove());
  return (doc.body?.innerText ?? '').replace(/\s{3,}/g, '\n\n').trim();
}

export async function fetchJobPage(url: string): Promise<string> {
  const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
  let res: Response;
  try {
    res = await fetch(proxyUrl, { signal: AbortSignal.timeout(12000) });
  } catch {
    throw new FetchBlockedError();
  }

  if (!res.ok) throw new FetchBlockedError();

  const data = await res.json();
  const contents: string = data?.contents ?? '';
  if (!contents || contents.length < 100) throw new FetchBlockedError();

  return htmlToText(contents);
}
