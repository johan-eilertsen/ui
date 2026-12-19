set -euo pipefail

if [[ $(uname -s) != Linux ]]; then
  echo 'The Orca trial requires an isolated Linux runner.' >&2
  exit 1
fi

session=$(mktemp -d)
trap 'rm -rf -- "$session"' EXIT
export ORCA_PROBE_DIR="$session"
export XDG_CONFIG_HOME="$session/config" XDG_DATA_HOME="$session/data" XDG_RUNTIME_DIR="$session/runtime"
export GSETTINGS_BACKEND=memory GDK_BACKEND=x11 LC_ALL=C.UTF-8 LANGUAGE=en
export SPEECHD_ADDRESS="unix_socket:$session/speech.sock"
export ALSA_CONFIG_PATH="$session/alsa.conf"
unset NO_AT_BRIDGE
mkdir -m 700 "$XDG_RUNTIME_DIR" "$XDG_CONFIG_HOME" "$session/speech"
printf 'pcm.null { type null }\n' > "$ALSA_CONFIG_PATH"
cat > "$session/speech/speechd.conf" <<'CONFIG'
AudioOutputMethod "alsa"
AudioALSADevice "null"
AddModule "espeak-ng" "sd_espeak-ng" "/etc/speech-dispatcher/modules/espeak-ng.conf"
DefaultModule espeak-ng
CONFIG

dpkg-query -W orca speech-dispatcher speech-dispatcher-audio-plugins speech-dispatcher-espeak-ng
./node_modules/.bin/playwright --version
xvfb-run -a -s '-screen 0 1280x960x24' dbus-run-session -- bash -seu <<'SESSION'
set -o pipefail
session=$ORCA_PROBE_DIR
speech-dispatcher --run-single --config-dir "$session/speech" --log-dir "$session" \
  --log-level 5 --communication-method unix_socket --socket-path "$session/speech.sock" &
speech_pid=$!
orca_pid=
trap 'kill ${orca_pid:+"$orca_pid"} "$speech_pid" 2>/dev/null || true' EXIT

for ((i = 0; i < 50; i++)); do
  kill -0 "$speech_pid"
  [[ ! -S $session/speech.sock ]] || break
  sleep 0.1
done
test -S "$session/speech.sock"
timeout 5s spd-say --list-output-modules | grep -x espeak-ng
gdbus call --session --timeout 5 --dest org.a11y.Bus --object-path /org/a11y/bus \
  --method org.a11y.Bus.GetAddress > /dev/null

orca --enable=speech &
orca_pid=$!
for ((i = 0; i < 100; i++)); do
  kill -0 "$orca_pid"
  if grep -Eq 'Got audio: eventually [1-9][0-9]* bytes' "$session/speech-dispatcher.log"; then
    node tests/orca/catalog.mjs
    exit
  fi
  sleep 0.1
done
echo 'Speech Dispatcher received no synthesized audio from Orca at startup.' >&2
grep -Fi 'Opening audio failed' "$session/speech-dispatcher.log" | tail -5 >&2 || true
exit 1
SESSION
