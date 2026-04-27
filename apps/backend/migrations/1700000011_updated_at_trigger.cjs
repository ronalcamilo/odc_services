/* eslint-disable camelcase */

exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.createFunction(
    "set_updated_at",
    [],
    {
      returns: "trigger",
      language: "plpgsql",
      replace: true,
    },
    `
    BEGIN
      NEW.updated_at = now();
      RETURN NEW;
    END;
    `,
  );

  pgm.createTrigger("users", "users_set_updated_at", {
    when: "BEFORE",
    operation: "UPDATE",
    level: "ROW",
    function: "set_updated_at",
  });
};

exports.down = (pgm) => {
  pgm.dropTrigger("users", "users_set_updated_at", { ifExists: true });
  pgm.dropFunction("set_updated_at", [], { ifExists: true });
};
