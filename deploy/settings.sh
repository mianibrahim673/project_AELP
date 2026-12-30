#!/usr/bin/env bash
# Asks for the secret settings and writes them to .env on the server. Nothing you paste is shown.
#   bash deploy/settings.sh
set -euo pipefail
cd "$(dirname "$0")/.."

DATABASE=skillloop-live

stop() {
  echo "$1 Nothing was saved. Run the script again." >&2
  exit 1
}

# ask NAME QUESTION: puts the answer into the variable NAME.
ask() {
  local answer
  read -rsp "$2 (hidden): " answer
  echo
  answer="$(printf '%s' "$answer" | tr -d '[:space:]')"
  [ -n "$answer" ] || stop 'This was empty.'
  [[ $answer != *\'* ]] || stop "This must not contain the character '."
  printf -v "$1" '%s' "$answer"
}

if [ -e .env ]; then
  read -rp 'There are settings already. Write new ones? Type yes: ' again
  [ "$again" = yes ] || exit 0
fi

address="$(curl -4fsS --max-time 10 https://checkip.amazonaws.com)" || stop 'The address of this server is not known.'
domain="${address//./-}.sslip.io"
read -rp "Website name (press Enter for $domain): " chosen
domain="${chosen:-$domain}"
[[ $domain =~ ^[a-zA-Z0-9.-]+$ ]] || stop 'Write only the name, without https://.'

ask uri 'Connection string of Atlas'
[[ $uri =~ ^mongodb(\+srv)?://[^/]+/$DATABASE(\?|$) ]] || stop "The database name must be $DATABASE: ...mongodb.net/$DATABASE?..."
[[ $uri != *[\<\>]* ]] || stop 'Put the real password in place of <password>.'
ask key 'API key of Brevo'
read -rp 'Sender email that you verified in Brevo: ' from
[[ $from =~ ^[^[:space:]\']+@[^[:space:]\']+$ ]] || stop 'This is not an email address.'

# A new secret logs everyone out, so an old one stays.
secret="$(sed -n "s/^JWT_SECRET='\(.*\)'$/\1/p" .env 2>/dev/null || true)"
[ -n "$secret" ] || secret="$(openssl rand -hex 48)"

# Only the owner can read the file. Between single quotes, Docker changes nothing in a value.
umask 077
cat > .env.new <<END
SITE_DOMAIN='$domain'
MONGO_URI='$uri'
JWT_SECRET='$secret'
BREVO_API_KEY='$key'
MAIL_FROM='$from'
MAIL_FROM_NAME='SkillLoop'
END
mv .env.new .env
echo "Saved. The website will be https://$domain"
echo 'Next: bash deploy/update.sh'
