"""Report public readiness metrics; return failure while release data gates are unmet."""
import json
import os

from update_feed import ROOT, company_universe


def main():
    archive = json.loads((ROOT / 'public/data/news.json').read_text())
    feed = json.loads((ROOT / 'public/data/md2.json').read_text())
    working = sum(source['ok'] for source in feed['sources'])
    quotes = feed['quotes']['count']
    modeled = archive.get('aiAccepted', 0)
    prefix = '::notice title=MD 2.0 integration::' if os.getenv('GITHUB_ACTIONS') else ''
    print(f'{prefix}Sources: {working}/{len(feed["sources"])}; roster: {len(company_universe())}; quotes: {quotes}/100')
    passed = [source['id'] for source in feed['sources'] if source['ok']]
    for source in ('noaa_nhc', 'apple_newsroom', 'blscal'):
        print(f'{prefix}{source}: {"available" if source in passed else "unavailable"}')
    print(f'{prefix}Gemini: {feed["ai"]}; new validated AI drafts: {modeled}; ranked companies: {len(feed["ranking"])}')
    assessed = sum(bool(row.get('impacts')) for row in feed['news'] if row['id'] in feed['headlines'][:10])
    paired = sum(len(row.get('impacts', [])) == 2 for row in feed['news'] if row['id'] in feed['headlines'][:10])
    print(f'{prefix}Top 10 stories with grounded impact assessments: {assessed}/10; two companies: {paired}/10')
    blockers = []
    if not assessed:
        blockers.append('no supported stock impacts in top ten stories')
    if not feed['headlines']:
        blockers.append('no validated news')
    if len(company_universe()) != 100:
        blockers.append('company roster does not contain 100 tickers')
    if feed.get('rankingMethod') != 'news':
        blockers.append('news ranking method missing')
    if len(feed['ranking']) < 10:
        blockers.append('fewer than ten supported ranking entries')
    if feed['ai'] != 'attempted' or not modeled:
        blockers.append('Gemini output unverified')
    for issue in blockers:
        if prefix: print(f'::error title=MD 2.0 release gate::{issue}')
        else: print('Data gate:', issue)
    return bool(blockers)


if __name__ == '__main__':
    raise SystemExit(main())
