#!/usr/bin/env bash
set -euo pipefail

RETRIES=${RETRIES:-3}
SLEEP=${SLEEP:-2}

if ! command -v docker >/dev/null 2>&1; then
  echo "docker no está instalado o no está en PATH" >&2
  exit 1
fi

DOCKER_CMD=(docker run --rm --network container:ngrok curlimages/curl:latest curl -s http://localhost:4040/api/tunnels)

for i in $(seq 1 "$RETRIES"); do
  if output="$("${DOCKER_CMD[@]}" 2>&1)"; then
    if command -v jq >/dev/null 2>&1; then
      echo "$output" | jq .
    else
      echo "$output"
    fi
    exit 0
  fi
  echo "Intento $i falló, reintentando en $SLEEP s..." >&2
  sleep "$SLEEP"
done

echo "Todos los intentos fallaron" >&2
exit 1