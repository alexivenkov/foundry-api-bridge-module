import type { DaggerheartSpotlightOutcome, SpotlightRequest } from '../SpotlightOutcome';

/** Outbound port for the spotlight of the combat open in the system's tracker. */
export interface DaggerheartSpotlightPort {
  setSpotlight(request: SpotlightRequest): Promise<DaggerheartSpotlightOutcome>;
}
