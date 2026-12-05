# localnet

A fast network scanner that discovers devices on your local network by sending ping requests and retrieving MAC addresses and manufacturer information.

## Features

- Scans IP ranges using CIDR notation
- Identifies online devices with ping
- Retrieves MAC addresses of discovered devices
- Shows manufacturer information for each device
- Cross-platform support (Windows and Unix-based systems)
- High-performance concurrent scanning

## Requirements

- [Bun](https://bun.sh/) 1.2 or newer
- Network with ARP protocol support
- Administrative/root privileges (required for some operations on certain platforms)

## Usage

Run the scanner with a CIDR notation:

```bash
bunx localnet 192.168.1.0/24
```

The scan uses the subnet that contains the supplied IPv4 address. For example,
`192.168.1.42/24` scans the same hosts as `192.168.1.0/24` (`.1` through `.254`).
An address without a prefix defaults to `/24`. Use `/32` for a single host or `/31`
for both addresses on a point-to-point link.

## Output Format

The output displays discovered devices with the following information:

```
IP Address      MAC Address             Manufacturer
192.168.1.1     34:af:2c:bb:d1:c9       NETGEAR
192.168.1.5     dc:a6:32:01:71:86       Intel Corporate
192.168.1.10    48:65:ee:15:19:ac       Apple, Inc.
```

If the online MAC prefix database is unavailable, the scan still displays IP
and MAC addresses, with `Unknown` in the Manufacturer column.

## Performance

The tool uses concurrent requests with a default batch size of 50 simultaneous operations for optimal performance.

## Dependencies

- Uses the nmap MAC prefixes database to identify device manufacturers
- No external npm packages - relies solely on Bun's built-in APIs

Run the address parsing and range tests with `bun test`.

## License

[MIT License](LICENSE)
