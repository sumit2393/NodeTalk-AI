const MAX_CHAT_QUERY_LENGTH = 4_000;

export class AiGuardrailsError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = 'AiGuardrailsError';
  }
}

export function validateChatQuery(query: unknown): string {
  if (typeof query !== 'string' || query.trim().length === 0) {
    throw new AiGuardrailsError('query must be a non-empty string', 400);
  }

  const normalizedQuery = query.trim();
  if (normalizedQuery.length > MAX_CHAT_QUERY_LENGTH) {
    throw new AiGuardrailsError(
      `query must be ${MAX_CHAT_QUERY_LENGTH} characters or fewer`,
      400,
    );
  }

  return normalizedQuery;
}
