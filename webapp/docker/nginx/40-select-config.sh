#!/bin/sh
set -e

DOMAIN="${DOMAIN:-_}"
ENABLE_HTTPS="${ENABLE_HTTPS:-false}"
CERT="/etc/letsencrypt/live/${DOMAIN}/fullchain.pem"
KEY="/etc/letsencrypt/live/${DOMAIN}/privkey.pem"

mkdir -p /var/www/certbot

select_config() {
    if [ "$ENABLE_HTTPS" = "true" ] && [ -n "$DOMAIN" ] && [ "$DOMAIN" != "_" ] && [ -f "$CERT" ] && [ -f "$KEY" ]; then
        echo "[nginx-entrypoint] HTTPS enabled for ${DOMAIN}"
        cp /etc/nginx/templates-https/https.conf /etc/nginx/conf.d/default.conf
    else
        if [ "$ENABLE_HTTPS" = "true" ] && [ -n "$DOMAIN" ] && [ "$DOMAIN" != "_" ]; then
            echo "[nginx-entrypoint] ENABLE_HTTPS=true but cert not found for ${DOMAIN}, starting HTTP for ACME challenge"
        else
            echo "[nginx-entrypoint] HTTP mode"
        fi
        cp /etc/nginx/templates-https/http.conf /etc/nginx/conf.d/default.conf
    fi
    sed -i "s/__DOMAIN__/${DOMAIN}/g" /etc/nginx/conf.d/default.conf
}

select_config

# Periodic reload for renewed certificates
(
    while :; do
        sleep 6h
        if [ "$ENABLE_HTTPS" = "true" ] && [ -f "$CERT" ]; then
            echo "[nginx-entrypoint] Periodic nginx reload"
            nginx -s reload >/dev/null 2>&1 || true
        fi
    done
) &

exit 0