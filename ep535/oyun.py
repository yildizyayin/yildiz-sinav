# Own game-like bed for Çokgenler Evreni (GeneralUser GS soundfont). All notes ours. 32 s, 120 bpm, C major, gentle.
import sys; sys.path.insert(0, '/home/claude/seri/tools'); import music2 as M
s = M.Song(); s.inst(0, 80); s.inst(1, 38); s.inst(2, 11); s.inst(3, 88); s.inst(M.DR, 0, True)
b = .5; bar = 2.0
prog = [['C3', 'E3', 'G3'], ['A2', 'C3', 'E3'], ['F2', 'A2', 'C3'], ['G2', 'B2', 'D3']]
mel = [['E5', 'G5', 'C6', 'G5', 'A5', 'G5', 'E5', 'D5'], ['C5', 'E5', 'A5', 'E5', 'G5', 'E5', 'C5', 'B4'], ['A4', 'C5', 'F5', 'C5', 'E5', 'D5', 'C5', 'A4'], ['B4', 'D5', 'G5', 'F5', 'E5', 'D5', 'C5', 'D5']]
for i in range(16):
    T = i * bar; ch = prog[i % 4]
    for n in ch: s.n(T, 3, n, bar, 45)
    for k in range(4): s.n(T + k * b, 1, ch[0].replace('3', '2'), b * .8, 80)
    for k in range(8): s.n(T + k * b / 2, 2, mel[i % 4][k], b / 2 * .9, 55 if i < 2 else 62)
    if i >= 2 and i % 4 in (1, 3):
        for k in range(4): s.n(T + k * b, 0, mel[i % 4][k * 2], b * .7, 42)
    for k in range(4): s.n(T + k * b, M.DR, 42, .1, 45); s.n(T + k * b + b / 2, M.DR, 42, .1, 35)
    s.n(T, M.DR, 36, .2, 70); s.n(T + 2 * b, M.DR, 36, .2, 60); s.n(T + b, M.DR, 39, .2, 45); s.n(T + 3 * b, M.DR, 39, .2, 45)
M.save('evren-oyun', M.reverb(s.render(32), .2, 1.4), fade_in=.4, fade_out=1.0, peak=.7)
