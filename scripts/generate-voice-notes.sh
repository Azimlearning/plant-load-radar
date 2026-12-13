#!/bin/sh
# Rebuild the invented voice-note clips (ADR D-43) from the scripts in data/synthetic/voice-notes.json.
# macOS only: uses the built-in Malay voice "Amira". Output is AAC in an .m4a file, as WhatsApp exports.
set -e
cd "$(dirname "$0")/.."
node -e 'const d=require("./data/synthetic/voice-notes.json");for(const n of d.notes)console.log(n.id+"\t"+n.script)' | while IFS="$(printf '\t')" read -r id script; do
  say -v Amira -r 175 -o "data/synthetic/voice-notes/$id.m4a" --file-format=m4af --data-format=aac "$script"
  echo "wrote data/synthetic/voice-notes/$id.m4a"
done
