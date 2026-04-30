#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Run this script on day 1 of each month via cron: 0 0 1 * * /path/to/cron_monthly_reset.sh
poetry run python manage.py monthly_reset
