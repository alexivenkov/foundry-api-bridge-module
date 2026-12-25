import { ValidationError } from '@/systems/shared/domain/errors';
import { getPf1LegacySkillIdMapper } from './foundryPf1Types';
import type { FoundryPf1Actor, FoundryPf1SkillData, FoundryPf1SkillInfo } from './foundryPf1Types';

/**
 * Every skill id of an actor. pf1 11: in sheet order, each main skill then its
 * `main.sub` children (Craft, Perform, …). pf1 12 keeps skills as items keyed
 * by that full id in `actor.skills`, in the order of the skill items.
 */
export function skillIdsOf(actor: FoundryPf1Actor): string[] {
  if (actor.skills) {
    return [...actor.skills.keys()];
  }
  const ids: string[] = [];
  for (const [id, skill] of Object.entries(actor.system.skills ?? {})) {
    ids.push(id);
    for (const subId of Object.keys(skill.subSkills ?? {})) {
      ids.push(`${id}.${subId}`);
    }
  }
  return ids;
}

/** `actor.getSkillInfo` throws (pf1 11) or answers null (pf1 12) for an unknown id; this answers undefined. */
export function skillInfoOf(actor: FoundryPf1Actor, id: string): FoundryPf1SkillInfo | undefined {
  try {
    return actor.getSkillInfo(id) ?? undefined;
  } catch {
    return undefined;
  }
}

/** The prepared rank / mod / class-skill data of a skill id. */
export function skillDataOf(actor: FoundryPf1Actor, id: string): FoundryPf1SkillData | undefined {
  if (actor.skills) {
    return actor.skills.get(id)?.system;
  }
  const [main, sub] = id.split('.');
  const skill = main === undefined ? undefined : actor.system.skills?.[main];
  return sub === undefined ? skill : skill?.subSkills?.[sub];
}

/** pf1 12 renamed every skill id (`per` → `perception`, `crf.alchemy` → `craft.alchemy`); this maps an old one. */
function legacySkillId(skill: string): string | undefined {
  try {
    return getPf1LegacySkillIdMapper()?.(skill, { warn: false });
  } catch {
    return undefined; // getSkillId throws for ids with more than two parts
  }
}

export function skillNameOf(info: FoundryPf1SkillInfo | undefined, id: string): string {
  return info?.fullName ?? info?.name ?? id;
}

/**
 * A skill by its system id (`per`, `crf.alchemy`; pf1 12 also maps those old
 * ids to `perception`, `craft.alchemy`) or, case-insensitively, by
 * its sheet name (`Perception`, `Craft (Alchemy)`, or the bare sub-skill name).
 */
export function resolvePf1Skill(actor: FoundryPf1Actor, skill: string): { id: string; name: string } {
  if (actor.skills === undefined && actor.system.skills === undefined) {
    throw new ValidationError(`Actor has no skills: ${actor.name}`);
  }
  const ids = skillIdsOf(actor);
  const byId = ids.includes(skill) ? skill : legacySkillId(skill);
  if (byId !== undefined && ids.includes(byId)) {
    return { id: byId, name: skillNameOf(skillInfoOf(actor, byId), byId) };
  }
  const needle = skill.trim().toLowerCase();
  for (const id of ids) {
    const info = skillInfoOf(actor, id);
    const names = [info?.fullName, info?.name].filter((n): n is string => typeof n === 'string');
    if (names.some((name) => name.trim().toLowerCase() === needle)) {
      return { id, name: skillNameOf(info, id) };
    }
  }
  throw new ValidationError(
    `Skill not found: ${skill}. Use a skill id such as "per" or "crf.alchemy" (pf1 12: "perception", "craft.alchemy"), or the skill's name`
  );
}
