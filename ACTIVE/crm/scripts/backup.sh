#!/bin/sh
set -eu

cd "$(dirname "$0")/.."
mkdir -p backups
python3 manage.py backup
find backups -type f -name 'iqb-crm-*.json' -mtime "+${BACKUP_RETENTION_DAYS:-14}" -delete
