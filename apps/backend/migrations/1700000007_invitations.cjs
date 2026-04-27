/* eslint-disable camelcase */

exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.createTable("invitations", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("gen_random_uuid()"),
    },
    email: { type: "citext", notNull: true },
    token: { type: "text", notNull: true, unique: true },
    role_id: {
      type: "uuid",
      references: "roles(id)",
      onDelete: "RESTRICT",
    },
    expires_at: { type: "timestamptz", notNull: true },
    used_at: { type: "timestamptz" },
    invited_by_id: {
      type: "uuid",
      references: "users(id)",
      onDelete: "SET NULL",
    },
    created_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("now()"),
    },
  });

  pgm.createIndex("invitations", "email");
  pgm.createIndex("invitations", "used_at", {
    name: "invitations_pending_idx",
    where: "used_at IS NULL",
  });
};

exports.down = (pgm) => {
  pgm.dropTable("invitations");
};
