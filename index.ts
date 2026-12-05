#!/usr/bin/env bun

import { hostAddresses, parseCidr } from "./cidr.ts";

const OUI_URL =
  "https://raw.githubusercontent.com/nmap/nmap/refs/heads/master/nmap-mac-prefixes";
const IS_WINDOWS = process.platform === "win32";
const CONCURRENCY = 50;

async function fetchManufacturers() {
  const manufacturers = new Map<string, string>();
  try {
    const response = await fetch(OUI_URL, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const text = await response.text();
    for (const line of text.split("\n")) {
      const entry = /^([0-9a-f]{6})\s+(.+)$/i.exec(line.trim());
      if (entry) manufacturers.set(entry[1].toUpperCase(), entry[2]);
    }
    if (!manufacturers.size) throw new Error("empty manufacturer database");
  } catch (error) {
    console.error(`Could not load MAC manufacturers (${error}). Continuing without vendor names.`);
  }
  return manufacturers;
}

function getManufacturer(mac: string, manufacturers: Map<string, string>) {
  const oui = mac.replace(/:/g, "").slice(0, 6).toUpperCase();
  return manufacturers.get(oui) ?? "Unknown";
}

async function pingIP(ip: string) {
  const args = IS_WINDOWS
    ? ["-n", "1", "-w", "1000", ip]
    : ["-c", "1", "-W", "1", ip];
  return (
    (await Bun.spawn(["ping", ...args], {
      stderr: "ignore",
      stdout: "ignore",
    }).exited) === 0
  );
}

async function getMAC(ip: string) {
  try {
    const command = IS_WINDOWS ? ["arp", "-a", ip] : ["arp", "-n", ip];
    const proc = Bun.spawn(command, {
      stdout: "pipe",
      stderr: "ignore",
    });
    const output = await new Response(proc.stdout).text();
    if ((await proc.exited) !== 0) return "Not Found";

    const address = ip.replace(/\./g, "\\.");
    const mac = "((?:[\\da-f]{1,2}[:-]){5}[\\da-f]{1,2})";
    const tableRow = new RegExp(`^\\s*${address}\\s+(?:ether\\s+)?${mac}(?:\\s|$)`, "im");
    const bsdRow = new RegExp(`\\(${address}\\)\\s+at\\s+${mac}\\s+on\\b`, "i");
    const match = tableRow.exec(output) ?? bsdRow.exec(output);
    if (!match) return "Not Found";

    return match[1].split(/[:-]/).map((octet) => octet.padStart(2, "0")).join(":");
  } catch {
    return "Error";
  }
}

async function main(cidr: string) {
  const range = parseCidr(cidr);
  const manufacturers = await fetchManufacturers();
  console.log(`Scanning ${range.count} IP addresses...`);
  console.log("IP Address\tMAC Address\t\tManufacturer");

  async function scan(ip: string) {
    if (await pingIP(ip)) {
      const mac = await getMAC(ip);
      const manufacturer = getManufacturer(mac, manufacturers);
      console.log(`${ip}\t${mac}\t${manufacturer}`);
    }
  }

  const batch: string[] = [];
  for (const ip of hostAddresses(range)) {
    batch.push(ip);
    if (batch.length === CONCURRENCY) {
      await Promise.all(batch.map(scan));
      batch.length = 0;
    }
  }
  await Promise.all(batch.map(scan));
}

const cidr = process.argv[2];
if (!cidr) {
  console.error("Usage: localnet <IPv4[/prefix]>");
  process.exitCode = 1;
} else {
  try {
    await main(cidr);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
