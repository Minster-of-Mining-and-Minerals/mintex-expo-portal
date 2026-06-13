# TLS certificates for HTTPS (app-ssl.conf)
#
# Required files:
#   fullchain.pem  — certificate + intermediate chain
#   privkey.pem    — private key
#
# After placing certificates:
#   cp ../conf.d/app-ssl.conf.example ../conf.d/app-ssl.conf
#   docker compose restart nginx
#
# Obtain certificates (example with certbot on the host):
#   certbot certonly --standalone -d goldenmonday.addisland.gov.et
#   cp /etc/letsencrypt/live/goldenmonday.addisland.gov.et/fullchain.pem .
#   cp /etc/letsencrypt/live/goldenmonday.addisland.gov.et/privkey.pem .
