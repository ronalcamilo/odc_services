/* eslint-disable camelcase */

exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.createTable("device_tokens", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("gen_random_uuid()"),
    },
    user_id: {
      type: "uuid",
      notNull: true,
      references: "users(id)",
      onDelete: "CASCADE",
    },
    token: { type: "text", notNull: true, unique: true },
    platform: {
      type: "text",
      notNull: true,
      check: "platform IN ('ios','android','web')",
    },
    created_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("now()"),
    },
  });

  pgm.createIndex("device_tokens", "user_id");
};

exports.down = (pgm) => {
  pgm.dropTable("device_tokens");
};
