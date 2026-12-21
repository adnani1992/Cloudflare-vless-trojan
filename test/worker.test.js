import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";

test("health endpoint is live but explicitly identifies scaffold mode", async () => {
  const response = await worker.fetch(new Request("https://unit.test/health"), {});
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(body.mode, "clean-room-scaffold");
});

test("readiness remains fail-closed even when credentials are configured", async () => {
  const response = await worker.fetch(new Request("https://unit.test/ready"), {
    VLESS_UUID: "86c50e3a-5b87-49dd-bd20-03c7f2735e40",
    TROJAN_PASSWORD: "this-is-a-long-test-password-123",
  });
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.ready, false);
  assert.equal(body.credentials.vless, "configured");
  assert.equal(body.credentials.trojan, "configured");
  assert.match(body.reason, /not enabled/i);
});

test("unknown paths return JSON 404", async () => {
  const response = await worker.fetch(new Request("https://unit.test/not-a-route"), {});
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: "not_found" });
});

test("GET root never claims protocol support before handlers exist", async () => {
  const response = await worker.fetch(new Request("https://unit.test/"), {});
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.status, "scaffold_only");
  assert.equal(body.protocols.vless, "not_enabled");
  assert.equal(body.protocols.trojan, "not_enabled");
});
