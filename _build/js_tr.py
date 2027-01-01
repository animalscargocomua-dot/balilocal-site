"""Texts of the USDT calculator for languages other than Russian and English.
The template (_build/usdt.html) keeps T(russian, english) calls and data-en="..." next to the Russian text. For another language the build
puts that language's text in place of the English one; the key is the English text exactly as written in the template."""
def _skip(s, i):
    """Index just after the JS string literal that starts at s[i]."""
    q = s[i]; i += 1
    while s[i] != q:
        if s[i] == '\\': i += 2; continue
        if q == '`' and s.startswith('${', i):
            i += 2; d = 1
            while d:
                if s[i] in '\'"`': i = _skip(s, i); continue
                d += {'{': 1, '}': -1}.get(s[i], 0); i += 1
            continue
        i += 1
    return i + 1
def calls(s, fn='T('):
    """(start, end) of the second argument of every T('..', '..') whose arguments are string literals."""
    i = 0
    while True:
        i = s.find(fn, i)
        if i < 0: return
        j = i + len(fn)
        if (s[i - 1].isalnum() or s[i - 1] in '_$') or s[j] not in '\'`': i = j; continue
        a = _skip(s, j)
        if s[a] != ',' or s[a + 1] not in '\'`': i = j; continue
        b = _skip(s, a + 1); yield a + 1, b; i = j
def translate(s, table, miss):
    for a, b in reversed(list(calls(s))):
        k = s[a + 1:b - 1]
        if k in table: s = s[:a] + s[a] + table[k] + s[b - 1:]
        else: miss.append(k)
    return s
