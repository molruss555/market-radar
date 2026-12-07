"""Build the public MD 2.0 feed from official collector records and entitled data."""
import argparse
import datetime as dt
import json
import math
import os
import re
from collections import defaultdict
from pathlib import Path
from urllib.request import HTTPRedirectHandler, Request, build_opener

from update_feed import ROOT, UTC, iso, parse_date, safe_url, review_digest, company_universe, current_analysis, substantive_priority

MAX_QUOTE_AGE = dt.timedelta(days=5)
CATEGORY = {
    'central_banks': 'economy', 'companies': 'industry', 'executives': 'industry',
    'nature': 'world', 'agriculture': 'staples', 'logistics': 'industry',
    'technology': 'tech', 'geopolitics': 'politics',
}
COUNTRY = {
    'fed':'US','bls':'US','blscal':'US','eia':'US','usda':'US','sec':'US','bea':'US',
    'apple_newsroom':'US','uktrade':'GB','ukpm':'GB','uktransport':'GB','ukscience':'GB',
}
EDGAR = {
    '0000320193':'AAPL','0000789019':'MSFT','0001045810':'NVDA',
    '0001018724':'AMZN','0001652044':'GOOGL','0001318605':'TSLA',
}


def number(value):
    return type(value) in (int, float) and math.isfinite(value)


def normalize_quote(row, now):
    if not isinstance(row, dict):
        return None
    timestamp = parse_date(row.get('asOf'))
    required = ('price', 'previousClose', 'volume')
    if not timestamp or not now - MAX_QUOTE_AGE <= timestamp <= now:
        return None
    if not all(number(row.get(field)) for field in required):
        return None
    if min(row['price'], row['previousClose']) <= 0 or row['volume'] < 0:
        return None
    average = row.get('averageVolume')
    delay = row.get('delayMinutes')
    return {
        'price': row['price'], 'change': (row['price'] / row['previousClose'] - 1) * 100,
        'volume': row['volume'], 'asOf': iso(timestamp),
        'averageVolume': average if number(average) and average > 0 else None,
        'delayMinutes': delay if type(delay) is int and delay >= 0 else None,
    }


def event_copy(row, lang):
    approved = row.get('translations', {}).get(lang, {}) if row.get('reviewed') or row.get('quality')=='ai_unreviewed' else {}
    title = approved.get('title') or row['title'].get(lang) or row['title']['en']
    summary = approved.get('summary') or row['summary'].get(lang) or row['summary'].get('en', '')
    if not summary:
        facts = row.get('reviewedFacts') or row.get('facts', [])
        excerpts = []
        for fact in facts[:2]:
            value = fact['value']
            if isinstance(value, dict):
                value = value.get(lang) or value.get('en')
            label = fact['label'].get(lang) or fact['label'].get('en')
            if label and value:
                excerpts.append(f'{label}: {value}')
        summary = ' · '.join(excerpts)
    return [title, summary]


def verified_impacts(row, review, tickers):
    if not isinstance(review, dict) or review.get('digest') != review_digest(row):
        return []
    result = []
    for candidate in review.get('impacts', []):
        if not isinstance(candidate, dict):
            continue
        ticker = candidate.get('ticker')
        sign = candidate.get('sign')
        evidence = candidate.get('evidence')
        if (ticker in tickers and sign in ('+', '−') and isinstance(evidence, str)
                and evidence.strip() and all(item['ticker'] != ticker for item in result)):
            result.append({'ticker': ticker, 'sign': sign})
    return result[:2]


