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

  it('switches skill examples and toggles the mobile menu', async () => {
    await import('../src/main.js');
    const choices = document.querySelectorAll(".skill-picker input");
    expect(choices).toHaveLength(6);
    expect(document.querySelector(".examples article:not([hidden])").textContent).toContain("Dark Wolf");
    choices.forEach(choice => {
      choice.click();
      const active = document.querySelectorAll(".examples article:not([hidden])");
      expect(active).toHaveLength(1);
      expect(active[0].id).toBe(choice.getAttribute("aria-controls"));
    });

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
