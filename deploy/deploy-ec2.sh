#!/usr/bin/env bash
set -euo pipefail

APP_DIR=/opt/peopleboard
IMAGE_TAG=${1:?Provide the image tag}
DOCKERHUB_USERNAME=${2:?Provide the Docker Hub username}

mkdir -p "$APP_DIR"
cd "$APP_DIR"

if [[ ! "$DOCKERHUB_USERNAME" =~ ^[a-z0-9][a-z0-9_-]*$ ]]; then
  echo "Invalid Docker Hub username." >&2
  exit 1
fi
if [[ ! "$IMAGE_TAG" =~ ^[A-Za-z0-9_.-]+$ ]]; then
  echo "Invalid image tag." >&2
  exit 1
fi

if ! command -v docker >/dev/null 2>&1 || ! docker compose version >/dev/null 2>&1; then
  apt-get update
  DEBIAN_FRONTEND=noninteractive apt-get install -y docker.io docker-compose-v2
fi

systemctl enable --now docker
export DOCKERHUB_USERNAME IMAGE_TAG
docker compose --env-file .env -f compose.yaml pull
if ! docker compose --env-file .env -f compose.yaml up -d --remove-orphans --wait --wait-timeout 180; then
  echo "Deployment failed; recent backend logs follow:" >&2
  docker compose --env-file .env -f compose.yaml logs --no-color --tail=100 backend >&2
  exit 1
fi
docker compose --env-file .env -f compose.yaml ps
