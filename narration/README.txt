Narration kit for A walk through Cirigliano, ElevenLabs version (Jan 1 2027)

1. Save your ElevenLabs API key once (the script asks for it, hidden, and keeps it in
   ~/.config/cirigliano-narration/elevenlabs-key, readable only by you).
2. Sample the oval tower story:
     python3 narrate.py sample --voices Robert --voices-it Robert
   Voices are picked by name from your My Voices (part of the name is enough).
   Add an Italian storyteller to My Voices and list it too: --voices-it Robert,Giovanni
   Run it with no options to get a numbered list of your voices to pick from.
3. The whole walk (about 19,000 of Starter's 30,000 credits):
     python3 narrate.py all --voice Robert --voice-it Robert
   Writes audio/en, audio/it and audio/narration.json. Reruns skip unchanged clips.
Options: --model eleven_v3 for a more dramatic read, --stability 0.35 for more expression.
