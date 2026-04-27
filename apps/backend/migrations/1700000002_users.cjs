/* eslint-disable camelcase */

exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.createTable("users", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("gen_random_uuid()"),
    },
    email: { type: "citext", notNull: true, unique: true },
    password_hash: { type: "text", notNull: true },
    status: {
      type: "text",
      notNull: true,
      default: "ACTIVE",
      check: "status IN ('ACTIVE','INACTIVE','PENDING')",
    },
    must_change_password: { type: "boolean", notNull: true, default: false },
    first_name: { type: "text" },
    last_name: { type: "text" },
    token_version: { type: "integer", notNull: true, default: 0 },
    created_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("now()"),
    },
    updated_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("now()"),
    },
  });

  pgm.createIndex("users", "status");
};

exports.down = (pgm) => {
  pgm.dropTable("users");
};
