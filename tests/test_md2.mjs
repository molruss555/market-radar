import assert from 'node:assert/strict';
import {companies, categories, countries, news, ranking, sourceStatuses} from '../public/md-2.0/data.js';
import {marketAt} from '../public/md-2.0/market.js';

const tickers = new Set(companies.map(company => company.ticker));
assert.equal(companies.length, 100);
assert.equal(tickers.size, 100);
assert.equal(news.length, 30);
assert.ok(news.some(event => event.upcoming));
assert.ok(sourceStatuses.some(source => !source.available));
for (const [index, event] of news.entries()) {
  assert.equal(event.id, index + 1);
  assert.ok(categories[event.category] && countries[event.country]);
  assert.equal(new URL(event.url).protocol, 'https:');
  assert.equal(event.copy.length, 3);
  assert.ok(event.copy.every(pair => pair.length === 2 && pair.every(Boolean)));
  assert.ok(event.impacts.length <= 2);
  assert.equal(new Set(event.impacts.map(impact => impact.ticker)).size, event.impacts.length);
  assert.ok(event.impacts.every(({ticker, sign}) => tickers.has(ticker) && ['+', '−'].includes(sign)));
}
assert.equal(ranking.length, 10);
assert.equal(new Set(ranking.map(stock => stock.ticker)).size, 10);
assert.ok(ranking.some(stock => stock.change > 0) && ranking.some(stock => stock.change < 0));
assert.ok(ranking.every(({ticker, price, event}) => price > 0 && event.impacts.some(row => row.ticker === ticker)));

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
console.log('MD 2.0 demo data and market calendar passed');
