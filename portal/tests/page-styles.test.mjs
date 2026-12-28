import test from 'node:test';
import assert from 'node:assert/strict';
import pageStyles, { onPage, pageRoot } from '../../scripts/page-styles.js';

test('page styles: a rule works on its own page only and keeps its weight', () => {
  assert.equal(onPage('.a .b', '.p'), '.a .b:where(.p, .p *)');
  assert.equal(onPage('.a::before', '.p'), '.a:where(.p, .p *)::before');
  assert.equal(onPage('.a:hover::-webkit-scrollbar-thumb:hover', '.p'), '.a:hover:where(.p, .p *)::-webkit-scrollbar-thumb:hover');
  assert.equal(onPage('body.dark', '.p'), 'body.dark');
});

test('page styles: each page folder has its root; shared styles are left alone', () => {
  assert.equal(pageRoot('C:\\x\\src\\pages\\Hackathons.css'), '.hackathons-page-root');
  assert.equal(pageRoot('/x/src/components/About/AboutHero.css'), '.about-page-root');
  assert.equal(pageRoot('/x/src/components/About.css'), undefined);
  assert.equal(pageRoot('/x/src/index.css'), undefined);
  assert.equal(pageStyles().postcssPlugin, 'page-styles');
});
