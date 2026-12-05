import { expect, test } from "bun:test";
import { hostAddresses, parseCidr } from "./cidr.ts";

test("starts at the network boundary and skips network and broadcast addresses", () => {
  const hosts = [...hostAddresses(parseCidr("192.168.1.42/24"))];
  expect(hosts).toHaveLength(254);
  expect(hosts[0]).toBe("192.168.1.1");
  expect(hosts.at(-1)).toBe("192.168.1.254");
  expect(parseCidr("192.168.1.42")).toEqual(parseCidr("192.168.1.0/24"));
});

test("handles /31 and /32 at the top of the IPv4 address space", () => {
  expect([...hostAddresses(parseCidr("255.255.255.255/31"))]).toEqual([
    "255.255.255.254",
    "255.255.255.255",
  ]);
  expect([...hostAddresses(parseCidr("192.168.1.42/32"))]).toEqual([
    "192.168.1.42",
  ]);
});

test("keeps wide ranges lazy and counts their hosts without signed overflow", () => {
  expect(parseCidr("128.0.0.1/1")).toEqual({ first: 2147483649, count: 2147483646 });
  const range = parseCidr("192.168.1.42/0");
  expect(range.count).toBe(4294967294);
  expect(hostAddresses(range).next().value).toBe("0.0.0.1");
});

test.each([
  "",
  "192.168.1",
  "192.168.1.256/24",
  "192..1.42",
  "1.2.3.4.5",
  "192.168.1.42/",
  "192.168.1.42/33",
  "192.168.1.42/-1",
  "192.168.1.42/24junk",
  "192.168.1.42/24/8",
])("rejects malformed input %j", (input) => {
  expect(() => parseCidr(input)).toThrow("Expected an IPv4 address");
});
