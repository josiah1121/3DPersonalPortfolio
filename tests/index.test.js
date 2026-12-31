import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { JSDOM } from 'jsdom';

const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
const document = new JSDOM(html).window.document;
const pageText = html.toLowerCase();

describe('index.html', () => {
  it('has the portfolio title and mobile viewport', () => {
    expect(document.title).toContain('Josiah Clark');
    const viewport = document.querySelector('meta[name="viewport"]');
    expect(viewport.getAttribute('content')).toContain('width=device-width');
  });

  it('includes SEO and Open Graph tags for the custom domain', () => {
    expect(document.querySelector('link[rel="canonical"]').getAttribute('href')).toBe('https://josiahclark.com/');
    expect(document.querySelector('meta[property="og:url"]').getAttribute('content')).toBe('https://josiahclark.com/');
    expect(document.querySelector('meta[property="og:image"]').getAttribute('content')).toBe('https://josiahclark.com/og.png');
    expect(document.querySelector('meta[name="description"]').getAttribute('content').length).toBeGreaterThan(40);
  });

  it('loads the stylesheet and main module', () => {
    expect(document.querySelector('link[rel="stylesheet"]').getAttribute('href')).toBe('/src/styles.css');
    expect(document.querySelector('script[type="module"][src="/src/main.js"]')).not.toBeNull();
  });

  it('includes a theme toggle and mesh canvas', () => {
    expect(document.querySelector('.theme-toggle')).not.toBeNull();
    expect(document.querySelector('#mesh')).not.toBeNull();
  });

  it('has intro, StrikeZone, projects, and contact sections', () => {
    expect(document.querySelector('h1').textContent).toBe('Josiah Clark.');
    expect(document.querySelector('#strikezone')).not.toBeNull();
    expect(document.querySelector('#projects')).not.toBeNull();
    expect(document.querySelector('#contact')).not.toBeNull();
    expect(document.querySelector('.skip-link')).not.toBeNull();
  });

  it('features StrikeZone with the site and App Store links', () => {
    const flagship = document.querySelector('#strikezone');
    expect(flagship.textContent).toContain('60+ users');
    expect(flagship.textContent).toContain('Live on the App Store');
    expect(flagship.querySelector('a[href="https://strikezonebb.com"]')).not.toBeNull();
    expect(flagship.querySelector('a[href="https://apps.apple.com/us/app/strikezone-pro/id6739788294"]')).not.toBeNull();
  });

  it('links GitHub and omits unfinished contact details', () => {
    expect(document.querySelector('#contact a[href="https://github.com/josiah1121"]')).not.toBeNull();
    expect(document.querySelector('#contact').textContent).not.toContain('Placeholder');
    expect(document.querySelector('#contact').textContent).not.toContain('your-email@example.com');
  });

  it("keeps the flagship out of navigation and illustrates eight projects", () => {
    expect(document.querySelectorAll('a[href="#strikezone"]')).toHaveLength(0);
    expect(document.querySelectorAll(".project-card .art img")).toHaveLength(8);
    expect(document.querySelector('.project-card img[src="/images/aura.webp"]')).not.toBeNull();
    expect(document.querySelector('.project-card img[src="/images/hermes.webp"]')).not.toBeNull();
    expect(document.querySelector('.project-card img[src="/images/desk.webp"]')).not.toBeNull();
    expect(document.querySelector('.project-card img[src="/images/desk.webp"]').alt).toContain("marketing page");
    expect(document.querySelector('.project-card img[src="/images/world.webp"]')).not.toBeNull();
    expect(document.querySelector('.project-card img[src="/images/home.webp"]')).not.toBeNull();
    expect(document.querySelector('.project-card img[src="/images/birdseye.webp"]')).not.toBeNull();
    expect(document.querySelectorAll('.project-card video[muted][playsinline][loop]')).toHaveLength(6);
    expect(pageText).toContain("birdseye");
    expect(pageText).not.toContain("kestrel");
    expect(pageText).not.toContain("buckwatch");
  });

  it('does not mention removed ventures or ratings', () => {
    expect(pageText).not.toContain('twenty seven north');
    expect(pageText).not.toContain('twentysevennorth');
    expect(pageText).not.toContain('magnetic monkey');
    expect(pageText).not.toContain('magneticmonkey');
    expect(pageText).not.toContain('social-media-platform');
    expect(pageText).not.toContain('out of 5');
    expect(pageText).not.toContain('ratings');
  });
});
