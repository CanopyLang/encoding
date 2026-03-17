# canopy/encoding — TODO

## Status: Production Ready (v1.0.0)

TextEncoder/TextDecoder bindings. Multi-charset support (13 charsets), streaming encode/decode.

---

## Features to Add

- [ ] Encoding support for non-UTF-8 charsets (currently TextEncoder only does UTF-8)
- [ ] Blob/ReadableStream integration
- [ ] Charset detection/sniffing from byte sequences
- [ ] BOM detection and handling improvements
- [ ] `fromIanaName` — refactor from if/else chain to Map lookup for cleanliness

---

## Test Improvements

- [ ] Good coverage (12 test groups) — maintain for new additions
- [ ] Add tests for streaming with multi-byte characters split across chunks
- [ ] Add tests for BOM handling edge cases
