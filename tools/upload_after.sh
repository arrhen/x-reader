#!/bin/bash
# Uploads an IPA once App Store Connect shows build <after> of com.arrhen.xreader (max ~60 min).
# Usage: tools/upload_after.sh <after-build-number> <ipa>
cd "$(dirname "$0")/.."
source ~/.appstoreconnect/xreader.env; KID=$ASC_KEY_ID; ISS=$ASC_ISSUER_ID; AFTER=$1; IPA=$2
for i in $(seq 1 120); do
  T=$(tools/asc_jwt.sh $KID $ISS)
  APP=$(curl -gs -H "Authorization: Bearer $T" "https://api.appstoreconnect.apple.com/v1/apps?filter[bundleId]=com.arrhen.xreader" | python3 -c "import json,sys;d=json.load(sys.stdin).get('data',[]);print(d[0]['id'] if d else '')")
  if [ -n "$APP" ]; then
    n=$(curl -gs -H "Authorization: Bearer $T" "https://api.appstoreconnect.apple.com/v1/builds?filter[app]=$APP&filter[version]=$AFTER" | python3 -c "import json,sys;print(len(json.load(sys.stdin).get('data',[])))")
    [ "$n" -ge 1 ] && { echo "build $AFTER is in App Store Connect"; break; }
  fi
  sleep 30
done
[ "${n:-0}" -ge 1 ] || { echo "TIMEOUT waiting for build $AFTER"; exit 2; }
xcrun altool --upload-app -t ios -f "$IPA" --apiKey $KID --apiIssuer $ISS 2>&1 | tail -15
