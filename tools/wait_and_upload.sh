#!/bin/bash
# Waits (up to 45 min) for the App Store Connect record for com.arrhen.xreader, then uploads the exported IPA.
cd "$(dirname "$0")/.."
source ~/.appstoreconnect/xreader.env; KID=$ASC_KEY_ID; ISS=$ASC_ISSUER_ID
for i in $(seq 1 90); do
  T=$(tools/asc_jwt.sh $KID $ISS)
  n=$(curl -gs -H "Authorization: Bearer $T" "https://api.appstoreconnect.apple.com/v1/apps?filter[bundleId]=com.arrhen.xreader" | python3 -c "import json,sys;d=json.load(sys.stdin);print(len(d.get('data',[])))")
  if [ "$n" -ge 1 ]; then echo "app record found"; break; fi
  sleep 30
done
[ "$n" -ge 1 ] || { echo "TIMEOUT: no app record"; exit 2; }
xcrun altool --upload-app -t ios -f "build/export-ios/X Reader.ipa" --apiKey $KID --apiIssuer $ISS 2>&1 | tail -15
