import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import { JSDOM } from 'jsdom';

describe('mobile navigation', () => {
  beforeEach(() => {
    const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
    const dom = new JSDOM(html, { url: 'https://josiahclark.com/' });
    global.window = dom.window;
    global.document = dom.window.document;
  });

  it('opens and closes the menu', async () => {
    await import('../src/main.js');
    const toggle = document.querySelector('.nav-toggle');
    const nav = document.querySelector('#mobile-nav');

    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(nav.classList.contains('is-open')).toBe(true);

    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(nav.classList.contains('is-open')).toBe(false);
  });
});
