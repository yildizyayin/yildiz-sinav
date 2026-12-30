# Türkçe sayı ekleri: 6’nın, 8’er, 6’şar, 6’lı, 12’dir ...
U = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz']; T = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan']
def son(n):
    n = int(n)
    if n == 0: return 'sıfır'
    if n % 10: return U[n % 10]
    if n % 100: return T[(n % 100) // 10]
    if n % 1000: return 'yüz'
    return 'bin'
def _v(w): return [c for c in w if c in 'aeıioöuü'][-1]
def ek(n, kind):
    w = son(n); v = _v(w); end_vowel = w[-1] in 'aeıioöuü'; hard = w[-1] in 'çfhkpsştz'
    i4 = {'a': 'ı', 'ı': 'ı', 'e': 'i', 'i': 'i', 'o': 'u', 'u': 'u', 'ö': 'ü', 'ü': 'ü'}[v]; a2 = 'a' if v in 'aıou' else 'e'
    if kind == 'in': s = ('n' if end_vowel else '') + i4 + 'n'
    if kind == 'er': s = ('ş' if end_vowel else '') + a2 + 'r'
    if kind == 'li': s = 'l' + i4
    if kind == 'dir': s = ('t' if hard else 'd') + i4 + 'r'
    if kind == 'i': s = ('y' if end_vowel else '') + i4
    if kind == 'de': s = ('t' if hard else 'd') + a2
    if kind == 'e': s = ('y' if end_vowel else '') + a2
    return f'{n}’{s}'
if __name__ == '__main__':
    print([ek(x, k) for x, k in [(6, 'in'), (8, 'in'), (4, 'in'), (5, 'in'), (6, 'er'), (7, 'er'), (8, 'er'), (6, 'li'), (8, 'li'), (12, 'dir'), (15, 'dir'), (7, 'dir'), (9, 'dir'), (6, 'dir'), (60, 'dir'), (3, 'dir')]])
