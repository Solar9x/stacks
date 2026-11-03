import { verifySourceUrl } from './policy';

const MAX_BODY = 500_000;

export async function retrieveSource(url: string, allowedHosts: string[], sourceType: string, fetchImpl: typeof fetch): Promise<{ ok: true; body: string } | { ok: false; message: string }> {
  const verified = verifySourceUrl(url, allowedHosts, sourceType);
  if (!verified.ok) return { ok: false, message: verified.reason };
  let response: Response;
  try {
    response = await fetchImpl(url, { redirect: 'manual', signal: AbortSignal.timeout(15_000) });
  } catch {
    return { ok: false, message: 'Die Quelle ist nicht erreichbar.' };
  }
  if (response.status >= 300 && response.status < 400) return { ok: false, message: 'Die Quelle leitet weiter. Der Zieltext wurde nicht übernommen.' };
  if (!response.ok) return { ok: false, message: 'Die Quelle antwortet mit Status ' + response.status + '.' };
  const body = await response.text();
  if (!body.trim()) return { ok: false, message: 'Die Quelle hat keinen Text geliefert.' };
  if (body.length > MAX_BODY) return { ok: false, message: 'Der Quelltext ist zu groß und wurde nicht gekürzt übernommen.' };
  return { ok: true, body };
}
