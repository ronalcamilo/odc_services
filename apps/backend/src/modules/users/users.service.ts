import { withTransaction } from "../../db/transaction.js";
import { notFoundError } from "../../graphql/errors.js";

import * as repo from "./users.repository.js";
import type { ListUsersArgs, ListUsersResult, UpdateUserPatch, UserDto } from "./users.types.js";

export type { UserDto, UsersFilter, ListUsersArgs, ListUsersResult } from "./users.types.js";

export const usersService = {
  async findById(id: string): Promise<UserDto | null> {
    return repo.findById(id);
  },

  async findByEmail(email: string): Promise<UserDto | null> {
    return repo.findByEmail(email);
  },

  async listPaginated(args: ListUsersArgs): Promise<ListUsersResult> {
    return repo.findManyPaginated(args);
  },

  async update(id: string, patch: UpdateUserPatch): Promise<UserDto> {
    const existing = await repo.findById(id);
    if (!existing) throw notFoundError("User not found");
    await withTransaction(async (client) => {
      await repo.update(client, id, patch);
    });
    const fresh = await repo.findById(id);
    if (!fresh) throw notFoundError("User not found");
    return fresh;
  },

  async deactivate(id: string): Promise<boolean> {
    const existing = await repo.findById(id);
    if (!existing) throw notFoundError("User not found");
    await withTransaction(async (client) => {
      await repo.softDelete(client, id);
    });
    return true;
  },
};
