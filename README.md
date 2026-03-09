# canopy/encoding

TextEncoder/TextDecoder bindings for converting between strings and byte sequences in various character encodings.

## Overview

This package wraps the browser's [Encoding API](https://developer.mozilla.org/en-US/docs/Web/API/Encoding_API) to provide type-safe conversion between `String` and `Bytes`. It supports UTF-8 encoding and decoding from many legacy character encodings (ISO-8859-1, Windows-1252, Shift_JIS, GBK, and more).

## Installation

```
canopy install canopy/encoding
```

## Quick Start

### Encode a string to UTF-8 bytes

```canopy
import Encoding
import Bytes exposing (Bytes)

utf8Bytes : Bytes
utf8Bytes =
    Encoding.encode "Hello, world!"
```

### Decode UTF-8 bytes back to a string

```canopy
import Encoding

result : Result Encoding.Error String
result =
    Encoding.decode someBytes
```

### Decode from a legacy encoding

```canopy
import Encoding
import Encoding.Charset as Charset

result : Result Encoding.Error String
result =
    Encoding.decodeWith
        { charset = Charset.Windows1252
        , fatal = True
        , ignoreBom = False
        }
        windowsBytes
```

### Check UTF-8 byte length without allocating

```canopy
import Encoding

byteCount : Int
byteCount =
    Encoding.utf8ByteLength "cafe\u{00E9}"  -- 5 (4 ASCII + 1 two-byte char)
```

### Stream large data in chunks

```canopy
import Encoding
import Encoding.Charset as Charset

decodeChunks : List Bytes -> Result Encoding.Error String
decodeChunks chunks =
    let
        decoder =
            Encoding.newStreamDecoder Charset.Utf8

        go dec remaining acc =
            case remaining of
                [] ->
                    Encoding.finishDecode dec
                        |> Result.map (\final -> acc ++ final)

                chunk :: rest ->
                    let
                        ( nextDec, text ) =
                            Encoding.decodeChunk dec chunk
                    in
                    go nextDec rest (acc ++ text)
    in
    go decoder chunks ""
```

## Supported Charsets

| Charset | IANA Name | Description |
|---------|-----------|-------------|
| `Utf8` | utf-8 | Universal encoding (encode and decode) |
| `Utf16Le` | utf-16le | UTF-16 Little Endian |
| `Utf16Be` | utf-16be | UTF-16 Big Endian |
| `Ascii` | us-ascii | US-ASCII (7-bit) |
| `Iso8859_1` | iso-8859-1 | Latin-1, Western European |
| `Windows1252` | windows-1252 | Superset of Latin-1 |
| `Gbk` | gbk | Chinese (simplified) |
| `ShiftJis` | shift_jis | Japanese |
| `EucJp` | euc-jp | Japanese (Unix) |
| `EucKr` | euc-kr | Korean |
| `Iso8859_15` | iso-8859-15 | Latin-9, with Euro sign |
| `Big5` | big5 | Chinese (traditional) |
| `Koi8R` | koi8-r | Russian |

**Note:** Encoding always produces UTF-8. Decoding supports all listed charsets.

## API Reference

### Core Functions

- `encode : String -> Bytes` -- Encode a string to UTF-8 bytes
- `decode : Bytes -> Result Error String` -- Decode UTF-8 bytes to a string
- `decodeWith : DecodeOptions -> Bytes -> Result Error String` -- Decode with encoding options

### Streaming

- `newStreamDecoder : Charset -> StreamDecoder` -- Create a streaming decoder
- `decodeChunk : StreamDecoder -> Bytes -> ( StreamDecoder, String )` -- Decode a chunk
- `finishDecode : StreamDecoder -> Result Error String` -- Flush the decoder
- `newStreamEncoder : StreamEncoder` -- Create a streaming encoder
- `encodeChunk : StreamEncoder -> String -> ( StreamEncoder, Bytes )` -- Encode a chunk
- `finishEncode : StreamEncoder -> Bytes` -- Flush the encoder

### Utilities

- `utf8ByteLength : String -> Int` -- UTF-8 byte length without allocating
- `isValidUtf8 : Bytes -> Bool` -- Check if bytes are valid UTF-8
- `errorToString : Error -> String` -- Human-readable error message
