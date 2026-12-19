export { rollDiceHandler } from '@/commands/handlers/RollDiceHandler';
export { sendChatMessageHandler } from '@/commands/handlers/SendChatMessageHandler';

// Actor handlers
export {
  dnd5eRollSkillHandler,
  dnd5eRollSaveHandler,
  dnd5eRollAbilityHandler,
  dnd5eRollPerceptionHandler,
  pf2eRollSkillHandler,
  pf2eRollSaveHandler,
  pf2eRollPerceptionHandler,
  rollAttackHandler,
  rollDamageHandler,
  createActorHandler,
  createActorFromCompendiumHandler,
  updateActorHandler,
  dnd5eApplyDamageHandler,
  dnd5eApplyHealingHandler,
  deleteActorHandler,
  getActorsHandler,
  getActorHandler,
  filterActorsHandler,
  createFilterActorsHandler,
  dnd5eFilterCompendiumActorsHandler,
  createDnd5eFilterCompendiumActorsHandler,
  pf2eFilterCompendiumActorsHandler,
  createPf2eFilterCompendiumActorsHandler,
  swadeRollAttributeHandler,
  swadeRollSkillHandler,
  swadeRollAttackHandler,
  swadeRollDamageHandler,
  swadeApplyDamageHandler,
  swadeSoakHandler,
  swadeBenniesHandler,
  swadeGetActorSummaryHandler,
  coc7RollSkillHandler,
  coc7RollCharacteristicHandler,
  coc7RollAttributeHandler,
  coc7RollAttackHandler,
  coc7RollDamageHandler,
  coc7ApplyDamageHandler,
  coc7SanityCheckHandler,
  coc7BoutOfMadnessHandler,
  coc7LuckHandler,
  coc7GetActorSummaryHandler,
  pf1RollAbilityHandler,
  pf1RollSkillHandler,
  pf1RollSaveHandler,
  pf1RollCasterLevelHandler,
  pf1RollConcentrationHandler,
  pf1ApplyDamageHandler,
  pf1GetActorSummaryHandler
} from '@/commands/handlers/actor';

// Journal handlers
export {
  createJournalHandler,
  updateJournalHandler,
  deleteJournalHandler,
  createJournalPageHandler,
  updateJournalPageHandler,
  deleteJournalPageHandler,
  getJournalsHandler,
  getJournalHandler,
  showJournalHandler,
  createJournalCategoryHandler,
  updateJournalCategoryHandler,
  deleteJournalCategoryHandler,
  showImageHandler,
  panToNoteHandler,
  searchJournalsHandler
} from '@/commands/handlers/journal';

// Combat handlers
export {
  createCombatHandler,
  addCombatantHandler,
  removeCombatantHandler,
  startCombatHandler,
  endCombatHandler,
  deleteCombatHandler,
  nextTurnHandler,
  previousTurnHandler,
  getCombatStateHandler,
  setTurnHandler,
  rollInitiativeHandler,
  setInitiativeHandler,
  rollAllInitiativeHandler,
  updateCombatantHandler,
  setCombatantDefeatedHandler,
  toggleCombatantVisibilityHandler,
  getCombatTurnContextHandler,
  swadeGetActionCardsHandler,
  getCombatsHandler,
  activateCombatHandler,
  toggleCombatSceneLinkHandler,
  nextRoundHandler,
  previousRoundHandler,
  resetInitiativeHandler,
  getCombatantGroupsHandler,
  createCombatantGroupHandler,
  updateCombatantGroupHandler,
  deleteCombatantGroupHandler,
  getCombatTrackerConfigHandler,
  updateCombatTrackerConfigHandler
} from '@/commands/handlers/combat';

// Token handlers
export {
  createTokenHandler,
  deleteTokenHandler,
  moveTokenHandler,
  updateTokenHandler,
  getSceneTokensHandler,
  getTokenHandler,
  getTokenByActorHandler,
  setTokenTargetHandler,
  clearTargetsHandler,
  getTokensInRangeHandler,
  getPrototypeTokenHandler,
  updatePrototypeTokenHandler,
  getActorTokensHandler,
  getTokenImagesHandler,
  moveTokenPathHandler,
  stopTokenMovementHandler,
  pauseTokenMovementHandler,
  resumeTokenMovementHandler,
  measureTokenPathHandler,
  findTokenPathHandler,
  getTokenMovementHistoryHandler,
  revertTokenMovementHandler,
  clearTokenMovementHistoryHandler,
  selectTokensHandler,
  getSelectedTokensHandler,
  setTargetsHandler,
  showSpeechBubbleHandler
} from '@/commands/handlers/token';

