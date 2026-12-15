export { EdgeDB } from './edge-db';
export type { BusinessSuiteTenantRef, TenantLookupRepository } from './edge-db';
export {
  configureErrorReporter, initErrorCapture, reportError,
} from './error-reporter';
export type { CapturedError, ErrorReporterOptions } from './error-reporter';
export { getTerms, getSupportedTerminologyTypes } from './terminology';
export type { TerminologyMap } from './terminology';
export { cn } from './utils';

// Feature-wide entry points for the converted audit and reporting services.
export * as businessSuiteAudit from './audit';
export * as businessSuiteReports from './reports';
