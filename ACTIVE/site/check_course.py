"""Compare the public order with the same four curriculum files the app reads."""
from pathlib import Path
from html import unescape
import json
import re

site = Path(__file__).parent
content = site.parent / 'pwa_api/content'
page = (site / 'iq-barakah.html').read_text()
start = (site / 'start.html').read_text()
cards = re.findall(r'<div class="sm" data-step="(\d+)"><div class="sm-n">(\d+)</div><span>([^<]+)</span>', page)
titles = []
for level in 'АБВГ':
    for item in json.loads((content / f'{level}.json').read_text()):
        title = re.sub(r'^Шаг\s+\d+\s*—\s*', '', item['title'])
        titles.append(title.split(' (')[0].split(' — ')[0])
assert len(cards) == len(titles) == 30
for step, (key, shown, label) in enumerate(cards, 1):
    assert int(key) == int(shown) == step and unescape(label) == titles[step-1], (step, label)
assert re.findall(r'<h3>([^<]+)</h3>', start)[:6] == titles[:6]
for html in (page, start):
    assert 'Видео и аудиоуроки' not in html
    assert 'после оплаты «Пути»' in html
    assert len(re.findall(r'<link rel="canonical"', html)) == 1
print('PASS Start and Path match all 30 lesson titles and show the payment boundary')
