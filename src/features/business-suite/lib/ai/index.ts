export {
  isAIEnabled,
  isAIEnabledForTenant,
  getActiveProvider,
  getLastError,
  getCurrentModel,
  generateText,
  generateJSON,
  getTokenUsage,
} from './gemini'
export type { AIResponse, AIGenerationOptions } from './gemini'
export { SYSTEM_PROMPTS, formatMetricsForPrompt, formatErrorForPrompt, formatAnomalyForPrompt } from './prompts'
export {
  validateSaleWarnings,
  validateReturnWarnings,
  validatePurchaseWarnings,
  validateStockWarnings,
  validatePriceChangeWarnings,
  validatePaymentWarnings,
} from './smart-warnings'
export type { SmartWarning } from './smart-warnings'
export { logError, logWarning, logInfo } from './error-logger'
export type { ErrorSource, ErrorContext } from './error-logger'
export { chatTools, executeChatTool, getToolCatalog, findRelevantToolsByKeyword, parseToolSelection } from './chat-tools'
export type { ChatTool, ChatToolContext } from './chat-tools'
export {
  checkSaleAnomalies,
  checkWorkOrderAnomalies,
  checkStockAnomalies,
  checkRefundAnomalies,
  checkPurchaseAnomalies,
  checkPriceChangeAnomalies,
  checkDuplicateTransaction,
} from './anomaly-detector'
export {
  auditSaleCalculation,
  auditWorkOrderCalculation,
} from './calculation-auditor'
export {
  PAGE_REGISTRY,
  FEATURE_KNOWLEDGE,
  COMMON_WORKFLOWS,
  searchPages,
  searchFeatures,
  searchWorkflows,
  getAccessiblePages,
  getSystemKnowledgeCatalog,
} from './system-knowledge'
