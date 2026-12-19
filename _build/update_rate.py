"""Fetch today's USD→IDR rate and store it in data/site.json (usd_rate). Run by GitHub Actions daily."""
import json, urllib.request
def get(url, path):
    with urllib.request.urlopen(url, timeout=20) as r:
        d = json.load(r)
    for k in path: d = d[k]
    return float(d)
rate = None
for url, path in [('https://open.er-api.com/v6/latest/USD', ['rates', 'IDR']), ('https://api.frankfurter.app/latest?from=USD&to=IDR', ['rates', 'IDR'])]:
    try: rate = get(url, path); break
    except Exception as e: print('rate source failed', url, e)
if rate and 5000 < rate < 50000:
    rate = int(round(rate / 50) * 50)
    s = json.load(open('data/site.json'))
    for l in s: s[l]['usd_rate'] = rate
    json.dump(s, open('data/site.json', 'w'), ensure_ascii=False, indent=2)
    print('usd_rate', rate)
