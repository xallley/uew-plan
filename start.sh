#!/usr/bin/env bash
cd "$(dirname "$0")"
echo "UEW plan -> http://localhost:4000"
( sleep 2; (command -v xdg-open >/dev/null && xdg-open http://localhost:4000) || (command -v open >/dev/null && open http://localhost:4000) ) &
npm run start
