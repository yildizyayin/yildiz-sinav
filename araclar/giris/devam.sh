#!/bin/bash
cd /home/claude/wt-giris
python3 /home/claude/tools/giris/ekle.py . fb6 >> /tmp/giris_fb6.log 2>&1 && git add -A && git commit -qm "ANUNEX TV giriş ve çıkışı: fb6" && echo "COMMIT fb6" >> /tmp/giris_durum.log && { git -c http.postBuffer=524288000 push -q origin video/anunex-giris-fb6 >> /tmp/giris_fb6.log 2>&1 && echo "PUSH fb6" >> /tmp/giris_durum.log; }
for pair in "fb7:fb7" "tur5:tur5 td5" "mat6-mat9:mat6 mat9"; do
  name=${pair%%:*}; pref=${pair#*:}
  git fetch -q origin && git checkout -q -B video/anunex-giris-$name origin/main && git clean -fdq
  python3 /home/claude/tools/giris/ekle.py . $pref >> /tmp/giris_$name.log 2>&1 || { echo "HATA $name" >> /tmp/giris_durum.log; continue; }
  git add -A && git commit -qm "ANUNEX TV giriş ve çıkışı: $name" && echo "COMMIT $name" >> /tmp/giris_durum.log
  for i in 1 2; do git -c http.postBuffer=524288000 push -q origin video/anunex-giris-$name >> /tmp/giris_$name.log 2>&1 && { echo "PUSH $name" >> /tmp/giris_durum.log; break; }; sleep 10; done
done
echo BITTI >> /tmp/giris_durum.log
