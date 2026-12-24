# Futbol jeneriğindeki sabit "4. BÖLÜM · FENER ALAYI" yazısını bölümün kendi başlığıyla değiştirir (owner, 24 Dec 2026).
import sys
for p in sys.argv[1:]:
    s = open(p).read(); a = "txt('4. BÖLÜM · FENER ALAYI', 640, 400, 36,"
    if a in s: s = s.replace(a, "txt(EP_TITLE, 640, 400, 36,"); open(p, 'w').write(s); print('fixed', p)
    else: print('no change', p)
