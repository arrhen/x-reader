#!/bin/bash
# Prints a 20-minute App Store Connect API token (ES256), using openssl only.
# Usage: tools/asc_jwt.sh [KEY_ID ISSUER_ID]   (defaults from ~/.appstoreconnect/xreader.env;
# key read from ~/.appstoreconnect/private_keys/AuthKey_<KEY_ID>.p8)
set -euo pipefail
[ -f ~/.appstoreconnect/xreader.env ] && source ~/.appstoreconnect/xreader.env
KID=${1:-$ASC_KEY_ID}; ISS=${2:-$ASC_ISSUER_ID}; KEY=~/.appstoreconnect/private_keys/AuthKey_$KID.p8
b64() { openssl base64 -A | tr '+/' '-_' | tr -d '='; }
now=$(date +%s)
h=$(printf '{"alg":"ES256","kid":"%s","typ":"JWT"}' "$KID" | b64)
p=$(printf '{"iss":"%s","iat":%d,"exp":%d,"aud":"appstoreconnect-v1"}' "$ISS" "$now" $((now+1200)) | b64)
# openssl emits a DER ECDSA signature; JWT needs raw r||s (32 bytes each).
der=$(printf '%s.%s' "$h" "$p" | openssl dgst -sha256 -sign "$KEY" | xxd -p | tr -d '\n')
rs=$(python3 -c '
import sys
d=bytes.fromhex(sys.argv[1]); i=2
def rd(i):
    l=d[i+1]; v=d[i+2:i+2+l]; return v.lstrip(b"\0").rjust(32,b"\0"), i+2+l
r,i=rd(i); s,i=rd(i); sys.stdout.write((r+s).hex())' "$der")
s=$(echo "$rs" | xxd -r -p | b64)
printf '%s.%s.%s\n' "$h" "$p" "$s"
