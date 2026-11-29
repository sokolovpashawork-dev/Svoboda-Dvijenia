#!/usr/bin/env bash
# Смена адреса сайта во всех файлах одним действием.
# Использование:  bash .github/tools/set-domain.sh https://example.ru/
# (адрес с https:// и слэшем на конце; основной адрес — один, без www или с www, как решите)
# Сам домен подключается в панели Cloudflare (см. раздел «Свой домен» в .github/README.md).
set -euo pipefail
NEW="${1:-}"
[[ "$NEW" =~ ^https://[a-z0-9.-]+\.[a-z]{2,}/$ ]] || { echo "Укажите адрес вида https://example.ru/"; exit 1; }
cd "$(dirname "$0")/../.."
# Текущий адрес берём из canonical в index.html
OLD="$(grep -o 'rel="canonical" href="[^"]*"' index.html | sed 's/.*href="//;s/"$//')"
[[ -n "$OLD" ]] || { echo "Не нашёл canonical в index.html"; exit 1; }
FILES="index.html diastaz.html osanka.html 404.html robots.txt sitemap.xml"
for f in $FILES; do sed -i "s|${OLD}|${NEW}|g" "$f"; done
echo "Готово: ${OLD} → ${NEW}"
echo "Проверка остатков старого адреса:"
grep -n "${OLD}" $FILES || echo "  старых ссылок не осталось"