// Item handlers
export {
  getActorItemsHandler,
  useItemHandler,
  activateItemHandler,
  addItemToActorHandler,
  addItemFromCompendiumHandler,
  updateActorItemHandler,
  deleteActorItemHandler,
  getItemsHandler,
  getItemHandler,
  createItemHandler,
  createItemFromCompendiumHandler,
  updateItemHandler,
  deleteItemHandler,
  filterItemsHandler,
  createFilterItemsHandler,
  dnd5eFilterCompendiumItemsHandler,
  createDnd5eFilterCompendiumItemsHandler,
  pf2eFilterCompendiumItemsHandler,
  createPf2eFilterCompendiumItemsHandler
} from '@/commands/handlers/item';

// Scene handlers
export {
  getSceneHandler,
  getScenesListHandler,
  activateSceneHandler,
  captureSceneHandler,
  createSceneHandler,
  updateSceneHandler,
  deleteSceneHandler,
  cloneSceneHandler,
  viewSceneHandler,
  getWeatherEffectsHandler,
  pullUsersToSceneHandler,
  preloadSceneHandler,
  regenerateSceneThumbnailHandler,
  resetFogHandler,
  getSceneLevelsHandler,
  createSceneLevelHandler,
  updateSceneLevelHandler,
  deleteSceneLevelHandler
} from '@/commands/handlers/scene';

// World handlers
export {
  getWorldInfoHandler,
  getCompendiumsHandler,
  getCompendiumHandler,
  getCompendiumIndexHandler,
  searchCompendiumHandler,
  searchCompendiumsHandler,
  getCompendiumDocumentHandler,
  importFromCompendiumHandler,
  resolveUuidHandler,
  searchCompendiumPagesHandler
} from '@/commands/handlers/world';

// Table handlers
export {
  listRollTablesHandler,
  getRollTableHandler,
  rollOnTableHandler,
  resetTableHandler,
  createRollTableHandler,
  updateRollTableHandler,
  deleteRollTableHandler,
  previewTableRollHandler,
  normalizeRollTableHandler,
  createRollTableFromFolderHandler,
  createTableResultHandler,
  updateTableResultHandler,
  deleteTableResultHandler
} from '@/commands/handlers/table';

// Door handlers
export {
  setDoorStateHandler,
  getDoorSoundsHandler
} from '@/commands/handlers/door';

// Wall handlers
export {
  getWallsHandler,
  createWallHandler,
  updateWallHandler,
  deleteWallHandler
} from '@/commands/handlers/wall';

// Note handlers
export {
  getNotesHandler,
  createNoteHandler,
  updateNoteHandler,
  deleteNoteHandler
} from '@/commands/handlers/note';

// Chat handlers
export {
  getChatMessagesHandler,
  deleteChatMessageHandler,
  updateChatMessageHandler,
  clearChatHandler,
  exportChatHandler,
  validateRollFormulaHandler,
  simulateRollHandler
} from '@/commands/handlers/chat';

// Effect handlers
export {
  getActorEffectsHandler,
  toggleActorStatusHandler,
  addActorEffectHandler,
  removeActorEffectHandler,
  updateActorEffectHandler,
  getActorEffectHandler,
  getItemEffectsHandler,
  createItemEffectHandler,
  updateItemEffectHandler,
  deleteItemEffectHandler
} from '@/commands/handlers/effect';

// Folder handlers
export {
  getFoldersHandler,
  getFolderHandler,
  createFolderHandler,
  updateFolderHandler,
  deleteFolderHandler
} from '@/commands/handlers/folder';

// Macro handlers
export {
  getMacrosHandler,
  getMacroHandler,
  createMacroHandler,
  updateMacroHandler,
  deleteMacroHandler,
  executeMacroHandler,
  getHotbarHandler,
  assignHotbarSlotHandler,
  moveHotbarSlotHandler,
  clearHotbarSlotHandler
} from '@/commands/handlers/macro';

// Playlist handlers
export {
  getPlaylistsHandler,
  getPlaylistHandler,
  playPlaylistHandler,
  stopPlaylistHandler,
  playSoundInPlaylistHandler,
  stopSoundInPlaylistHandler,
  playSoundOnceHandler,
  addSoundToPlaylistHandler,
  createPlaylistHandler,
  updatePlaylistHandler,
  deletePlaylistHandler,
  updatePlaylistSoundHandler,
  deletePlaylistSoundHandler,
  playNextInPlaylistHandler,
  importPlaylistSoundsHandler
} from '@/commands/handlers/playlist';

// System runtime handlers (world time, pause/resume, UI helpers)
export {
  getWorldTimeHandler,
  advanceTimeHandler,
  setWorldTimeHandler,
  pauseGameHandler,
  resumeGameHandler,
  getPauseStateHandler,
  notifyHandler,
  panCanvasHandler,
  pingLocationHandler,
  getCalendarHandler,
  getTimeDifferenceHandler,
  createProgressNotificationHandler,
  updateProgressNotificationHandler,
  removeNotificationHandler,
  measureGridPathHandler,
  snapToGridHandler,
  getCanvasViewHandler,
  showScrollingTextHandler
} from '@/commands/handlers/system';
// PF2e condition handlers
export {
  pf2eSetConditionHandler,
  pf2eRemoveConditionHandler,
  pf2eIncreaseConditionHandler,
  pf2eDecreaseConditionHandler,
  pf2eGetConditionsHandler
} from '@/commands/handlers/condition';

