"""Read-only production Push checks. Never include subscription details in output."""
import json
import os
import re
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener

ORIGIN = 'https://market-radar-6tn.pages.dev'


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def request(path, post=False, token=None):
    headers = {'Accept': 'application/json', 'User-Agent': 'MarketRadar/2.0 (production-push-verification)', 'Cache-Control': 'no-cache'}
    if token:
        headers['Authorization'] = 'Bearer ' + token
    if post:
        headers['Content-Type'] = 'application/json'
    req = Request(ORIGIN + path, data=b'{}' if post else None, headers=headers)
    with build_opener(NoRedirect()).open(req, timeout=15) as response:
        return json.loads(response.read(250_001))


def main():
    stage = 'public configuration'
    try:
        config = request('/api/push-config')
        if config.get('enabled') is not True:
            print('::error::Production Push pilot disabled')
            return 1
        stage = 'anonymous authorization check'
        try:
            request('/api/list', post=True)
        except HTTPError as exc:
            if exc.code != 401:
                raise
        else:
            print('::error::Admin endpoint responded without authorization')
            return 1
        token = os.getenv('PUSH_ADMIN_TOKEN', '').strip()
        if not token:
            print('::error::Server-side Push admin credential unavailable')
            return 1
        stage = 'authenticated D1 read'
        result = request('/api/list', post=True, token=token)
        if not isinstance(result.get('items'), list):
            print('::error::Unexpected subscription list shape')
            return 1
        print('::notice title=Push read-only check::Pilot and protected D1 list reachable. No Push sent.')
        return 0
    except (URLError, ValueError, TimeoutError) as exc:
        print(f'::error::Production Push read-only check failed at {stage}: {type(exc).__name__} {getattr(exc, "code", "")}')
        if isinstance(exc, HTTPError):
            # Report only allowlisted response metadata; never log bodies, cookies,
            # authorization headers, redirect URLs or subscription details.
            for name in ('Server', 'CF-Ray', 'CF-Mitigated', 'Content-Type'):
                value = exc.headers.get(name, '') if exc.headers else ''
                if value and re.fullmatch(r'[A-Za-z0-9 ./;=_-]{1,150}', value):
                    print(f'Response {name}: {value}')
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
