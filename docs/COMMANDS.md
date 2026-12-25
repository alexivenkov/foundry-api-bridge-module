# Supported commands

189 wire commands in Foundry API Bridge 8.18.0. Names are what the server sends over the wire; MCP tools and REST routes map onto them. The list is taken from the handlers registered in `src/main.ts`.

Each command runs in the GM's browser session with GM permissions. Access follows the Patreon tier of the key (see [Tiers](../README.md#tiers) in the README).

## Wire protocol

```typescript
// Command (server → Foundry)
{ id: string, type: string, params: object }

// Response (Foundry → server)
{ id: string, success: boolean, data?: object, error?: string }
```

## Dice, rolls & chat

`roll-dice` (up to 1000 dice per formula), `roll-ability`, `roll-skill`, `roll-save`, `roll-attack`, `roll-damage`, `roll-perception`, `send-chat-message`, `get-chat-messages`, `update-chat-message`, `delete-chat-message`, `clear-chat`, `export-chat`

The bare roll commands are legacy aliases of the `dnd5e/*` commands below and require the D&D 5e system.

## Actors

`get-actors`, `get-actor`, `filter-actors`, `create-actor`, `create-actor-from-compendium`, `update-actor`, `delete-actor`, `apply-damage`, `apply-healing`

`update-actor` takes `tokenId` (plus optional `sceneId`) instead of `actorId` to change one token's actor: the synthetic actor of an unlinked token, so five goblins sharing an actor can be hurt one at a time. `apply-damage` and `apply-healing` are aliases of `dnd5e/apply-damage` and `dnd5e/apply-healing` (see D&D 5e below).

## Items & inventory

`get-items`, `get-item`, `filter-items`, `create-item`, `create-item-from-compendium`, `update-item`, `delete-item`, `get-actor-items`, `add-item-to-actor`, `add-item-from-compendium`, `update-actor-item`, `delete-actor-item`, `use-item`, `activate-item`

`use-item` and `activate-item` are legacy aliases of `dnd5e/use-item` and `dnd5e/activate-item`.

## Active effects & status conditions

`get-actor-effects`, `add-actor-effect`, `update-actor-effect`, `remove-actor-effect`, `toggle-actor-status`

All five accept `tokenId` (plus optional `sceneId`) instead of `actorId`, so a condition lands on one unlinked token rather than on every copy of the actor.

## Combat

`create-combat`, `delete-combat`, `start-combat`, `end-combat`, `next-turn`, `previous-turn`, `set-turn`, `add-combatant`, `remove-combatant`, `update-combatant`, `roll-initiative`, `roll-all-initiative`, `set-initiative`, `get-combat-state`, `get-combat-turn-context`, `set-combatant-defeated`, `toggle-combatant-visibility`

## Tokens

`create-token`, `delete-token`, `move-token`, `update-token`, `get-token`, `get-token-by-actor`, `get-scene-tokens`, `get-tokens-in-range`, `set-token-target`, `clear-targets`

`move-token` uses A* pathfinding with collision detection: tokens walk around walls and obstacles instead of teleporting, and can open doors along the way.