// SWADE status handlers
export { swadeSetStatusHandler } from '@/commands/handlers/condition';

// CoC7 condition handlers
export { coc7SetConditionHandler } from '@/commands/handlers/condition';

// PF1 condition and item-use handlers
export { pf1SetConditionHandler } from '@/commands/handlers/condition';
export { pf1UseItemHandler } from '@/commands/handlers/item-use';

// Daggerheart handlers
export {
  daggerheartRollTraitHandler,
  daggerheartRollReactionHandler,
  daggerheartApplyDamageHandler,
  daggerheartModifyResourcesHandler,
  daggerheartFearHandler,
  daggerheartGetActorSummaryHandler
} from '@/commands/handlers/actor';
export { daggerheartSetConditionHandler } from '@/commands/handlers/condition';
export { daggerheartUseActionHandler } from '@/commands/handlers/item-use';
export { daggerheartSpotlightHandler } from '@/commands/handlers/combat';

// PF2e strike handlers
export {
  pf2eListStrikesHandler,
  pf2eRollStrikeHandler,
  pf2eRollStrikeDamageHandler
} from '@/commands/handlers/strike';

// PF2e item-use handlers
export {
  pf2eUseConsumableHandler,
  pf2eCastSpellHandler,
  pf2ePostItemHandler
} from '@/commands/handlers/item-use';

// Ambient light handlers
export { getLightsHandler, createLightHandler, updateLightHandler, deleteLightHandler } from '@/commands/handlers/light';

// Ambient sound handlers
export {
  getAmbientSoundsHandler,
  createAmbientSoundHandler,
  updateAmbientSoundHandler,
  deleteAmbientSoundHandler,
  playSoundAtPositionHandler,
  preloadSoundHandler
} from '@/commands/handlers/ambient-sound';

// Tile handlers
export { getTilesHandler, createTileHandler, updateTileHandler, deleteTileHandler } from '@/commands/handlers/tile';

// Drawing handlers
export {
  getDrawingsHandler,
  createDrawingHandler,
  updateDrawingHandler,
  deleteDrawingHandler
} from '@/commands/handlers/drawing';

// Measured template handlers
export {
  getTemplatesHandler,
  createTemplateHandler,
  updateTemplateHandler,
  deleteTemplateHandler
} from '@/commands/handlers/template';

// Region handlers
export {
  getRegionsHandler,
  getRegionHandler,
  createRegionHandler,
  updateRegionHandler,
  deleteRegionHandler,
  createRegionBehaviorHandler,
  updateRegionBehaviorHandler,
  deleteRegionBehaviorHandler,
  getRegionTokensHandler,
  testRegionPointHandler
} from '@/commands/handlers/region';

// Card handlers
export {
  getCardStacksHandler,
  getCardStackHandler,
  createCardStackHandler,
  updateCardStackHandler,
  deleteCardStackHandler,
  createCardHandler,
  updateCardHandler,
  deleteCardHandler,
  shuffleCardsHandler,
  dealCardsHandler,
  drawCardsHandler,
  passCardsHandler,
  playCardHandler,
  discardCardHandler,
  recallCardsHandler,
  flipCardHandler,
  showCardHandler
} from '@/commands/handlers/card';

// User handlers
export { getUsersHandler, getUserHandler, updateUserHandler } from '@/commands/handlers/user';

// Setting handlers
export { getSettingsHandler, getSettingHandler, setSettingHandler } from '@/commands/handlers/setting';

// Document handlers
export {
  getDocumentOwnershipHandler,
  setDocumentOwnershipHandler,
  getDocumentFlagsHandler,
  setDocumentFlagHandler,
  unsetDocumentFlagHandler,
  sortDocumentHandler,
  searchDocumentsHandler,
  exportDocumentHandler,
  importDocumentHandler
} from '@/commands/handlers/document';

// Compendium management handlers
export {
  getCompendiumInfoHandler,
  createCompendiumHandler,
  duplicateCompendiumHandler,
  configureCompendiumHandler,
  deleteCompendiumHandler,
  exportToCompendiumHandler,
  exportFolderToCompendiumHandler,
  updateCompendiumDocumentHandler,
  deleteCompendiumDocumentHandler,
  importCompendiumHandler,
  importCompendiumFolderHandler,
  getAdventureHandler,
  importAdventureHandler
} from '@/commands/handlers/compendium';

// File handlers
export { browseFilesHandler, createDirectoryHandler, uploadFileHandler } from '@/commands/handlers/file';

// Player dialog handlers
export { askUserHandler, getUserAnswerHandler, cancelUserQuestionHandler } from '@/commands/handlers/dialog';

// Event push handlers
export {
  subscribeEventsHandler,
  unsubscribeEventsHandler,
  getEventSubscriptionsHandler,
  getEventTypesHandler
} from '@/commands/handlers/event';
