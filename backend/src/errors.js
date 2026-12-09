// An error the API reports to the browser: status, a stable code, a message to show, and (for invalid input)
// the fields to mark.
export class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    if (fields) this.fields = fields;
  }
}

export const badRequest = (message, fields) => new ApiError(400, 'VALIDATION', message, fields);
export const notFound = (message = 'Not found.') => new ApiError(404, 'NOT_FOUND', message);
export const forbidden = (message = 'You do not have access to this.') => new ApiError(403, 'FORBIDDEN', message);
export const unauthorized = (message = 'Please sign in.') => new ApiError(401, 'UNAUTHORIZED', message);
export const conflict = (code, message, fields) => new ApiError(409, code, message, fields);

// Collects field errors, then throws them together so the form can mark every invalid field at once.
export class FieldErrors {
  constructor() { this.fields = {}; }
  add(field, message) { if (!this.fields[field]) this.fields[field] = message; return this; }
  get empty() { return !Object.keys(this.fields).length; }
  throwIfAny(message = 'Please correct the highlighted fields.') { if (!this.empty) throw badRequest(message, this.fields); }
}

export function errorHandler(error, request, response, next) {
  if (response.headersSent) return next(error);
  if (error instanceof ApiError) {
    return response.status(error.status).json({ error: { code: error.code, message: error.message, ...(error.fields ? { fields: error.fields } : {}) } });
  }
  if (error?.type === 'entity.too.large') return response.status(413).json({ error: { code: 'TOO_LARGE', message: 'The upload is larger than this server accepts.' } });
  if (error?.type === 'entity.parse.failed') return response.status(400).json({ error: { code: 'VALIDATION', message: 'The request body is not valid JSON.' } });
  console.error(`${request.method} ${request.originalUrl}:`, error);
  response.status(500).json({ error: { code: 'SERVER_ERROR', message: 'Something went wrong on the server. Please try again.' } });
}