Token results carry `actorLink` (whether the token shares its actor's data or is an independent copy); `create-token` and `update-token` accept `actorLink`. `get-scene-tokens` adds `warning: "unlinked_character_token"` to a player character placed as an unlinked copy.

## Scenes, walls, doors & notes

`get-scene`, `get-scenes-list`, `activate-scene`, `view-scene`, `capture-scene`, `create-scene`, `update-scene`, `delete-scene`, `clone-scene`, `get-walls`, `create-wall`, `update-wall`, `delete-wall`, `set-door-state`, `get-notes`, `create-note`, `update-note`, `delete-note`

`get-scene` and `capture-scene` can return a screenshot of the scene as a base64 WebP image with a coordinate grid overlay for spatial reasoning.

## Journals

`get-journals`, `get-journal`, `create-journal`, `update-journal`, `delete-journal`, `show-journal`, `create-journal-page`, `update-journal-page`, `delete-journal-page`

`get-journals` accepts `light: true` for an index without page text (fast on large worlds); the server uses it for lists and search.

## Folders

`get-folders`, `get-folder`, `create-folder`, `update-folder`, `delete-folder`

## Roll tables

`list-roll-tables`, `get-roll-table`, `create-roll-table`, `update-roll-table`, `delete-roll-table`, `roll-on-table`, `reset-table`

## Macros

`get-macros`, `get-macro`, `create-macro`, `update-macro`, `delete-macro`, `execute-macro`

Script macros require **Allow Script Macros** in the module settings; it is off by default.

`execute-macro` takes `macroId`, optional `actorId` / `tokenId` (the token must be on the active scene) and, since 8.18.0, optional `args`: any JSON object. A script macro reads it as the variable `args` and as `scope.args`. The keys of `args` are not spread into the macro's own variables, so the one reserved name cannot collide with `speaker`, `actor`, `token`, `character` or `scope`; without `args` the macro sees exactly the scope 8.17 sent. A chat macro accepts `args` and ignores it, as the core ignores the scope for chat macros. Anything but a JSON object (`null`, an array, a string, a number) fails with `args must be a JSON object` before the macro runs.

Since 8.18.0 the result also carries the macro's `return` value as `result`, made JSON-safe: `undefined`, functions and symbols are dropped (absent at the root, omitted from objects, `null` inside arrays), `NaN` / `±Infinity` become `null`, bigints their decimal string, `Date` its ISO string, `Error` `{ name, message }`; a Foundry Document (anything with a string `documentName` and `uuid`) is reduced to `{ documentName, id, uuid, name }` and never expanded; `Map` / `Collection` / `Set` become arrays of their values; any other object with `toJSON()` (a `Roll`) uses it; a value already on the current path becomes `"[Circular]"` and nesting deeper than 32 levels `"[MaxDepth]"`. When the serialized JSON exceeds 256 KB (262 144 UTF-8 bytes) `result` is absent and the result carries `resultTruncated: true` and `resultBytes` instead; the macro author sees the size and trims the return value. A macro that returns nothing gets no `result` key. A chat macro's result is the created message's reference (`{ documentName: 'ChatMessage', id, uuid }`) or absent.

Before a script macro runs, the module compiles its text without executing it and answers `Macro "<name>" has a syntax error: <message>`. A runtime error inside the macro answers `Macro "<name>" failed: <message>`. The checks run in this order: macro exists → script permission → `args` shape → syntax → `actorId` / `tokenId` → execution, so a bad call never half-executes.

A macro that waits for a dialog or a long-running promise does not answer in time for the API: the platform waits 30 s and reports a timeout while the macro keeps running in Foundry. Return from the macro instead of waiting on the user.

Verified against the installed Foundry 13.351 and 14.368 (v11 / v12 are not installed here). Deviation from the 8.18.0 spec, which does not change the wire contract: in both cores the `AsyncFunction` constructor runs outside the core's try/catch, so a syntax error already reaches the caller as a synchronous throw with the raw engine message; the module's pre-check runs first on every core so the error text is the same everywhere. In both cores `event` is not a fixed parameter of the generated function either; it reaches the macro through the scope like any other key.

## Playlists & sounds

`get-playlists`, `get-playlist`, `play-playlist`, `stop-playlist`, `play-sound-in-playlist`, `stop-sound-in-playlist`, `play-sound-once`, `add-sound-to-playlist`

## Compendiums

`get-compendiums`, `get-compendium`, `get-compendium-index`, `get-compendium-document`, `search-compendium`, `search-compendiums`, `search-compendium-pages`, `import-from-compendium`, `resolve-uuid`

`get-compendium` accepts optional `types` and `ids` for server-side selection. `search-compendium-pages` is a full-text search over journal pack pages and returns snippets with page UUIDs.

## World, time & UI

`get-world-info`, `get-world-time`, `advance-time`, `set-world-time`, `pause-game`, `resume-game`, `get-pause-state`, `notify`, `pan-canvas`, `ping-location`

## D&D 5e

Require the `dnd5e` system in the world.

`dnd5e/roll-ability`, `dnd5e/roll-skill`, `dnd5e/roll-save`, `dnd5e/roll-attack`, `dnd5e/roll-damage`, `dnd5e/roll-perception`, `dnd5e/use-item`, `dnd5e/activate-item`, `dnd5e/apply-damage`, `dnd5e/apply-healing`, `dnd5e/filter-compendium-actors`, `dnd5e/filter-compendium-items`

`dnd5e/roll-ability`, `dnd5e/roll-skill`, `dnd5e/roll-save` and `dnd5e/roll-perception` take `actorId`, the `ability` or `skill` key, optional `showInChat` and, since 8.13.0, optional `advantage` / `disadvantage` booleans that roll `2d20kh` / `2d20kl` instead of `1d20`. Both flags at once are a validation error: `Cannot have both advantage and disadvantage`. `dnd5e/roll-attack` takes the same two flags; `dnd5e/roll-damage` takes `critical`.

`dnd5e/roll-attack` with `advantage` / `disadvantage` also hands the flags to Midi-QOL (`midiOptions` and its `workflowOptions`), which otherwise rebuilds them from its own tracker. d20 results report `mode` (`advantage` / `normal` / `disadvantage`, what the system applied) and `kept` (the d20 that stayed).

`dnd5e/activate-item` (since 8.14.0) skips every dialog and auto-rolls by default (`fastForward: true`) and takes `attackMode`, `ammunition` (item id or `false`), `consume: { spellSlot?, itemUses?, ammunition? }`, `attackerTokenId` (act as one token of the actor), one-off `advantage` / `disadvantage` / `attackBonus` / `damageBonus` / `targetAcBonus` (Midi-QOL only) for this use alone. The result has `status`: `completed`, `awaiting_user_dialog` (a dialog opened on the GM's client and the use waits for a click; `dialog` names it: `attack-roll`, `consume`, `damage`, `other`), `workflow_timeout` (Midi-QOL did not finish within 25 s) or `workflow_aborted` (Midi-QOL deleted the card). `appliedDamage` / `appliedHealing` list HP before and after per token, from Midi-QOL's damage list or from the healing the module applies itself without Midi-QOL. A consumable destroyed by its last use stays at quantity 0 until the rolls are over, then is deleted.

`dnd5e/use-item` on a self-targeted heal activity (Second Wind) runs through the same pipeline: the healing roll is made and applied, or the answer carries `warning: "no_roll_performed"`.

`dnd5e/apply-damage` `{ actorId | tokenId, sceneId?, amount, type? }` and `dnd5e/apply-healing` `{ actorId | tokenId, sceneId?, amount }` go through `Actor5e#applyDamage`: temp HP absorbs damage first and resistances apply when a damage type is given. Both answer `{ actorId, tokenId?, hpBefore, hpAfter, tempBefore, tempAfter, maxHp }`.

`dnd5e/filter-compendium-actors` and `dnd5e/filter-compendium-items` search packs by D&D 5e fields (challenge rating, type, spell level, rarity, …); results carry `packId` and `uuid`.

## Pathfinder 2e

Require the `pf2e` system in the world.

`pf2e/roll-skill`, `pf2e/roll-save`, `pf2e/roll-perception`, `pf2e/list-strikes`, `pf2e/roll-strike`, `pf2e/roll-strike-damage`, `pf2e/cast-spell`, `pf2e/use-consumable`, `pf2e/post-item`, `pf2e/get-conditions`, `pf2e/set-condition`, `pf2e/increase-condition`, `pf2e/decrease-condition`, `pf2e/remove-condition`, `pf2e/filter-compendium-actors`, `pf2e/filter-compendium-items`

`pf2e/filter-compendium-actors` and `pf2e/filter-compendium-items` search packs by Pathfinder 2e fields (level, traits, rarity, …); entries carry `level`, `packId` and `uuid`.

## Savage Worlds Adventure Edition

Require the `swade` system in the world (verified against swade 6.0.4 on Foundry v14).

`swade/roll-attribute`, `swade/roll-skill`, `swade/roll-attack`, `swade/roll-damage`, `swade/apply-damage`, `swade/soak`, `swade/bennies`, `swade/set-status`, `swade/get-actor-summary`, `swade/get-action-cards`

Every actor-bound command takes `actorId` or `tokenId` (+ optional `sceneId`). `swade/roll-attribute` `{ attribute, modifier?, modifierLabel?, targetNumber? (4), ignoreWounds?, showInChat? }` and `swade/roll-skill` `{ skill (item id or name), unskilled?, … }` answer the trait roll: `total`, `dice` (every die with explosions, `wild`, `kept`), `modifiers`, `modifierTotal`, `targetNumber`, `successes` (−1 critical failure, 0 failure, 1 success, 2+ raises), `outcome`, `raises`, `isCriticalFailure`, `wildDie`, plus the neutral `isCritical` / `isFumble` and `messageId` when `showInChat` posted the system's card.

`swade/roll-attack` `{ itemId (weapon), targetTokenId?, targetNumber?, modifier?, modifierLabel?, showInChat? }` rolls the weapon's skill (`actions.trait`, unskilled when missing) with the system's default attack modifiers for the GM's current targets, uses a melee target's Parry as the target number and adds `weapon`, `target?` and `hit`. `swade/roll-damage` `{ itemId, raise?, modifier?, modifierLabel?, ap?, targetTokenId?, showInChat? }` rolls `item.rollDamage`; `raise` adds the weapon's bonus die, `targetTokenId` fills `versusTarget` with the Toughness rule's verdict without applying it. No ammo is consumed.

`swade/apply-damage` `{ damage, ap? (0), isHeavyWeapon?, apply? (true) }` applies the Toughness rule (AP vs armor, Shaken, Wounds per raise, double Shaken unless Hardy, Wound Cap, Incapacitated past the maximum, vehicles never Shaken) and answers the preview (`toughness`, `armor`, `apApplied`, `effectiveToughness`, `excess`, `outcome`, `woundsInflicted`, `doubleShaken`, `wouldIncapacitate`) with `shakenBefore/After`, `woundsBefore/After/Max`, `incapacitated` and `canSoak`. `swade/soak` `{ wounds, spendBenny? (true), modifier?, clearIncapacitated?, showInChat? }` spends a benny, rolls Vigor with the soak bonus and answers `roll`, `woundsSoaked`, `woundsRemaining`, `woundsAfter`, `bennySpent`, `benniesLeft`, `shakenRemoved`; only Wild Cards can soak.

`swade/bennies` `{ actorId | tokenId | gm: true, action: spend | give | refresh }` answers `{ owner, before, after, max? }`. `swade/set-status` `{ status (one of the 32 ids), active, overlay? }` answers all active status ids. `swade/get-actor-summary` answers the normalized sheet (attributes, skills, derived stats, bennies, wounds and fatigue with penalties, power points, statuses, conviction, rank, initiative edges, weapons, powers; `vehicle` for vehicles). `swade/get-action-cards` `{ combatId? }` lists the dealt cards (`cardValue`, `suitValue`, `cardString`, `hasJoker`, `roundHeld`, `turnLost`, `isGroupLeader`, `isDefeated`); `roll-initiative` draws cards in a SWADE world.

## Call of Cthulhu 7e

Require the `CoC7` system in the world (verified against CoC7 8.16 on Foundry 12–14; the system id is `CoC7`, the wire prefix is lowercase `coc7/`).

`coc7/roll-skill`, `coc7/roll-characteristic`, `coc7/roll-attribute`, `coc7/roll-attack`, `coc7/roll-damage`, `coc7/apply-damage`, `coc7/sanity-check`, `coc7/bout-of-madness`, `coc7/luck`, `coc7/set-condition`, `coc7/get-actor-summary`

Every actor-bound command takes `actorId` or `tokenId` (+ optional `sceneId`). The three checks share `{ difficulty? (world default), bonusDice? (0–2), penaltyDice? (0–2, exclusive with bonus), flatDiceModifier?, flatThresholdModifier?, blind?, showInChat? }`. `coc7/roll-skill` `{ skill (item id, a name such as `Fighting (Brawl)`, or a CoC ID such as `i.skill.dodge`) }`, `coc7/roll-characteristic` `{ characteristic: str | con | siz | dex | app | int | pow | edu | idea | know }` and `coc7/roll-attribute` `{ attribute: luck | sanity }` answer the check: `threshold`, the effective `difficulty`, `thresholds` (the regular / hard / extreme upper bounds and `fumbleFrom`), `dice` (every tens die with the kept one, the unit, the bonus / penalty counts), `total`, `successLevel` (−99 fumble … 4 critical), `outcome`, `isSuccess` (null at unknown difficulty), `isCritical` / `isFumble`, `luckRequired` per level, `canPush`, `markedForDevelopment` (the system's development tick on a rolled success when `xpEnabled`), and `messageId` when `showInChat` posted a card. The system does not export its check classes, so the module rolls the d10s through Foundry and resolves them with a port of `CoC7DicePool`; the card is the module's own (plain HTML with the dice attached, whispered to GMs when `blind`), not the system's.

`coc7/roll-attack` `{ itemId (weapon id or name), alternativeSkill?, …check options }` rolls the weapon's main or alternative skill and adds `weapon` (skill, ranged, malfunction, impaling, damage formulas per band with the damage bonus applied), `isMalfunction` and `impale`. `coc7/roll-damage` `{ itemId, range? (normal), successLevel? (regular | hard | extreme), targetTokenId?, showInChat? }` rolls one band's formula; `extreme` maximizes it and an impaling weapon adds a normal roll on top (without the damage bonus, as the system's `CoC7ChatDamage` does); `targetTokenId` fills `versusTarget` with the target's armor (a number or its rolled formula) and `wouldInflict`; `showInChat` posts the Foundry roll. No ammo is consumed.

`coc7/apply-damage` `{ damage | heal, ignoreArmor?, armor? }` goes through the system's `dealDamage` / `setHp` and answers `applied`, `armorAbsorbed`, `healed`, `hpBefore/After/Max`, `majorWound`, `unconscious`, `dying`, `dead` and all `conditions`; the system adds Prone to a Major Wound and posts its CON check card itself. `coc7/sanity-check` `{ lossPassed, lossFailed, reason?, difficulty?, bonusDice?, penaltyDice?, apply? (true), showInChat? }` answers the SAN `roll`, `immune` (`bout` during Temporary Insanity, `reason` once the source is exhausted), `lossFormula`, `lossRolled`, `lossApplied` (after the per-reason cap and Mythos hardening), `sanBefore/After/Max`, `dailyLoss/Limit`, `temporaryInsanity` (5+ in one go: the Keeper follows with `coc7/roll-characteristic int` and `coc7/bout-of-madness`), `indefiniteInsanity`, `permanentInsanity`, `luckOfferSkipped`; `apply: false` only reports (the `sanAfter` / `dailyLoss` it answers are projections). `coc7/bout-of-madness` `{ realTime? (true), duration? (1) }` draws from the configured table (`Bout of Madness table is not configured` otherwise) and answers `name`, `description`, `phobia`, `mania`, `tempoInsane`.

`coc7/luck` `{ action: spend | set | add, amount }` answers `before` / `after` (`Not enough Luck: has <n>, needs <amount>`). `coc7/set-condition` `{ condition (one of the seven), active, realTime?, duration? }` answers all seven conditions plus `statuses` (phobias and manias). `coc7/get-actor-summary` answers the normalized sheet (characteristics with half and fifth, attributes, conditions, statuses, skills, weapons, spells, infos, `creditRating`; `creature` for NPCs and creatures, `vehicle` for vehicles; containers are refused).

Where the installed CoC7 8.16 differs from the platform spec, the system wins: an impaling extreme success rolls the weapon damage without the damage bonus on top of the maximized formula; `halfDB` writes its halved dice with an uppercase `D` (`+1D2`) and the sheet's auto damage bonus is `1D4`; a check at unknown difficulty still names its level (the system hides it); conditions are read as the sheet flag or the status effect, because with status icons enabled the system sets the flag from the effect hook without awaiting it; `coc7/bout-of-madness` reports `tempoInsane: true` for a real-time bout (the system sets the condition without awaiting); Indefinite Insanity is only flagged when the daily limit is above 0 (the system's `setSan` compares against 0 and would trigger on any loss); the development tick and `canPush` follow `CoC7Check`, Sanity checks are never pushable and Luck checks are.

Out of scope: opposed and combined rolls, melee defense resolution, maneuvers, multiple-target or automatic fire, reload and ammunition, pushing as a system state (the agent re-rolls; `canPush` says when), the development phase, chases, the spend-Luck offer of the pulp SAN rule, Idea-roll clue handling, the system's own chat cards.

## Pathfinder 1e

Require the `pf1` system in the world (verified against the pf1 11.11 sources and live on Foundry 13.351; pf1 12.0 and 12.1 on Foundry 14 are supported from their sources, not yet verified live).

`pf1/roll-ability`, `pf1/roll-skill`, `pf1/roll-save`, `pf1/roll-caster-level`, `pf1/roll-concentration`, `pf1/use-item`, `pf1/apply-damage`, `pf1/set-condition`, `pf1/get-actor-summary`

Every actor-bound command takes `actorId` or `tokenId` (+ optional `sceneId`). The five checks share `{ bonus? (a number or a formula such as 1d4[Bless]), dc?, takeX? (10 | 20), rollMode? (publicroll | gmroll | blindroll | selfroll), showInChat? }` and go through the actor's own roll methods with the dialog skipped, so changes, conditional modifiers, wound thresholds and context notes apply as on the sheet. `pf1/roll-ability` `{ ability: str | dex | con | int | wis | cha }`, `pf1/roll-skill` `{ skill }` (an id such as `per` or `crf.alchemy`, or the sheet name such as `Perception` or `Craft (Alchemy)`; pf1 12 renamed the ids to `perception`, `craft.alchemy`, `knowledge.planes`, … and the old ones still work), `pf1/roll-save` `{ save: fort | ref | will }`, `pf1/roll-caster-level` and `pf1/roll-concentration` `{ spellbook? (primary) }` answer `kind`, `id`, `name`, `total`, `formula`, `dice` (kept results), `natural` (the kept d20, or the Take 10/20 value), `isStatic`, `isNat20`, `isNat1`, and with a `dc` the `isSuccess` verdict (total ≥ DC; saving throws also succeed on a natural 20 and fail on a natural 1, a rule the system leaves to the GM), plus `messageId` when the system's card was posted. A spellbook must be in use; the error lists the ones that are. On pf1 12 `spellbook` names a spellcasting profile identifier: migrated actors keep `primary`, `secondary`, …, profiles made on pf1 12 are named after the class (`wizard`). Without `spellbook`, an actor with a single profile rolls on it; otherwise the error lists the actor's profiles.

`pf1/use-item` `{ item (id or name), actionId? (the first action), cost?, rollMode?, showInChat?, powerAttack?, primaryAttack?, pointBlankShot?, flanking?, highGround?, charge?, clCheck?, ammo? }` runs `ItemPF#use` without dialogs: weapons, attacks, spells, consumables, feats and any item with actions. Charges, spell slots and ammunition are spent as the system does; `cost` overrides the charge cost (0 spends nothing, a negative cost restores charges, as the system allows), and `ammo` (an ammunition item id) is saved as the weapon's default ammunition before the attack, so it stays selected afterwards (refused with `… does not use ammunition` for an action without an ammunition type and `Item not found: …` for an item the actor does not carry). `powerAttack` is Power Attack on a melee attack and Deadly Aim on a ranged one, on both pf1 lines. A name finds only items the actor carries directly; one inside a container needs its id. It answers `item`, `action`, `attacks` (each with `attack` — `natural`, `isThreat` inside the critical range, `isNat1` — the system's `critConfirm` roll on a threat, `damage` rolls with their damage `types`, `damageTotal` (minimum 1), `critDamage` and `critDamageTotal` (the whole damage of a confirmed critical), `nonlethal`; `isThreat` is the plain range check, the system rolls `critConfirm` only where a critical is possible, never for maneuvers), `save` (`dc`, `type`) for actions with a saving throw, and `messageId`. Refusals become errors: `Item cannot be used: not enough charges or spell slots` (and the other requirement codes), `Item use was cancelled …` when a hook or script call rejected it, `Several items are named …` for an ambiguous name, `Action not found on …` with the item's actions, and on pf1 12 `Too many targets for …: the action takes at most N and M are targeted` when the GM targets more tokens than the action's target limit, where the system would stop at a token picker that `skipDialog` does not close.

`pf1/apply-damage` `{ damage | heal, nonlethal?, asWounds?, reduction?, ratio? }` goes through `ActorPF#applyDamage`: temporary HP absorb damage first, nonlethal damage is tracked separately, healing also heals nonlethal damage when the system's dual-heal setting is on, and Wounds & Vigor is used when the world's health settings enable it. `ratio` (0.5 half, 1.5 vulnerable) applies first, then `reduction` (DR / energy resistance); both are refused with `heal`. It answers `applied` (false when the health did not change) and the `before` / `after` health (`hp` with `temp` and `nonlethal`, plus `vigor` and `wounds` under Wounds & Vigor).

`pf1/set-condition` `{ condition, active }` takes any id of `pf1.registry.conditions` (case-insensitive, so module-added conditions work; an unknown id lists the valid ones) and answers the resolved `condition`, `active`, `changed` and every active condition. Enabling one condition of a track (fear, lethargy, dying) clears the others, and an immune actor keeps `active: false`. `pf1/get-actor-summary` answers the normalized sheet: level or CR, alignment, abilities (`total`, `mod`, `damage`, `drain`), `health`, AC (normal, touch, flat-footed), CMB, CMD, BAB, initiative, SR, saves, speeds, conditions, classes, skills (with the ids `pf1/roll-skill` takes), spellbooks in use (caster level, concentration), spells (level, book, prepared), `usableItems` with their action ids, and active buffs. Haunts, traps and vehicles answer what they have, with nulls and empty lists for the rest.

`pf1/apply-damage`, `pf1/set-condition` and `pf1/use-item` run one at a time per actor (an unlinked token counts as its own actor): the system reads HP, charges and ammunition before writing them, so parallel calls on one actor would otherwise overwrite each other. Calls on different actors still run in parallel.

`roll-initiative` and `roll-all-initiative` pass `skipDialog`, so the system's initiative dialog never waits on the GM's screen. `filter-actors` reads the pf1 forms of CR (`details.cr.total`), AC (`ac.normal.total`) and level (`details.level.value`). Its `cr` bounds take the dnd5e steps; pf1's 1/3 and 1/6 (stored as 0.3375 and 0.1625) fall inside a range such as 0.25–0.5.

Out of scope: a single attack instead of the full attack, and Haste, Rapid Shot and Manyshot (pf1 11.11 adds these attacks only in its attack dialog; pf1 12 can add them without it, a later addition), judging attacks against a target's AC, DR / ER by damage type (pass the amount as `reduction`), combat maneuvers as their own command (maneuver attack items work through `pf1/use-item`), spell preparation and resting. On pf1 12 `roll-initiative` / `roll-all-initiative` ignore `formula`: the system's combat no longer takes a formula override. pf1 12 also switches Haste, Rapid Shot, Manyshot, Power Attack and Deadly Aim on by itself for an actor that carries the matching change flag (pass `powerAttack: false` to turn the last two off; the extra attacks have no parameter yet), refuses an unprepared spell (`the spell is not prepared`), reports the base alignment in the summary (not one an item changes) and filters items by their base price, without the masterwork and enhancement value the system adds. `pf1/get-actor-summary` leaves out what sits inside containers, as pf1 11 does. pf1 13 and later are refused with `… supports pf1 11.x and 12.x`.

An item's script calls (`system.scriptCalls`) are JavaScript, or a macro reference, that pf1 runs on item use, equip, toggle, quantity and level changes. Writing one through any command (items, actors with their items, tokens, effect changes, document import, compendium writes) needs "Allow Script Macros" and is otherwise refused with `Script macros are disabled: … makes Pathfinder 1e run JavaScript`; a call the item already holds stays editable while its value does not change.

## Daggerheart

Require the `daggerheart` system (Foundryborne) in the world. Written against the daggerheart 2.13.4 sources for Foundry 14; not yet verified in a live world.

`daggerheart/roll-trait`, `daggerheart/roll-reaction`, `daggerheart/use-action`, `daggerheart/apply-damage`, `daggerheart/modify-resources`, `daggerheart/fear`, `daggerheart/set-condition`, `daggerheart/spotlight`, `daggerheart/get-actor-summary`

Every actor-bound command takes `actorId` or `tokenId` (+ optional `sceneId`). Hit points, stress and armor are counted in **marked slots**, the way the system stores them: 0 is unharmed, `max` is the last slot.

`daggerheart/roll-trait` `{ trait: agility | strength | finesse | instinct | presence | knowledge, difficulty?, advantage? (advantage | disadvantage), experiences? (ids or names), applyResources? (true), showInChat? }` rolls a character's duality dice through `actor.rollTrait` with the dialog skipped. It answers `kind: duality`, `total`, `formula`, the `hope` and `fear` dice, `result` (`hope`, `fear` or `critical` when the dice match), `isCritical`, the `advantageDie` (the d6 added or subtracted), `modifiers`, the `experiences` used and, with a `difficulty`, `isSuccess`. `daggerheart/roll-reaction` takes the same options: a character names its `trait`, an adversary omits it and rolls a d20 (`kind: d20`, `d20` the kept die; advantage rolls two and keeps one). Whether Hope, Stress and Fear change after a roll is the world's Hope/Fear automation setting; `applyResources: false` rolls without touching them. Experiences are added as modifiers only: the Hope an experience costs is charged by the dialog these commands skip, so spend it with `daggerheart/modify-resources`.

`daggerheart/use-action` `{ item (id or name) | attack: true, action? (id or name), advantage?, rollDamage?, applyResources?, showInChat? }` runs the action's own workflow (`action.use`) without dialogs: costs and uses, the roll, then whatever the world's automation settings run. `attack: true` uses the actor's own attack (an adversary's attack, a character's unarmed strike). An item with several actions needs `action`; the error lists them, and `daggerheart/get-actor-summary` lists every item's actions. The action is aimed at the GM's current targets (`set-token-target`). It answers `item`, `action`, the `roll` (as above, absent for an action without one), `targets` (`tokenId`, `name`, `difficulty` or evasion, `hit`) and, when damage was rolled, `damage` (`total`, `formula`, `types`). With the system's default settings `use` rolls only the attack, so `rollDamage: true` forces the damage roll the way the chat card's button does. Damage is never applied here: apply it per target with `daggerheart/apply-damage`. An action the system refuses (no uses or resources left, a weapon that needs a reload, targets that do not fit, a cancelling hook) is an error.

`daggerheart/apply-damage` `{ damage, types? (physical | magical), armorSlots?, askPlayer? }` goes through `actor.takeDamage`: resistance, immunity and flat reduction, then the thresholds (minor 1, major 2, severe 3 hit points; massive 4 under the variant rule), an adversary's severity reductions, and a companion's single stress. It answers `applied`, `reducedDamage`, `severity` (the threshold reached before armor), `hitPointsMarked`, `stressMarked`, `armorSlotsMarked` and the `before` / `after` resources. For a character the system normally asks the owner how to reduce the damage in a dialog it waits on for 30 seconds; this command never opens it unless `askPlayer: true`. Instead `armorSlots` marks that many armor slots and lowers the hit points marked by as many (never more than the hit would mark; more slots than the character has unmarked is an error). Stress-based reductions from features are left to the dialog.

`daggerheart/modify-resources` `{ hitPoints?, stress?, hope?, armor? }` applies signed changes through `actor.modifyResource`: `+1` marks a hit point, stress or armor slot and `-1` clears one; `+1` hope gains a Hope. Values are clamped to 0..max, and stress pushed past its maximum marks a hit point instead, as the system rules. It answers `before` / `after`; a resource the actor does not have (an adversary's hope) is an error. `daggerheart/fear` `{ action: get | add | spend | set, amount }` reads and writes the GM's Fear pool and answers `before`, `value`, `max` (`Not enough Fear: has <n>, needs <amount>`; `add` stops at the maximum).

`daggerheart/set-condition` `{ condition, active }` takes any id of `CONFIG.statusEffects` (`vulnerable`, `hidden`, `restrained` and the defeated states; case-insensitive, an unknown id lists the valid ones) and answers the resolved `condition`, `active`, `changed` and every active status. `daggerheart/spotlight` `{ combatantId | tokenId | actorId | clear: true }` passes the spotlight in the combat open in the GM's tracker through the system's own method, so spotlight countdowns, action tokens and effects that end when the actor acts follow; it answers `combatId`, the `spotlight` holder (or null) and `changed`. Daggerheart has no initiative: `roll-initiative`, `next-turn` and `previous-turn` have no meaning in it. `daggerheart/get-actor-summary` answers the sheet: level, tier, traits, evasion, proficiency, damage thresholds, resources, experiences, conditions, an adversary's difficulty and type, the actor's own `attack`, and every item that offers actions with their ids.

`daggerheart/apply-damage`, `daggerheart/modify-resources`, `daggerheart/set-condition` and `daggerheart/use-action` run one at a time per actor (an unlinked token counts as its own actor): the system computes new resource values from the current ones, so parallel calls on one actor would otherwise overwrite each other.

Daggerheart stores code in its action data: a trigger's `command` (`system.actions.<id>.triggers[].command`, `system.attack.triggers[].command`) is JavaScript the system runs on rolls and damage, and a macro action's `macro` names a Macro it executes. Writing either through any core command (`create-item`, `update-actor-item`, `create-actor`, `update-actor`, effect changes, document import, compendium writes) is refused with `Script macros are disabled: … makes Daggerheart run JavaScript` unless **Allow Script Macros** is on; an action that already holds one can still be edited as long as that value does not change.

Token, scene and combat results show `hp` and `ac` as null for Daggerheart actors, and `filter-actors` does not read their level, tier or hit points: use `daggerheart/get-actor-summary`.

Out of scope: applying an action's damage, saves and effects to its targets, countdowns, death moves, rests and downtime, level-up, beastform, tag team and group rolls, and the system's Foundry 13 line (another roll and action API), which every `daggerheart/*` command refuses with `… supports daggerheart 2.x on Foundry 14+`.

## System mismatch

Calling a `dnd5e/*`, `pf2e/*`, `swade/*`, `coc7/*`, `pf1/*` or `daggerheart/*` command in a world running another system returns:

```
Operation '<command>' is not supported by game system '<world system>'
```
