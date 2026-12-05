export function parseCidr(cidr: string) {
  const [address, prefix = "24", ...extra] = cidr.split("/");
  const octets = address.split(".");
  if (
    extra.length ||
    octets.length !== 4 ||
    octets.some((octet) => !/^\d{1,3}$/.test(octet) || Number(octet) > 255) ||
    !/^\d{1,2}$/.test(prefix) ||
    Number(prefix) > 32
  ) {
    throw new Error("Expected an IPv4 address with an optional prefix from 0 to 32");
  }

  const ip = octets.reduce((value, octet) => value * 256 + Number(octet), 0);
  const size = 2 ** (32 - Number(prefix));
  const network = Math.floor(ip / size) * size;
  // /31 point-to-point links and /32 single-host ranges use every address.
  const reserved = size > 2 ? 1 : 0;
  return { first: network + reserved, count: size - 2 * reserved };
}

export function* hostAddresses({ first, count }: ReturnType<typeof parseCidr>) {
  for (let ip = first; ip < first + count; ip++) {
    yield `${ip >>> 24}.${(ip >>> 16) & 255}.${(ip >>> 8) & 255}.${ip & 255}`;
  }
}
