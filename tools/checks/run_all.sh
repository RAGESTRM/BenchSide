#!/bin/bash
# every regression script, two at a time; prints only what failed
cd /home/claude/tap; mkdir -p /tmp/reg; rm -f /tmp/reg/*
echo "$@" | tr ' ' '\n' | xargs -P2 -I{} sh -c 'timeout 280 python3 {}.py > /tmp/reg/{}.txt 2>&1; echo $? > /tmp/reg/{}.rc'
for f in /tmp/reg/*.txt; do n=$(basename $f .txt); p=$(grep -c '^PASS\|^ok' $f); x=$(grep -c 'FAIL' $f); echo "$n rc=$(cat /tmp/reg/$n.rc) pass=$p fail=$x | $(tail -1 $f | cut -c1-150)"; grep 'FAIL\|Traceback' $f | head -4 | cut -c1-240; done
