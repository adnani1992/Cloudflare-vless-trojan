const DNS_LABEL = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i;

function uuidToBytes(uuid) {
  if (typeof uuid !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(uuid)) return null;
  const hex = uuid.replaceAll("-", "");
  return Uint8Array.from({ length: 16 }, (_, i) => Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16));
}

function equalBytes(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

function isPublicIpv4(octets) {
  const [a, b, c] = octets;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && (b === 168 || (b === 0 && c === 0) || (b === 0 && c === 2))) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return false;
  if (a === 203 && b === 0 && c === 113) return false;
  return true;
}

function isPublicIpv6(bytes) {
  if (bytes.every((x) => x === 0)) return false;
  if (bytes.slice(0, 15).every((x) => x === 0) && bytes[15] === 1) return false;
  if ((bytes[0] & 0xfe) === 0xfc) return false; // unique-local
  if (bytes[0] === 0xfe && (bytes[1] & 0xc0) === 0x80) return false; // link-local
  if (bytes[0] === 0xff) return false; // multicast
  if (bytes.slice(0, 10).every((x) => x === 0) && bytes[10] === 0xff && bytes[11] === 0xff) return false; // mapped IPv4
  if (bytes[0] === 0x20 && bytes[1] === 0x01 && bytes[2] === 0x0d && bytes[3] === 0xb8) return false; // documentation
  return true;
}

function isValidDomain(host) {
  if (typeof host !== "string" || host.length < 1 || host.length > 253) return false;
  const normalized = host.endsWith(".") ? host.slice(0, -1) : host;
  if (!normalized || normalized.toLowerCase() === "localhost" || /\.(localhost|local|internal|test|invalid|example)$/i.test(normalized)) return false;
  return normalized.split(".").every((label) => label.length > 0 && label.length <= 63 && DNS_LABEL.test(label));
}

function incomplete() { return { status: "incomplete" }; }
function invalid(reason) { return { status: "invalid", reason }; }

export function parseVlessRequest(input, expectedUuid) {
  if (!(input instanceof Uint8Array)) return invalid("invalid_buffer");
  const expected = uuidToBytes(expectedUuid);
  if (!expected) return invalid("server_uuid_not_configured");
  if (input.length < 18) return incomplete();
  if (input[0] !== 0) return invalid("unsupported_version");
  if (!equalBytes(input.subarray(1, 17), expected)) return invalid("authentication_failed");

  const addonsLength = input[17];
  let offset = 18 + addonsLength;
  if (input.length < offset + 1) return incomplete();
  const command = input[offset++];
  if (command !== 1) return invalid("unsupported_command_tcp_only");
  if (input.length < offset + 3) return incomplete();

  const port = (input[offset] << 8) | input[offset + 1];
  offset += 2;
  if (port < 1 || port === 25) return invalid("blocked_port");

  const addressType = input[offset++];
  let host;
  if (addressType === 1) {
    if (input.length < offset + 4) return incomplete();
    const octets = Array.from(input.subarray(offset, offset + 4));
    if (!isPublicIpv4(octets)) return invalid("non_public_destination");
    host = octets.join(".");
    offset += 4;
  } else if (addressType === 2) {
    if (input.length < offset + 1) return incomplete();
    const length = input[offset++];
    if (length < 1 || length > 253) return invalid("invalid_domain_length");
    if (input.length < offset + length) return incomplete();
    try {
      host = new TextDecoder("utf-8", { fatal: true }).decode(input.subarray(offset, offset + length));
    } catch {
      return invalid("invalid_domain_encoding");
    }
    if (!isValidDomain(host)) return invalid("invalid_or_non_public_domain");
    host = host.toLowerCase();
    offset += length;
  } else if (addressType === 3) {
    if (input.length < offset + 16) return incomplete();
    const bytes = input.subarray(offset, offset + 16);
    if (!isPublicIpv6(bytes)) return invalid("non_public_destination");
    const groups = [];
    for (let i = 0; i < 16; i += 2) groups.push(((bytes[i] << 8) | bytes[i + 1]).toString(16));
    host = groups.join(":");
    offset += 16;
  } else {
    return invalid("unsupported_address_type");
  }

  return {
    status: "ok",
    version: input[0],
    command: "tcp",
    host,
    port,
    responseHeader: new Uint8Array([input[0], 0]),
    initialPayload: input.slice(offset),
  };
}
