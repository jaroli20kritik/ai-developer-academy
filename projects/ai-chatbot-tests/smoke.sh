#!/usr/bin/env bash
# End-to-end test against a fake provider.
set -uo pipefail
cd "$(dirname "$0")"
dotnet build FakeOpenAi.cs -v q >/dev/null || exit 1
dotnet build ../ai-chatbot -v q >/dev/null || exit 1
dotnet run --no-build FakeOpenAi.cs >/dev/null 2>&1 & A=$!
(cd ../ai-chatbot && OpenAI__ApiKey=test OpenAI__Model=fake OpenAI__BaseUrl=http://127.0.0.1:5099/v1/ \
  dotnet run --no-build --urls http://127.0.0.1:5098 >/tmp/chatbot.log 2>&1) & B=$!
trap 'kill $A $B 2>/dev/null; pkill -P $A 2>/dev/null; pkill -P $B 2>/dev/null' EXIT
U=http://127.0.0.1:5098; fails=0
for _ in $(seq 40); do curl -sf --noproxy 127.0.0.1 $U/health >/dev/null && break; sleep .5; done
c() { curl -s --noproxy 127.0.0.1 "$@"; }
say() { c -H 'Content-Type: application/json' -d "{\"text\":\"$1\"}" $U/api/conversations/$ID/messages; }
check() { if grep -qF -- "$2" <<<"$3"; then echo "ok   $1"; else echo "FAIL $1: $3"; fails=$((fails+1)); fi; }
ID=$(c -X POST $U/api/conversations | sed 's/.*"id":"\([^"]*\)".*/\1/')
check "streams an answer" "you said hello" "$(say hello)"
check "history reaches the model" "messages=3" "$(say again)"
check "retries a rate limit" "you said busy" "$(say busy)"
check "does not retry exhausted quota" "rejected the request" "$(say quota)"
check "reports a broken stream" "event: error" "$(say break)"
check "failed turns are not saved" "messages=7" "$(say after)"
check "rejects empty text" '"status":400' "$(say '')"
ID=00000000-0000-0000-0000-000000000000
check "unknown conversation is 404" '"status":404' "$(say hi)"
exit $fails
