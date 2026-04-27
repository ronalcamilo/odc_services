import { request, type APIRequestContext } from "@playwright/test";
import { Pool } from "pg";

const DATABASE_URL = process.env.DATABASE_URL ?? "postgres://app:app@localhost:5432/appdb";

export const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:4000";

export const pool = new Pool({ connectionString: DATABASE_URL });

export async function getLatestInvitationToken(email: string): Promise<string | null> {
  const { rows } = await pool.query<{ token: string }>(
    `SELECT token FROM invitations
     WHERE email = $1 AND used_at IS NULL
     ORDER BY created_at DESC LIMIT 1`,
    [email],
  );
  return rows[0]?.token ?? null;
}

export async function getLatestPasswordResetToken(userId: string): Promise<string | null> {
  const { rows } = await pool.query<{ token: string }>(
    `SELECT token FROM password_reset_tokens
     WHERE user_id = $1 AND used_at IS NULL
     ORDER BY created_at DESC LIMIT 1`,
    [userId],
  );
  return rows[0]?.token ?? null;
}

export async function getUserIdByEmail(email: string): Promise<string | null> {
  const { rows } = await pool.query<{ id: string }>(`SELECT id FROM users WHERE email = $1`, [
    email,
  ]);
  return rows[0]?.id ?? null;
}

export async function getUserRoleId(roleName: string): Promise<string | null> {
  const { rows } = await pool.query<{ id: string }>(`SELECT id FROM roles WHERE name = $1`, [
    roleName,
  ]);
  return rows[0]?.id ?? null;
}

export async function cleanupUser(email: string): Promise<void> {
  // CASCADE handles user_roles / refresh_tokens / device_tokens / password_reset_tokens.
  await pool.query(`DELETE FROM users WHERE email = $1`, [email]);
  await pool.query(`DELETE FROM invitations WHERE email = $1`, [email]);
}

export async function setMustChangePassword(email: string, value: boolean): Promise<void> {
  await pool.query(`UPDATE users SET must_change_password = $2 WHERE email = $1`, [email, value]);
}

interface GqlResult<T> {
  data?: T;
  errors?: Array<{ message: string }>;
}

async function gql<T>(
  api: APIRequestContext,
  query: string,
  variables: Record<string, unknown>,
  accessToken?: string,
): Promise<T> {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (accessToken) headers.authorization = `Bearer ${accessToken}`;
  const res = await api.post(`${BACKEND_URL}/graphql`, {
    headers,
    data: { query, variables },
  });
  const body = (await res.json()) as GqlResult<T>;
  if (body.errors && body.errors.length > 0) {
    throw new Error(`GraphQL error: ${body.errors.map((e) => e.message).join("; ")}`);
  }
  if (!body.data) throw new Error("GraphQL response had no data");
  return body.data;
}

export async function loginAsAdmin(api: APIRequestContext): Promise<string> {
  const data = await gql<{ login: { tokens: { accessToken: string } } }>(
    api,
    `mutation Login($input: LoginInput!) {
       login(input: $input) {
         tokens { accessToken }
       }
     }`,
    {
      input: {
        email: "admin@ingenio.local",
        password: "ChangeMe123!",
      },
    },
  );
  return data.login.tokens.accessToken;
}

export async function inviteUserViaApi(
  api: APIRequestContext,
  args: { adminToken: string; email: string; roleName: string },
): Promise<string> {
  const roleId = await getUserRoleId(args.roleName);
  if (!roleId) throw new Error(`Role ${args.roleName} not found`);
  await gql<unknown>(
    api,
    `mutation Invite($input: InviteUserInput!) {
       inviteUser(input: $input) { id email }
     }`,
    { input: { email: args.email, roleId } },
    args.adminToken,
  );
  const token = await getLatestInvitationToken(args.email);
  if (!token) throw new Error("invitation token not found in DB");
  return token;
}

export async function acceptInvitationViaApi(
  api: APIRequestContext,
  args: { token: string; password: string; firstName: string; lastName: string },
): Promise<void> {
  await gql<unknown>(
    api,
    `mutation Accept($input: AcceptInvitationInput!) {
       acceptInvitation(input: $input) {
         user { id email }
       }
     }`,
    {
      input: {
        token: args.token,
        password: args.password,
        firstName: args.firstName,
        lastName: args.lastName,
      },
    },
  );
}

export async function bootstrapUserViaApi(args: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  roleName?: string;
}): Promise<void> {
  const api = await request.newContext({ baseURL: BACKEND_URL });
  try {
    const adminToken = await loginAsAdmin(api);
    const inviteToken = await inviteUserViaApi(api, {
      adminToken,
      email: args.email,
      roleName: args.roleName ?? "USER",
    });
    await acceptInvitationViaApi(api, {
      token: inviteToken,
      password: args.password,
      firstName: args.firstName,
      lastName: args.lastName,
    });
  } finally {
    await api.dispose();
  }
}
