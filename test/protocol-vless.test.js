import test from "node:test";
import assert from "node:assert/strict";
import { parseVlessRequest } from "../src/protocol-vless.js";

const UUID = "86c50e3a-5b87-49dd-bd20-03c7f2735e40";
const uuidBytes = Uint8Array.from(UUID.replaceAll("-", "").match(/../g), (x) => Number.parseInt(x, 16));
function request(host, port = 443, payload = new Uint8Array()) {
  const hostBytes = new TextEncoder().encode(host);
  const bytes = new Uint8Array(18 + 1 + 2 + 1 + 1 + hostBytes.length + payload.length);
  bytes[0] = 0;
  bytes.set(uuidBytes, 1);
  bytes[17] = 0;
  bytes[18] = 1;
  bytes[19] = port >> 8;
  bytes[20] = port & 255;
  bytes[21] = 2;
  bytes[22] = hostBytes.length;
  bytes.set(hostBytes, 23);
  bytes.set(payload, 23 + hostBytes.length);
  return bytes;
}

test("parses authenticated VLESS TCP request and preserves early payload", () => {
  const result = parseVlessRequest(request("example.org", 443, new Uint8Array([1, 2, 3])), UUID);
  assert.equal(result.status, "ok");
  assert.equal(result.host, "example.org");
  assert.equal(result.port, 443);
  assert.deepEqual([...result.initialPayload], [1, 2, 3]);
  assert.deepEqual([...result.responseHeader], [0, 0]);
});

test("rejects wrong UUID and unsupported protocol version", () => {
  const badAuth = request("example.org");
  badAuth[1] ^= 1;
  assert.equal(parseVlessRequest(badAuth, UUID).reason, "authentication_failed");
  const badVersion = request("example.org");
  badVersion[0] = 1;
  assert.equal(parseVlessRequest(badVersion, UUID).reason, "unsupported_version");
});

test("accepts public IPv4 and rejects private IPv4", () => {
  const valid = new Uint8Array([0, ...uuidBytes, 0, 1, 1, 187, 1, 1, 1, 1, 1]);
  assert.equal(parseVlessRequest(valid, UUID).host, "1.1.1.1");
  const local = new Uint8Array([0, ...uuidBytes, 0, 1, 1, 187, 1, 10, 0, 0, 1]);
  assert.equal(parseVlessRequest(local, UUID).reason, "non_public_destination");
});

test("rejects SMTP port 25 and UDP/MUX commands", () => {
  const smtp = request("example.org", 25);
  assert.equal(parseVlessRequest(smtp, UUID).reason, "blocked_port");
  const udp = request("example.org");
  udp[18] = 2;
  assert.equal(parseVlessRequest(udp, UUID).reason, "unsupported_command_tcp_only");
});

test("handles partial handshake frames without accepting incomplete data", () => {
  const full = request("example.org");
  assert.equal(parseVlessRequest(full.subarray(0, 10), UUID).status, "incomplete");
  assert.equal(parseVlessRequest(full.subarray(0, 23), UUID).status, "incomplete");
});

test("rejects invalid domain names and documentation IPv6 range", () => {
  const invalidDomain = request("bad_domain.example");
  assert.equal(parseVlessRequest(invalidDomain, UUID).reason, "invalid_or_non_public_domain");
  const v6 = new Uint8Array([0, ...uuidBytes, 0, 1, 1, 187, 3, 0x20, 0x01, 0x0d, 0xb8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
  assert.equal(parseVlessRequest(v6, UUID).reason, "non_public_destination");
});
