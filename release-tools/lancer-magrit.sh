#!/usr/bin/env sh
cd "$(dirname "$0")" || exit 1
if command -v python3 >/dev/null 2>&1; then exec python3 serve.py; fi
if command -v node >/dev/null 2>&1; then exec node serve.mjs; fi
printf 'Installez Python 3 ou Node.js pour lancer le serveur local.\n'
