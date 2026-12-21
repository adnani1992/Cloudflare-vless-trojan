const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_SECRET_LENGTH = 512;

export function isValidUuid(value) {
  return typeof value === "string" && UUID_RE.test(value);
}

function isValidDnsName(hostname) {
  if (typeof hostname !== "string" || hostname.length < 1 || hostname.length > 253) return false;
  if (hostname.endsWith(".")) hostname = hostname.slice(0, -1);
  const labels = hostname.split(".");
  return labels.every((label) =>
    label.length >= 1 &&
    label.length <= 63 &&
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(label)
  );
}

function isStrictIpv4(hostname) {
  const parts = hostname.split(".");
  return parts.length === 4 && parts.every((part) =>
    /^(0|[1-9][0-9]{0,2})$/.test(part) && Number(part) <= 255
  );
}

export function parseProxyEndpoint(input) {
  if (typeof input !== "string" || input.length === 0 || input.length > 300) return null;
  if (input !== input.trim() || /[\s/@?#]/.test(input) || input.includes("://")) return null;

  let url;
  try {
    url = new URL(`tcp://${input}`);
  } catch {
    return null;
  }

  if (url.username || url.password || url.pathname !== "" || url.search || url.hash) return null;
  const rawHost = url.hostname;
  const host = rawHost.startsWith("[") && rawHost.endsWith("]")
    ? rawHost.slice(1, -1)
    : rawHost;

  const isIpv6 = host.includes(":");
  const looksLikeIpv4 = /^\d+(?:\.\d+){3}$/.test(host);
  const validHost = isIpv6
    ? rawHost.startsWith("[") && rawHost.endsWith("]")
    : (looksLikeIpv4 ? isStrictIpv4(host) : isValidDnsName(host));
  if (!validHost) return null;

  const port = url.port === "" ? 443 : Number(url.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  return Object.freeze({ host: host.toLowerCase(), port, isIpv6 });
}

export async function constantTimeSecretMatch(candidate, expected) {
  if (typeof candidate !== "string" || typeof expected !== "string") return false;\n  if (candidate.length === 0 || expected.length === 0) return false;
  if (candidate.length > MAX_SECRET_LENGTH || expected.length > MAX_SECRET_LENGTH) return false;

  const encoder = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(candidate)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  const left = new Uint8Array(a);
  const right = new Uint8Array(b);
  let difference = 0;
  for (let i = 0; i < left.length; i += 1) difference |= left[i] ^ right[i];
  return difference === 0 && candidate.length === expected.length;
}
