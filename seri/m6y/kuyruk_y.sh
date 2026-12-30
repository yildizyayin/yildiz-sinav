#!/bin/bash
cd /home/claude/seri/m6x
while read key name; do
  [ -f /home/claude/cikti/$name.mp4 ] && continue
  python3 make_y.py $key $name render > /tmp/render_$key.log 2>&1 < /dev/null
done < /home/claude/seri/m6y/kuyruk.txt
echo KUYRUK_BITTI > /tmp/kuyruk_y.done
