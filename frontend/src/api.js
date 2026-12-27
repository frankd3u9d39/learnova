async function parse(res) {
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('json') ? await res.json().catch(() => ({})) : null;
  if (!res.ok) {
    const err = new Error(data?.error || (res.status === 429 ? 'Too many requests. Slow down a little.' : 'Something went wrong.'));
    err.status = res.status;
    throw err;
  }
  return data;
}

async function request(method, url, body) {
  const isForm = body instanceof FormData;
  const res = await fetch(`/api${url}`, {
    method, credentials: 'include',
    headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  }).catch(() => { throw new Error('Cannot reach the server. Is it running?'); });
  return parse(res);
}

export const api = {
  get: (u) => request('GET', u),
  post: (u, b) => request('POST', u, b ?? {}),
  patch: (u, b) => request('PATCH', u, b),
  del: (u) => request('DELETE', u),
  upload: (u, form) => request('POST', u, form),
};

/** POST that returns streamed text (lessons / tutor). Falls back to JSON `content` for cached lessons. */
export async function streamPost(url, body, onText, signal) {
  const res = await fetch(`/api${url}`, {
    method: 'POST', credentials: 'include', signal,
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}),
  }).catch(() => { throw new Error('Cannot reach the server. Is it running?'); });
  if ((res.headers.get('content-type') || '').includes('json')) {
    const data = await parse(res);
    onText(data.content);
    return data.content;
  }
  if (!res.ok) await parse(res);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let full = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    full += dec.decode(value, { stream: true });
    onText(full);
  }
  return full;
}
