import { readFileSync } from 'node:fs';
import { describe, it, expect, vi } from 'vitest';
import { onRequest as middleware } from '../../functions/_middleware.js';

describe('www to apex middleware', () => {
  it('redirects www requests to the canonical apex host', async () => {
    const next = vi.fn(() => new Response('ok'));
    const response = await middleware({
      request: new Request('https://www.letitedit.com/about/?x=1'),
      next
    });
    expect(response.status).toBe(308);
    expect(response.headers.get('location')).toBe('https://letitedit.com/about/?x=1');
    expect(next).not.toHaveBeenCalled();
  });

  it('passes apex requests through', async () => {
    const next = vi.fn(() => new Response('ok'));
    const response = await middleware({
      request: new Request('https://letitedit.com/about/'),
      next
    });
    expect(await response.text()).toBe('ok');
    expect(next).toHaveBeenCalledOnce();
  });
});

