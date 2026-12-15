import type { ZodError, ZodType } from 'zod';

export type ValidationSuccess<T> = { success: true; data: T };
export type ValidationFailure = {
  success: false;
  /** Standard Web Response; callers may return it from a route or render its JSON in React. */
  response: Response;
};
export type ValidationResult<T> = ValidationSuccess<T> | ValidationFailure;

function errorResponse(error: string, details?: Array<{ field: string; message: string }>): Response {
  return Response.json({ error, ...(details ? { details } : {}) }, { status: 400 });
}

/**
 * Parse JSON request bodies using a Zod schema. JSON null and empty-string
 * object properties are stripped before parsing so optional fields behave
 * consistently with HTML form submissions and the original API contract.
 */
export async function validateBody<T>(request: Request, schema: ZodType<T>): Promise<ValidationResult<T>> {
  let rawBody: unknown;
  try { rawBody = await request.json(); }
  catch { return { success: false, response: errorResponse('Invalid JSON in request body') }; }
  const result = schema.safeParse(stripNullValues(rawBody));
  if (!result.success) {
    return { success: false, response: errorResponse('Validation failed', formatZodErrors(result.error)) };
  }
  return { success: true, data: result.data };
}

/** Validate URL query parameters; use z.coerce.number() for numeric query fields. */
export function validateSearchParams<T>(request: Request, schema: ZodType<T>): ValidationResult<T> {
  const params: Record<string, string> = {};
  new URL(request.url).searchParams.forEach((value, key) => { params[key] = value; });
  const result = schema.safeParse(params);
  if (!result.success) {
    return { success: false, response: errorResponse('Invalid query parameters', formatZodErrors(result.error)) };
  }
  return { success: true, data: result.data };
}

/** Validate dynamic route parameters without coupling to a framework router. */
export function validateParams<T>(params: Record<string, string>, schema: ZodType<T>): ValidationResult<T> {
  const result = schema.safeParse(params);
  if (!result.success) {
    return { success: false, response: errorResponse('Invalid path parameters', formatZodErrors(result.error)) };
  }
  return { success: true, data: result.data };
}

function formatZodErrors(error: ZodError): Array<{ field: string; message: string }> {
  return error.issues.map(issue => ({ field: issue.path.join('.'), message: issue.message }));
}

/**
 * Recursively remove null and empty-string object properties, converting them
 * to "missing" for Zod optional fields. Array elements are retained and
 * recursively normalized, matching the original helper's behavior.
 */
export function stripNullValues(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripNullValues);
  if (typeof value === 'object' && value !== null) {
    const output: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (entry === null || entry === '') continue;
      output[key] = stripNullValues(entry);
    }
    return output;
  }
  return value;
}
