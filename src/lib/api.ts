import { connection } from "next/server";
import { getAuth } from "./auth";

export type Role = "visitor" | "caretaker" | "admin";

export class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export async function requireUser(request: Request, ...roles: Role[]) {
  const session = await (await getAuth()).api.getSession({ headers: request.headers });
  if (!session) throw new HttpError(401, "Sign in to do this.");
  const role = session.user.role as Role;
  if (roles.length && !roles.includes(role)) throw new HttpError(403, "Your account can't do this.");
  return { id: session.user.id, name: session.user.name, email: session.user.email, role };
}

/** Wraps a route handler so thrown HttpErrors become JSON and anything else is logged as a 500. */
export function handle<C>(fn: (request: Request, context: C) => Promise<Response>) {
  return async (request: Request, context: C) => {
    await connection(); // outside the try: Next.js signals "run at request time" by throwing here
    try {
      return await fn(request, context);
    } catch (error) {
      if (error instanceof HttpError) return Response.json({ error: error.message }, { status: error.status });
      console.error(error);
      return Response.json({ error: "Something went wrong on our side. Try again." }, { status: 500 });
    }
  };
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, "The request wasn't valid JSON.");
  }
}
