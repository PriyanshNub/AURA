// Small helpers for API routes, so each route only contains its own logic.

export const fail = (status, error, details) => Response.json({ success: false, error, details }, { status });

// Wrap a handler so any unexpected error becomes a 500 with the same JSON shape
export function route(errorMessage, handler) {
  return async (request, context) => {
    try {
      return await handler(request, { ...(await context?.params) });
    } catch (error) {
      console.error(`${errorMessage}:`, error);
      return fail(500, errorMessage, error.message);
    }
  };
}

export const query = (request) => Object.fromEntries(new URL(request.url).searchParams);
