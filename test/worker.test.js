import test from "node:test";
import assert from "node:assert/strict";
import { createWorker } from "../src/worker-core.js";

const worker = createWorker(() => { throw new Error("connect should not be called in disabled tests"); });

test("health endpoint identifies the isolated VLESS staging Worker", async () => {
  const response = await worker.fetch(new Request("https://unit.test/health"), {});
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(body.mode, "clean-room-vless-tcp-ws-staging");
});

test("readiness remains fail-closed until the private UUID, enable flag, and E2E flag exist", async () => {
  const response = await worker.fetch(new Request("https://unit.test/ready"), {
    VLESS_UUID: "86c50e3a-5b87-49dd-bd20-03c7f2735e40",
    TROJAN_PASSWORD: "this-is-a-long-test-password-123",
    VLESS_ENABLED: "true",
  });
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.ready, false);
  assert.equal(body.credentials.vless, "configured");
  assert.equal(body.credentials.trojan, "configured_but_not_implemented");
  assert.equal(body.vless_e2e_verified, false);
});

test("VLESS WebSocket endpoint stays disabled without explicit E2E gate", async () => {
  const response = await worker.fetch(new Request("https://unit.test/vless", {
    headers: { Upgrade: "websocket" },
  }), {
    VLESS_UUID: "86c50e3a-5b87-49dd-bd20-03c7f2735e40",
    VLESS_ENABLED: "true",
  }, { waitUntil() {} });
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: "vless_staging_disabled" });
});

test("unknown paths return JSON 404", async () => {
  const response = await worker.fetch(new Request("https://unit.test/not-a-route"), {});
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: "not_found" });
});

test("GET root reports VLESS staging gate and Trojan disabled", async () => {
  const response = await worker.fetch(new Request("https://unit.test/"), {});
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.status, "staging");
  assert.equal(body.protocols.vless, "tcp_websocket_staging_gate");
  assert.equal(body.protocols.trojan, "not_enabled");
});
