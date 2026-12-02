import type {
  DaggerheartActorSummary,
  DaggerheartApplyDamageResult,
  DaggerheartCheckResult,
  DaggerheartModifyResourcesResult,
  DaggerheartResourceStateWire,
  DaggerheartRollResult,
  DaggerheartSetConditionResult,
  DaggerheartSpotlightResult,
  DaggerheartUseActionResult
} from '@/commands/types';
import type { DaggerheartResourceState, DaggerheartRollOutcome } from '@/systems/daggerheart/shared/domain';
import type { DaggerheartCheckOutcome } from '@/systems/daggerheart/rolls';
import type { DaggerheartUseActionOutcome } from '@/systems/daggerheart/actions';
import type { DaggerheartApplyDamageOutcome } from '@/systems/daggerheart/damage';
import type { DaggerheartModifyResourcesOutcome } from '@/systems/daggerheart/resources';
import type { DaggerheartSetConditionOutcome } from '@/systems/daggerheart/conditions';
import type { DaggerheartSpotlightOutcome } from '@/systems/daggerheart/spotlight';
import type { DaggerheartActorSummary as DaggerheartActorSummaryOutcome } from '@/systems/daggerheart/summary';

function toRoll(outcome: DaggerheartRollOutcome): DaggerheartRollResult {
  return {
    kind: outcome.kind,
    total: outcome.total,
    formula: outcome.formula,
    isCritical: outcome.isCritical,
    ...(outcome.hope !== undefined ? { hope: { ...outcome.hope } } : {}),
    ...(outcome.fear !== undefined ? { fear: { ...outcome.fear } } : {}),
    ...(outcome.result !== undefined ? { result: outcome.result } : {}),
    ...(outcome.advantageDie !== undefined ? { advantageDie: { ...outcome.advantageDie } } : {}),
    ...(outcome.d20 !== undefined ? { d20: outcome.d20 } : {}),
    ...(outcome.advantage !== undefined ? { advantage: outcome.advantage } : {}),
    modifiers: outcome.modifiers.map((modifier) => ({ ...modifier })),
    ...(outcome.difficulty !== undefined ? { difficulty: outcome.difficulty } : {}),
    ...(outcome.isSuccess !== undefined ? { isSuccess: outcome.isSuccess } : {}),
    ...(outcome.messageId !== undefined ? { messageId: outcome.messageId } : {})
  };
}

function toResources(state: DaggerheartResourceState): DaggerheartResourceStateWire {
  return {
    ...(state.hitPoints !== undefined ? { hitPoints: { ...state.hitPoints } } : {}),
    ...(state.stress !== undefined ? { stress: { ...state.stress } } : {}),
    ...(state.hope !== undefined ? { hope: { ...state.hope } } : {}),
    ...(state.armor !== undefined ? { armor: { ...state.armor } } : {})
  };
}

function tokenPart(outcome: { tokenId?: string }): { tokenId?: string } {
  return outcome.tokenId !== undefined ? { tokenId: outcome.tokenId } : {};
}

export function toDaggerheartCheckResult(outcome: DaggerheartCheckOutcome): DaggerheartCheckResult {
  return {
    ...toRoll(outcome),
    actorId: outcome.actorId,
    ...tokenPart(outcome),
    actionType: outcome.actionType,
    ...(outcome.trait !== undefined ? { trait: outcome.trait } : {}),
    experiences: outcome.experiences.map((experience) => ({ ...experience }))
  };
}

export function toDaggerheartUseActionResult(outcome: DaggerheartUseActionOutcome): DaggerheartUseActionResult {
  return {
    actorId: outcome.actorId,
    ...tokenPart(outcome),
    ...(outcome.item !== undefined ? { item: { ...outcome.item } } : {}),
    action: { ...outcome.action },
    ...(outcome.roll !== undefined ? { roll: toRoll(outcome.roll) } : {}),
    targets: outcome.targets.map((target) => ({ ...target })),
    ...(outcome.damage !== undefined ? { damage: { ...outcome.damage, types: [...outcome.damage.types] } } : {}),
    ...(outcome.messageId !== undefined ? { messageId: outcome.messageId } : {})
  };
}

export function toDaggerheartApplyDamageResult(outcome: DaggerheartApplyDamageOutcome): DaggerheartApplyDamageResult {
  return {
    actorId: outcome.actorId,
    ...tokenPart(outcome),
    applied: outcome.applied,
    damage: outcome.damage,
    reducedDamage: outcome.reducedDamage,
    severity: outcome.severity,
    hitPointsMarked: outcome.hitPointsMarked,
    stressMarked: outcome.stressMarked,
    armorSlotsMarked: outcome.armorSlotsMarked,
    before: toResources(outcome.before),
    after: toResources(outcome.after)
  };
}

export function toDaggerheartModifyResourcesResult(
  outcome: DaggerheartModifyResourcesOutcome
): DaggerheartModifyResourcesResult {
  return {
    actorId: outcome.actorId,
    ...tokenPart(outcome),
    before: toResources(outcome.before),
    after: toResources(outcome.after)
  };
}

export function toDaggerheartSetConditionResult(outcome: DaggerheartSetConditionOutcome): DaggerheartSetConditionResult {
  return {
    actorId: outcome.actorId,
    ...tokenPart(outcome),
    condition: outcome.condition,
    active: outcome.active,
    changed: outcome.changed,
    conditions: [...outcome.conditions]
  };
}

export function toDaggerheartSpotlightResult(outcome: DaggerheartSpotlightOutcome): DaggerheartSpotlightResult {
  return {
    combatId: outcome.combatId,
    spotlight: outcome.spotlight === null ? null : { ...outcome.spotlight },
    changed: outcome.changed
  };
}

export function toDaggerheartActorSummary(outcome: DaggerheartActorSummaryOutcome): DaggerheartActorSummary {
  return {
    actorId: outcome.actorId,
    ...tokenPart(outcome),
    name: outcome.name,
    type: outcome.type,
    level: outcome.level,
    tier: outcome.tier,
    traits: { ...outcome.traits },
    evasion: outcome.evasion,
    proficiency: outcome.proficiency,
    difficulty: outcome.difficulty,
    adversaryType: outcome.adversaryType,
    damageThresholds: outcome.damageThresholds === null ? null : { ...outcome.damageThresholds },
    resources: toResources(outcome.resources),
    experiences: outcome.experiences.map((experience) => ({ ...experience })),
    conditions: [...outcome.conditions],
    attack: outcome.attack === null ? null : { ...outcome.attack },
    items: outcome.items.map((item) => ({
      id: item.id,
      name: item.name,
      type: item.type,
      ...(item.equipped !== undefined ? { equipped: item.equipped } : {}),
      ...(item.inVault !== undefined ? { inVault: item.inVault } : {}),
      actions: item.actions.map((action) => ({ ...action }))
    }))
  };
}
