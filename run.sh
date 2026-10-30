#!/usr/bin/env bash
set -e

echo "========================================================"
echo " Starting RefactorMind AI Development Server"
echo "========================================================"

DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" >/dev/null 2>&1 && pwd )"
cd "$DIR/frontend"
npm run dev
