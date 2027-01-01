# Bespoke Kora Rive Asset (`kora.riv`)

Place your exported Rive character file at `public/kora/kora.riv` (or set `NEXT_PUBLIC_KORA_RIVE_URL`).

## Required State Machine & Inputs (`src/config/kora-rive.ts`)
- **State Machine Name:** `KoraMain`
- **Numeric Inputs:**
  - `baseState` (`0` = idle, `1` = attentive, `2` = thinking, `3` = focused, `4` = waiting, `5` = discreet, `6` = concerned, `7` = celebrating, `8` = resting, `9` = away)
  - `expression` (`0` = neutral, `1` = happy, `2` = curious, `3` = thoughtful, `4` = focused, `5` = surprised, `6` = concerned, `7` = reassuring, `8` = playful)
  - `gesture` (`0` = rest, `1` = wave, `2` = head_tilt, `3` = turn_away, `4` = cover_eyes, `5` = peek, `6` = point, `7` = present, `8` = nod, `9` = stretch, `10` = celebrate, `11` = look_around)
  - `pointerX`, `pointerY` (normalized cursor coordinates)
- **Boolean Inputs:**
  - `isDiscreet` (activates ball-paws cover-eyes privacy pose)
  - `isPeeking` (drops both ball-paws together for the cheeky peek)
