import { GraphQLError } from "graphql";
import { ZodError } from "zod";

export function authenticationError(msg = "Not authenticated"): GraphQLError {
  return new GraphQLError(msg, {
    extensions: { code: "UNAUTHENTICATED", http: { status: 401 } },
  });
}

export function forbiddenError(msg = "Forbidden"): GraphQLError {
  return new GraphQLError(msg, {
    extensions: { code: "FORBIDDEN", http: { status: 403 } },
  });
}

export function badInputError(msg: string, details?: unknown): GraphQLError {
  let payload: unknown = details;
  if (details instanceof ZodError) {
    payload = details.flatten();
  }
  return new GraphQLError(msg, {
    extensions: {
      code: "BAD_USER_INPUT",
      http: { status: 400 },
      details: payload,
    },
  });
}

export function notFoundError(msg: string): GraphQLError {
  return new GraphQLError(msg, {
    extensions: { code: "NOT_FOUND", http: { status: 404 } },
  });
}

export function mustChangePasswordError(): GraphQLError {
  return new GraphQLError("Must change password", {
    extensions: { code: "MUST_CHANGE_PASSWORD", http: { status: 403 } },
  });
}

export function tooManyRequestsError(msg = "Too many requests"): GraphQLError {
  return new GraphQLError(msg, {
    extensions: { code: "TOO_MANY_REQUESTS", http: { status: 429 } },
  });
}
