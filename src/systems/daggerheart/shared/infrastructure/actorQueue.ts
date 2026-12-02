import type { FoundryDhActor } from './foundryDaggerheartTypes';

const queues = new Map<string, Promise<unknown>>();

/**
 * Runs `task` after every earlier task for the same actor has settled.
 *
 * The router runs commands concurrently, and the system computes a resource's
 * new value from its current one (`modifyResource` adds a delta to
 * `system.resources.<key>.value`), so parallel hits on one actor would all be
 * computed from the same state. Tasks for different actors still run in
 * parallel. The key is the uuid so an unlinked token's actor has its own
 * queue. Only the daggerheart/* mutators use this queue: core commands that
 * write the same actor are not ordered against them.
 */
export async function runForActor<T>(actor: FoundryDhActor, task: () => Promise<T>): Promise<T> {
  const key = actor.uuid ?? actor.id;
  const previous = queues.get(key) ?? Promise.resolve();
  const run = previous.then(task, task);
  const settled = run.then(
    () => undefined,
    () => undefined
  );
  queues.set(key, settled);
  try {
    return await run;
  } finally {
    if (queues.get(key) === settled) {
      queues.delete(key);
    }
  }
}
