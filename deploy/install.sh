#!/usr/bin/env bash
# Prepares a new Ubuntu server: swap and Docker. Running it again changes nothing.
#   bash deploy/install.sh
set -euo pipefail

# Building the website needs more memory than a small server has.
if [ -z "$(swapon --show)" ]; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
fi

sudo apt-get update
sudo DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=a apt-get install -y docker.io docker-compose-v2 docker-buildx
# Also starts Docker after a restart of the machine.
sudo systemctl enable --now docker

sudo docker compose version
echo 'Ready. Next: bash deploy/settings.sh'
