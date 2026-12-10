# Voice layer (ai-core server)

ai-core feeds an independent voice script (today tgiann-voice, which stands in for pma-voice); voice itself runs there, not in ai-core.

## Decisions

- Settings live in ai-core's panel (owner decision): tabs Voice (`data/voice.json`) and Frequencies (`data/voiceChannels.json`), `schema.ts`. The voice script applies `setConfig` in memory only, so ai-core is the store and sends them on every panel change and every hand-over. The voice script's own `data/settings.json` still decides the keys ai-core does not send.
- Only the keys the panel owns are sent: the voice script merges settings key by key and the phone script sends `signal*` / `jammer*` itself, so a full settings object from ai-core would overwrite the phone's.
- Settings and spans go separately (`setSettings` / `setChannels`), at most once per tick each (an import changes the file once per record): the voice script runs its settings listeners or its frequency re-check only for the half that changed.
- Not in the panel: `backend` (read once when the voice script starts), the signal and jammer keys (phone script), the keybinds (the voice script maps its own keys, so they are not in the Keybinds tab).
- pma-voice's cfg convars (`voice_*`, `convars.ts`) seed the Voice tab on every ai-core start: a set convar replaces a value still at its default and is written into the panel. A value the owner puts back to its default comes back from the cfg line at the next start, until the line is removed. Every settings push overwrites the voice script's own convar reading, so without this a cfg line would silently stop working.
- Hand-over (`handOver`, on the picker's switch: a start of either side): hooks, count reports, every loaded character's info, then settings, then spans. Players go before spans: a span change re-checks every player's frequency access, and a player the voice script has not been told about yet loses a locked frequency for good. The switch handler runs inside the `AdapterPicker` constructor: it works on the adapter it gets, never on `voices`.
- An empty Frequencies tab takes the spans the voice script already runs with (its own file) once, a missing `onDuty` written as on (the voice script's reading), so locked frequencies stay locked when a server moves to ai-core. If the owner empties the tab, the next voice start takes the file's spans again.
- Character info (`name`, every job and gang membership, `dutyJob`) goes on load and on ai-core's job, gang and duty events; null on unload. Frequency access is decided in the voice script from that info.
- Item counts: only the items the voice script made usable (radio, megaphone...) are reported, not every item of an inventory load. An item the inventory does not define counts as null (unknown), so the voice script's item rule does not lock everyone out.
- Hands are free only when lib `hands.free` (cuffed and ai-death's bag) and the medical layer (any death script) both say so.
- The inventory layer cannot unregister a usable item: the voice items' handlers stay after the voice script stops and then do nothing (the item is kept).
- `connection/rules.ts` reads `registry.ts`: a voice script running beside ai-voice is reported and players are refused, so ai-voice must be gone before a server runs tgiann-voice.
