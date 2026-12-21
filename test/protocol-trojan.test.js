import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { parseTrojanRequest, sha224Hex } from "../src/protocol-trojan.js";

const PASSWORD = "test-password-for-protocol";
function frame(host, port=443, payload=new Uint8Array()) {
  const auth = new TextEncoder().encode(createHash("sha224").update(PASSWORD).digest("hex")+"\r\n");
  const h = new TextEncoder().encode(host);
  const body = new Uint8Array(1+1+1+h.length+2+2+payload.length);
  body[0]=1; body[1]=3; body[2]=h.length; body.set(h,3);
  const p=3+h.length; body[p]=port>>8; body[p+1]=port&255; body[p+2]=13; body[p+3]=10; body.set(payload,p+4);
  const out=new Uint8Array(auth.length+body.length);out.set(auth);out.set(body,auth.length);return out;
}
test("SHA-224 matches the standard abc test vector",()=>{assert.equal(sha224Hex("abc"),"23097d223405d8228642a477bda255b32aadbce4bda0b3f7e36c9da7");});
test("parses authenticated Trojan TCP request and preserves payload",()=>{const r=parseTrojanRequest(frame("example.org",443,new Uint8Array([9,8])),PASSWORD);assert.equal(r.status,"ok");assert.equal(r.host,"example.org");assert.equal(r.port,443);assert.deepEqual([...r.initialPayload],[9,8]);});
test("rejects wrong password and unsupported command",()=>{assert.equal(parseTrojanRequest(frame("example.org"),"wrong-password").reason,"authentication_failed");const x=frame("example.org");const authLen=58;x[authLen]=2;assert.equal(parseTrojanRequest(x,PASSWORD).reason,"unsupported_command_tcp_only");});
test("rejects private destinations and SMTP port 25",()=>{const auth=new TextEncoder().encode(createHash("sha224").update(PASSWORD).digest("hex")+"\r\n");const local=new Uint8Array([...auth,1,1,10,0,0,1,1,187,13,10]);assert.equal(parseTrojanRequest(local,PASSWORD).reason,"non_public_destination");assert.equal(parseTrojanRequest(frame("example.org",25),PASSWORD).reason,"blocked_port");});
test("handles partial Trojan handshake and rejects malformed CRLF",()=>{const x=frame("example.org");assert.equal(parseTrojanRequest(x.subarray(0,20),PASSWORD).status,"incomplete");x[x.length-2]=0;assert.equal(parseTrojanRequest(x,PASSWORD).reason,"invalid_trailing_crlf");});
