#!/usr/bin/env bash
# Push the current working tree to the server and restart the service.
# Run from the repository root:  ./deploy/redeploy.sh
set -euo pipefail

HOST="mohan@172.83.83.250"
ROOT="/var/www/ORA"

echo "==> Running tests before deploying"
(cd backend && .venv/bin/python manage.py test)

echo "==> Building frontend"
(cd frontend && npm run build)

echo "==> Syncing backend"
# The server's virtualenv is "venv"; ours is ".venv". Both are excluded:
# --delete removes anything on the server that is not in the source tree, so
# omitting the server's name here deletes its interpreter mid-deploy.
rsync -az --delete \
  --exclude '.venv/' --exclude 'venv/' --exclude '__pycache__/' --exclude '*.pyc' \
  --exclude 'db.sqlite3' --exclude 'media/' --exclude 'staticfiles/' --exclude '.env' \
  backend/ "$HOST:$ROOT/backend/"

echo "==> Syncing frontend"
rsync -az --delete frontend/dist/ "$HOST:$ROOT/frontend/dist/"

echo "==> Migrating, collecting static, restarting"
ssh "$HOST" bash -s <<REMOTE
set -e
cd $ROOT/backend
venv/bin/pip install -q -r requirements.txt
venv/bin/python manage.py migrate --noinput
venv/bin/python manage.py collectstatic --noinput >/dev/null
sudo chown -R mohan:www-data $ROOT
sudo chmod -R g+rX $ROOT
sudo chmod 640 $ROOT/backend/.env
sudo chmod -R g+w $ROOT/backend/media $ROOT/backend/staticfiles
# Graceful reload: workers restart one by one, no dropped requests.
sudo systemctl reload ora-backend
sleep 3
sudo systemctl is-active ora-backend
REMOTE

echo "==> Done"