def build(raw, provider, reviews, now, tickers):
    news, seen = [], set()
    for row in raw.get('items', []):
        status = row.get('status')
        if row.get('demo') or status not in {'published','occurred','scheduled','rescheduled'}:
            continue
        link = row['url']
        if not safe_url(link):
            continue
        timestamp = parse_date(row.get('publishedAt'))
        period = row.get('observationPeriod')
        upcoming = status in {'scheduled','rescheduled'}
        date = row.get('eventDate') or (timestamp.date().isoformat() if timestamp else None)
        anchor = row.get('eventDate') if upcoming else timestamp.date().isoformat() if timestamp else date
        try:
            day = dt.date.fromisoformat(anchor or '')
        except ValueError:
            if not isinstance(period, str) or not re.fullmatch(r'\d{4}-(0[1-9]|1[0-2])', period):
                continue
            day = dt.date.fromisoformat(period + '-01')
        age = (now.date() - day).days
        if upcoming and not -180 <= age <= 0 or not upcoming and not -1 <= age <= 14:
            continue
        if timestamp and timestamp > now + dt.timedelta(minutes=10):
            continue
        identity = (link, re.sub(r'\W+', '', row['title']['en'].casefold()), period or date)
        if identity in seen:
            continue
        seen.add(identity)
        review = reviews.get(row['id']) or {}
        if not isinstance(review, dict):
            review = {}
        impacts = verified_impacts(row, review, tickers)
        analysis = current_analysis(row)
        editorial = review.get('digest') == review_digest(row) and 'impacts' in review
        automatic = False
        if not editorial and analysis:
            impacts = [{'ticker': c['ticker'], 'sign': c['sign']} for c in analysis['impacts']
                       if c['ticker'] in tickers and c['sign'] in ('+', '−')][:2]
            automatic = bool(impacts)
        associated = {item['ticker'] for item in impacts}
        if row.get('ticker') in tickers:
            associated.add(row['ticker'])
        source_id = row['sourceId']
        if source_id.startswith('sec_'):
            ticker = row.get('ticker') or EDGAR.get(source_id[4:])
            if ticker in tickers:
                associated.add(ticker)
        effective = (row.get('aiCategory') if row.get('reviewed') else None) or row['category']
        priority = (row.get('aiPriority') if row.get('reviewed') else None) or (analysis['importance'] if analysis else None) or row['priority']
        if not impacts and substantive_priority(row)<=1 and not upcoming:
            priority=min(priority,2)
        category = CATEGORY.get(effective, effective)
        if row.get('ticker') in tickers and effective in {'companies','executives'}:
            category = tickers[row['ticker']]
        news.append({
            'id': row['id'], 'category': category, 'country': COUNTRY.get(source_id, 'US' if source_id.startswith('sec_') else None),
            'source': row['source'], 'url': link, 'upcoming': upcoming, 'date': date,
            'time': row.get('eventTime') or (timestamp.strftime('%H:%M') if timestamp and date == timestamp.date().isoformat() and not row.get('eventDate') else None),
            'zone': row.get('eventZone') or ('UTC' if not row.get('eventDate') or not row.get('eventTime') else None),
            'period': period, 'impacts': impacts, 'impactMethod': 'gemini' if automatic else 'editor' if impacts else None, 'autoTranslated': bool(row.get('translations') and not row.get('reviewed')), 'associated': sorted(associated), 'priority': priority,
            'copy': [event_copy(row, lang) for lang in ('ru','en','es')],
            'when': day.isoformat(), 'age': max(0, age),
            'alertEligible': not upcoming and priority == 5 and review.get('urgent') is True
                             and review.get('digest') == review_digest(row),
        })
    news.sort(key=lambda event: (-(event['priority']+ (2 if event['impacts'] else 0)), -bool(event['impacts']), abs((now.date() - dt.date.fromisoformat(event['when'])).days), event['id']))
    by_company = defaultdict(list)
    for event in news:
        if event['upcoming']:
            continue
        for ticker in event['associated']:
            by_company[ticker].append(event)
    rows = provider.get('quotes') or {}
    if not isinstance(rows, dict):
        rows = {}
    quote_source = provider.get('source')
    entitled = isinstance(quote_source, str) and bool(quote_source.strip()) and provider.get('displayAuthorized') is True
    quotes = {ticker: quote for ticker in tickers if entitled
              and (quote := normalize_quote(rows.get(ticker), now))}
    ranked = []
    for ticker, events in by_company.items():
        # Importance outweighs one day of freshness; the newest story breaks ties.
        event = min(events, key=lambda item: (
            -(3 * item['priority'] + max(0, 3 - item['age'])), item['age'], item['id'],
        ))
        priority_score = 3 * event['priority'] + max(0, 3 - event['age'])
        ranked.append((priority_score, event['age'], ticker, {
            'ticker': ticker, 'eventId': event['id'], **quotes.get(ticker, {}),
        }))
    ranked.sort(key=lambda item: (-item[0], item[1], item[2]))
    ranking = [row for _, _, _, row in ranked[:10]]
    displayed = news[:50]
    ids = {event['id'] for event in displayed}
    supporting = {row['eventId'] for row in ranking}
    display_ids = ids | supporting | {event['id'] for event in news if event['associated']}
    return {
        'version': 2, 'generatedAt': raw.get('generatedAt'), 'news': [event for event in news if event['id'] in display_ids],
        'headlines': [event['id'] for event in displayed], 'ranking': ranking, 'rankingMethod': 'news',
        'sources': raw.get('sources', []), 'ai': raw.get('ai', 'unknown'),
        'quotes': {'count': len(quotes), 'source': quote_source if entitled else None},
    }


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def fetch_quote_feed():
    url = os.getenv('MD2_QUOTE_FEED_URL', '').strip()
    token = os.getenv('MD2_QUOTE_FEED_TOKEN', '').strip()
    if not url or not safe_url(url):
        return {}
    headers = {'Accept': 'application/json'}
    if token:
        headers['Authorization'] = 'Bearer ' + token
    try:
        with build_opener(NoRedirect()).open(Request(url, headers=headers), timeout=20) as response:
            data = response.read(1_000_001)
        if len(data) > 1_000_000:
            raise ValueError('Response exceeds size limit')
        result = json.loads(data)
        return result if isinstance(result, dict) else {}
    except (OSError, ValueError) as exc:
        print('Quote feed unavailable:', type(exc).__name__, getattr(exc, 'code', ''))
        return {}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--input', type=Path, default=ROOT / 'public/data/news.json')
    parser.add_argument('--quotes', type=Path)
    parser.add_argument('--output', type=Path, default=ROOT / 'public/data/md2.json')
    args = parser.parse_args()
    feed = build(json.loads(args.input.read_text()), json.loads(args.quotes.read_text()) if args.quotes else fetch_quote_feed(),
                 json.loads((ROOT / 'scripts/reviews.json').read_text()), dt.datetime.now(UTC), company_universe())
    previous = json.loads(args.output.read_text()) if args.output.exists() else {}
    known = {event['id'] for event in previous.get('news', [])}
    current = set(feed['headlines'])
    additions = [event for event in feed['news'] if event['id'] in current and event['id'] not in known
                 and not event['upcoming'] and event['age'] <= 1]
    feed['notifications'] = {
        'new': len(additions) if known else 0,
        'urgent': any(event['alertEligible'] for event in additions) if known else False,
    }
    temporary = args.output.with_suffix('.tmp')
    temporary.write_text(json.dumps(feed, ensure_ascii=False, separators=(',', ':')) + '\n')
    temporary.replace(args.output)
    print(f"MD 2.0: {len(feed['headlines'])} stories; {feed['quotes']['count']} quotes; {len(feed['ranking'])} ranked")


if __name__ == '__main__':
    main()
