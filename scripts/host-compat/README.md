# Opt-in MCP schema compatibility

`mcp_schema_bridge.py` wraps a **POSIX stdio** MCP command for clients that reject
boolean schemas in `tools/list` output schemas. It is a maintenance utility, not
a new MCP server registration or a default launcher feature.

```sh
python3 scripts/host-compat/mcp_schema_bridge.py -- SERVER ARGUMENTS
python3 test/mcp_schema_bridge_test.py
```

The observed trigger was Kimi Code 2.2.0 parsing DigitalOcean MCP 1.5.1: five
advertised output schemas contained boolean `true` nodes and the entire tools
list was rejected. The bridge changes those schema nodes to `{}`. Both accept
all JSON values under the [JSON Schema specification](https://json-schema.org/understanding-json-schema/basics).
It retains tool names, input schemas, output constraints, pagination and protocol
negotiation. It never calls a tool itself. Defaults, examples and enum/const data
are not schema positions and remain unchanged; `false` remains `false`.

Only responses correlated to an observed `tools/list` request are transformed.
Other traffic passes through unchanged. Messages have a 16 MiB cap; EOF and
termination close the owned upstream process. Upstream nonzero exit status stays
nonzero. The bridge leaves through `os._exit` after a flush, on every path (B-398, B-404), and its stdin
reader reads fd 0 with `os.read`: a normal interpreter shutdown under a buffered `readline` aborts. A host that closes
stdout ends the session; the upstream process is stopped without a traceback. Credential injection belongs to the caller's existing credential door;
never put a value in an argument or in this script. Stdout carries MCP messages
only, following the [stdio transport contract](https://modelcontextprotocol.io/specification/2025-06-18/basic/transports).
The bridge does not force that revision or emulate a newer protocol.

This is deliberately narrower than a general JSON Schema converter. Remove the
opt-in wrapper after the affected client accepts the original schemas in a fresh
connection. Do not install it globally on every MCP connection or remove output
schemas wholesale. The native before/after acceptance of 2026-10-17 was recorded on
the branch it came from and is not carried here: it names private services. The test
above is the evidence this repository keeps.
