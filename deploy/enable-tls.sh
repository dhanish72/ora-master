#!/usr/bin/env bash
# Issue a Let's Encrypt certificate for ora.insure and switch Django to
# HTTPS-only. Run this ONLY after ora.insure resolves to this server.
#
#   ssh mohan@172.83.83.250 'bash -s' < deploy/enable-tls.sh
set -euo pipefail

DOMAIN="ora.insure"
EMAIL="omniriskadvisory@gmail.com"
ENV_FILE="/var/www/ORA/backend/.env"

echo "==> Checking DNS"
resolved=$(dig +short "$DOMAIN" A | tail -1)
expected=$(curl -s --max-time 10 https://api.ipify.org || echo "")
echo "    $DOMAIN resolves to: ${resolved:-nothing}"
echo "    this server is:      ${expected:-unknown}"
if [ -z "$resolved" ] || { [ -n "$expected" ] && [ "$resolved" != "$expected" ]; }; then
  echo "!!  DNS does not point here yet. Set the A record and wait for propagation."
  exit 1
fi

echo "==> Requesting certificate"
sudo certbot --nginx -d "$DOMAIN" -d "www.$DOMAIN" \
     --non-interactive --agree-tos -m "$EMAIL" --redirect

echo "==> Switching Django to HTTPS-only"
if grep -q '^DJANGO_SECURE_SSL=' "$ENV_FILE"; then
  sudo sed -i 's/^DJANGO_SECURE_SSL=.*/DJANGO_SECURE_SSL=True/' "$ENV_FILE"
else
  echo 'DJANGO_SECURE_SSL=True' | sudo tee -a "$ENV_FILE" >/dev/null
fi

echo "==> Validating and reloading"
sudo nginx -t
sudo systemctl reload nginx
sudo systemctl restart ora-backend

sleep 3
echo "==> Result"
sudo systemctl is-active ora-backend nginx | tr '\n' ' '; echo
cd /var/www/ORA/backend && venv/bin/python manage.py check --deploy 2>&1 | tail -2
curl -s -o /dev/null -w "    https://$DOMAIN -> %{http_code}\n" "https://$DOMAIN/"
echo "==> Certificate renews automatically via the certbot systemd timer."
