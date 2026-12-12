const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// password-field.js is a plain browser script; load it like a <script> tag.
const context = vm.createContext({ document: { addEventListener() {} } });

vm.runInContext(
  fs.readFileSync(path.join(__dirname, "../../public/js/password-field.js"), "utf8"),
  context,
);

const { passwordLongEnough, passwordsMatch } = vm.runInContext(
  "({ passwordLongEnough, passwordsMatch })",
  context,
);

test("8 characters is long enough, like the server's rule", () => {
  assert.equal(passwordLongEnough("1234567"), false);
  assert.equal(passwordLongEnough("12345678"), true);
});

test("spaces at either end don't count, as on the server", () => {
  assert.equal(passwordLongEnough("  123456  "), false);
});

test("the confirmation must be identical, and says nothing while empty", () => {
  assert.equal(passwordsMatch("pikachu-2026", ""), null);
  assert.equal(passwordsMatch("pikachu-2026", "pikachu-202"), false);
  assert.equal(passwordsMatch("pikachu-2026", "Pikachu-2026"), false);
  assert.equal(passwordsMatch("pikachu-2026", "pikachu-2026"), true);
});
