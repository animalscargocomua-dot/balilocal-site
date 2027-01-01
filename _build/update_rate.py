"""Fetch today's USD→IDR rate. Run by GitHub Actions daily.
data/site.json usd_rate: rounded to 50, for the "≈ $" figures on the site.
data/exchange.json market_rate: to one rupiah, for the USDT exchange page (skipped when rate_auto is off in /admin)."""
import json, urllib.request
from datetime import datetime, timedelta, timezone
SOURCES = ['https://open.er-api.com/v6/latest/USD', 'https://api.frankfurter.dev/v1/latest?from=USD&to=IDR']
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'site-build'}), timeout=20) as r:
        rate = float(json.load(r)['rates']['IDR'])
    if not 5000 < rate < 50000: raise ValueError(f'odd rate {rate}')
    return rate
def save(path, data, end=''):
    with open(path, 'w') as f: f.write(json.dumps(data, ensure_ascii=False, indent=2) + end)
def main():
    rates = []
    for url in SOURCES:
        try: rates.append(get(url)); print(url, rates[-1])
        except Exception as e: print('rate source failed', url, e)
    if not rates: return
    s = json.load(open('data/site.json'))
    for l in s: s[l]['usd_rate'] = int(round(rates[0] / 50) * 50)
    save('data/site.json', s)
    x = json.load(open('data/exchange.json'))
    if x.get('rate_auto') is False: return print('exchange: rate is set by hand')
    # money depends on this one: when the two sources disagree, keep yesterday's rate
    if len(rates) > 1 and abs(rates[0] / rates[1] - 1) > .03: return print('::warning::exchange: sources disagree, rate kept', rates)
    x['market_rate'] = round(rates[0]); x['rate_date'] = (datetime.now(timezone.utc) + timedelta(hours=8)).strftime('%Y-%m-%d')
    save('data/exchange.json', x, '\n'); print('exchange', x['market_rate'], x['rate_date'])
if __name__ == '__main__': main()
