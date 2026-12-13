import test from "node:test";
import assert from "node:assert/strict";
const api = (process.env.APP_URL || "http://localhost:3000") + "/api/items";
const settings = {
  model: 1,
  finish: 1,
  size: 2,
  power: 73,
  warm: 46,
  angle: -90,
};
const post = (data) =>
  fetch(api, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  });
test("A shared design restores all settings and its server quote", async () => {
  const r = await post(settings);
  assert.equal(r.status, 201);
  const design = await r.json();
  assert.equal(design.price, 163000);
  assert.deepEqual(
    (await (await fetch(api + "?id=" + design.id)).json()).settings,
    settings,
  );
});
test("Invalid IDs, arbitrary prices and out of range options are rejected", async () => {
  for (const extra of [
    { price: 1 },
    { warm: -1 },
    { finish: 7 },
    { angle: 181 },
  ])
    assert.equal((await post({ ...settings, ...extra })).status, 400);
  assert.equal((await fetch(api + "?id=bad")).status, 400);
  assert.equal((await fetch(api + "?id=" + crypto.randomUUID())).status, 404);
});
