"""Guides that complete the language set: every topic exists in all six languages, each text written for its own readers.
Texts: _build/guides_more/<lang>.txt, one block per guide:
@@ group            topic (see GSLUG in build.py)
T: / D: / H: / L:   page title, description, heading, lead
S: name | url       a source of this text only (added to the topic's sources)
## heading, plain line = paragraph (one [link](url) allowed), "- " list, "+ " numbered list, "| a | b" table row, "? question" + "= answer"
"""
import os, re
PUBLISHED = '2027-01-01'
LINK = re.compile(r'^(.*?)\[(.+?)\]\((\S+?)\)(.*)$')
def parse(text, lang):
    out, g, last = [], None, None
    for raw in text.split('\n'):
        s = raw.strip()
        if not s: last = None; continue
        if s.startswith('@@'):
            grp = s[2:].strip()
            g = dict(slug=f'{lang}-more-{grp}', lang=lang, group=grp, alt=None, published=PUBLISHED, body=[]); out.append(g); last = None; continue
        m = re.match(r'^([TDHL]): (.+)$', s)
        if m: g[{'T': 'title', 'D': 'desc', 'H': 'h1', 'L': 'lead'}[m[1]]] = m[2]; continue
        if s.startswith('S: '): g.setdefault('src_more', []).append(tuple(x.strip() for x in s[3:].rsplit('|', 1))); continue
        if s.startswith('? '): g.setdefault('faq', []).append((s[2:], None)); continue
        if s.startswith('= '): g['faq'][-1] = (g['faq'][-1][0], s[2:]); continue
        kind, val = ('h2', s[3:]) if s.startswith('## ') else ('ul', s[2:]) if s.startswith('- ') else ('ol', s[2:]) if s.startswith('+ ') else ('table', [c.strip() for c in s[1:].split('|')]) if s.startswith('|') else ('p', s)
        if kind in ('ul', 'ol', 'table'):
            if last == kind: g['body'][-1][1].append(val)
            else: g['body'].append((kind, [val]))
        elif kind == 'p' and LINK.match(val):
            parts = list(LINK.match(val).groups()); assert '](' not in parts[3], ('one link per paragraph', val)
            g['body'].append(('pa', parts))
        else: g['body'].append((kind, val))
        last = kind
    for g in out:
        miss = [k for k in ('title', 'desc', 'h1', 'lead') if not g.get(k)] + [q for q, a in g.get('faq', []) if not a]
        assert not miss, (lang, g['group'], miss)
    return out
D = os.path.join(os.path.dirname(__file__), 'guides_more')
G = [g for f in sorted(os.listdir(D)) if f.endswith('.txt') for g in parse(open(os.path.join(D, f), encoding='utf-8').read(), f[:-4])]
