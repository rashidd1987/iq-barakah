"""Keep the standalone Mini App's embedded fallback curriculum in sync with API.
Run with --check in CI; omit it to regenerate only the two JSON constants.
"""
import argparse
import json
from pathlib import Path

root = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser()
parser.add_argument('--check', action='store_true')
args = parser.parse_args()
path = root / 'ACTIVE/miniapp.html'
source = path.read_text()
for name in ('PROGRAM_TASKS', 'PROGRAM_CONTENT'):
    data = {}
    for level in ('А', 'Б', 'В', 'Г'):
        weeks = json.loads((root / f'ACTIVE/pwa_api/content/{level}.json').read_text())
        data[level] = [w['tasks'] if name == 'PROGRAM_TASKS' else {'hadith': w['hadith'], 'text': w['text']} for w in weeks]
    start = source.index('const ' + name + ' = ') + len('const ' + name + ' = ')
    existing, length = json.JSONDecoder().raw_decode(source[start:])
    if args.check:
        if existing != data:
            raise SystemExit(f'{name} differs from canonical API content')
    else:
        source = source[:start] + json.dumps(data, ensure_ascii=False, indent=2) + source[start+length:]
if not args.check:
    path.write_text(source)
print('PASS standalone curriculum matches canonical API content')
