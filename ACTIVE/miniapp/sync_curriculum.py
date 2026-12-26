"""Keep the standalone Mini App's free Start curriculum in sync with API.
Run with --check in CI; omit it to regenerate embedded content and canonical client map titles.
"""
import argparse
import json
import re
from pathlib import Path

root = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser()
parser.add_argument('--check', action='store_true')
args = parser.parse_args()
path = root / 'ACTIVE/miniapp.html'
source = path.read_text()
for name in ('PROGRAM_TASKS', 'PROGRAM_CONTENT', 'STEP_TESTS'):
    # Only Start is public. The server filters all season lessons and quizzes.
    weeks = json.loads((root / 'ACTIVE/pwa_api/content/А.json').read_text())
    if name == 'STEP_TESTS':
        quizzes = json.loads((root / 'ACTIVE/pwa_api/content/quiz_А.json').read_text())
        data = {'А': {str(i): quiz for i, quiz in enumerate(quizzes, 1)}}
    elif name == 'PROGRAM_TASKS':
        data = {'А': [w['tasks'] for w in weeks]}
    else:
        data = {'А': [{'hadith': w['hadith'], 'text': w['text']} for w in weeks]}
    start = source.index('const ' + name + ' = ') + len('const ' + name + ' = ')
    existing, length = json.JSONDecoder().raw_decode(source[start:])
    if args.check:
        if existing != data:
            raise SystemExit(f'{name} differs from canonical API content')
    else:
        source = source[:start] + json.dumps(data, ensure_ascii=False, indent=2) + source[start+length:]
# Titles in every client map must describe the same canonical lesson.
titles = [re.sub(r'^Шаг\s+\d+\s*[—–:.-]?\s*', '', w['title'], flags=re.I)
          for level in ('А', 'Б', 'В', 'Г')
          for w in json.loads((root / f'ACTIVE/pwa_api/content/{level}.json').read_text())]
for client_path in (path, root / 'ACTIVE/mobile/src/data/weeks.ts', root / 'ACTIVE/miniapp/src/data/weeks.js'):
    client = source if client_path == path else client_path.read_text()
    match = re.search(r'const WEEKS[^=]*= \[.*?\n\]', client, re.S)
    if not match:
        raise SystemExit(f'WEEKS missing in {client_path}')
    block = match.group()
    # Generated titles are JSON strings; support both original and regenerated maps.
    title_pattern = r"title:\s*(?:'[^']*'|\"(?:[^\"\\]|\\.)*\")"
    entries = list(re.finditer(title_pattern, block))
    if len(entries) != len(titles):
        raise SystemExit(f'Expected {len(titles)} titles in {client_path}')
    replacement = iter(titles)
    updated = re.sub(title_pattern, lambda m: 'title: ' + json.dumps(next(replacement), ensure_ascii=False), block)
    if args.check and updated != block:
        raise SystemExit(f'WEEKS titles differ from canonical API content: {client_path}')
    if not args.check:
        client_path.write_text(client[:match.start()] + updated + client[match.end():])
print('PASS standalone curriculum matches canonical API content')
