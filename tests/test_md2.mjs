import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {companies, categories} from '../public/md-2.0/data.js';
import {marketAt} from '../public/md-2.0/market.js';

const tickers = new Set(companies.map(company => company.ticker));
assert.equal(companies.length, 100);
assert.equal(tickers.size, 100);
const feed = JSON.parse(readFileSync(new URL('../public/data/md2.json', import.meta.url), 'utf8'));
assert.equal(feed.version, 2);
assert.ok(feed.headlines.length <= 50);
assert.ok(feed.ranking.length <= 10);
for (const event of feed.news) {
  assert.ok(categories[event.category]);
  assert.equal(new URL(event.url).protocol, 'https:');
  assert.equal(event.copy.length, 3);
  assert.ok(event.copy.every(pair => pair.length === 2 && pair[0]));
  assert.ok(event.impacts.length <= 2);
  assert.ok(event.impacts.every(({ticker, sign}) => tickers.has(ticker) && ['+', '−'].includes(sign)));
}

const market = iso => marketAt(new Date(iso));
assert.deepEqual(market('2026-11-27T17:30:00Z'), {
  clock: '12:30:00', state: 'open', date: '2026-11-27', time: '13:00',
});
assert.equal(market('2026-11-27T18:00:00Z').date, '2026-11-30');
assert.equal(market('2026-11-28T19:00:00Z').date, '2026-11-30');
assert.equal(market('2026-11-26T16:00:00Z').date, '2026-11-27');
assert.equal(market('2027-03-15T13:29:59Z').state, 'closed');
assert.equal(market('2027-03-15T13:30:00Z').state, 'open');
assert.equal(market('2027-11-08T14:30:00Z').state, 'open');
assert.equal(market('2029-01-03T16:00:00Z').state, 'unknown');
console.log('MD 2.0 feed invariants and market calendar passed');
