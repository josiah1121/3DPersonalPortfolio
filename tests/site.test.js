import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('published site files', () => {
  it('keeps the custom domain CNAME', () => {
    const cname = fs.readFileSync(path.resolve(__dirname, '../public/CNAME'), 'utf8').trim();
    expect(cname).toBe('josiahclark.com');
  });

  it('includes robots, sitemap, and a 404 page', () => {
    expect(fs.existsSync(path.resolve(__dirname, '../public/robots.txt'))).toBe(true);
    expect(fs.readFileSync(path.resolve(__dirname, '../public/sitemap.xml'), 'utf8')).toContain('https://josiahclark.com/');
    expect(fs.existsSync(path.resolve(__dirname, '../public/404.html'))).toBe(true);
  });

  it('ships local fonts and StrikeZone visuals', () => {
    expect(fs.existsSync(path.resolve(__dirname, '../public/fonts/fraunces.woff2'))).toBe(true);
    expect(fs.existsSync(path.resolve(__dirname, '../public/fonts/outfit.woff2'))).toBe(true);
    expect(fs.existsSync(path.resolve(__dirname, '../public/images/strikezone-og.png'))).toBe(true);
    expect(fs.existsSync(path.resolve(__dirname, '../public/images/strikezone-icon.png'))).toBe(true);
  });
});
