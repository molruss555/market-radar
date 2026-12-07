"""Report public readiness metrics; return failure while release data gates are unmet."""
import json

from update_feed import ROOT, company_universe


def main():
    archive = json.loads((ROOT / 'public/data/news.json').read_text())
    feed = json.loads((ROOT / 'public/data/md2.json').read_text())
    working = sum(source['ok'] for source in feed['sources'])
    quotes = feed['quotes']['count']
    modeled = sum(item.get('quality') == 'ai_unreviewed' for item in archive['items'])
    print(f'Sources: {working}/{len(feed["sources"])}; roster: {len(company_universe())}; quotes: {quotes}/100')
    print(f'Gemini: {feed["ai"]}; available AI drafts: {modeled}; ranked companies: {len(feed["ranking"])}')
    blockers = []
    if not feed['headlines']:
        blockers.append('no validated news')
    if quotes != 100:
        blockers.append('authorized quote coverage below 100 companies')
    if len(feed['ranking']) < 10:
        blockers.append('fewer than ten supported ranking entries')
    if feed['ai'] != 'attempted' or not modeled:
        blockers.append('Gemini output unverified')
    for issue in blockers:
        print('Data gate:', issue)
    return bool(blockers)


if __name__ == '__main__':
    raise SystemExit(main())
