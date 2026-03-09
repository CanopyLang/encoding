// Canopy Encoding FFI — TextEncoder/TextDecoder bindings
//
// Imported in Encoding.can via:
//   foreign import javascript "external/encoding.js" as EncodingFFI


// ============================================================================
// RESULT CONSTRUCTORS
// ============================================================================

/**
 * Construct an Ok result.
 * @param {*} a - The success value
 * @returns {Object} Ok result
 */
function _Encoding_ok(a) { return __canopy_debug ? { $: 'Ok', a: a } : { $: 0, a: a }; }

/**
 * Construct an Err result.
 * @param {*} a - The error value
 * @returns {Object} Err result
 */
function _Encoding_err(a) { return __canopy_debug ? { $: 'Err', a: a } : { $: 1, a: a }; }


// ============================================================================
// ERROR CONSTRUCTORS
// ============================================================================

/**
 * Construct an InvalidByteSequence error.
 * @param {string} msg - Error message describing the invalid sequence
 * @returns {Object} InvalidByteSequence error value
 */
function _Encoding_invalidByteSequence(msg)
{
	return __canopy_debug ? { $: 'InvalidByteSequence', a: msg } : { $: 0, a: msg };
}

/**
 * Construct an UnsupportedEncoding error.
 * @param {string} encoding - The unsupported encoding name
 * @returns {Object} UnsupportedEncoding error value
 */
function _Encoding_unsupportedEncoding(encoding)
{
	return __canopy_debug ? { $: 'UnsupportedEncoding', a: encoding } : { $: 1, a: encoding };
}

/**
 * Construct an EmptyInput error.
 * @returns {Object} EmptyInput error value
 */
var _Encoding_emptyInput = __canopy_debug ? { $: 'EmptyInput' } : { $: 2 };


// ============================================================================
// ENCODE
// ============================================================================

/**
 * Shared TextEncoder instance for UTF-8 encoding.
 * TextEncoder only supports UTF-8, so one instance suffices.
 */
var _Encoding_encoder = new TextEncoder();

/**
 * Encode a string to UTF-8 bytes.
 * Returns a DataView wrapping the encoded Uint8Array's buffer.
 * @canopy-type String -> Bytes
 * @name encode
 * @param {string} str - The string to encode
 * @returns {DataView} The UTF-8 encoded bytes
 */
function encode(str)
{
	var uint8 = _Encoding_encoder.encode(str);
	return new DataView(uint8.buffer, uint8.byteOffset, uint8.byteLength);
}

/**
 * Encode a string into an existing Bytes buffer using encodeInto.
 * Returns a Task that succeeds with { read, written } or fails with an error.
 * @canopy-type String -> Bytes -> Task Error { read : Int, written : Int }
 * @name encodeInto
 * @param {string} str - The string to encode
 * @param {DataView} buffer - The destination buffer
 * @returns {Task} Task that resolves with read/written counts
 */
var encodeInto = F2(function(str, buffer)
{
	return _Scheduler_binding(function(callback)
	{
		try
		{
			var uint8 = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
			var result = _Encoding_encoder.encodeInto(str, uint8);
			callback(_Scheduler_succeed({ read: result.read, written: result.written }));
		}
		catch(e)
		{
			callback(_Scheduler_fail(_Encoding_invalidByteSequence(e.message)));
		}
	});
});


// ============================================================================
// DECODE
// ============================================================================

/**
 * Decode bytes from a given encoding to a string.
 * @canopy-type String -> Bool -> Bool -> Bytes -> Result Error String
 * @name decodeWith
 * @param {string} encoding - IANA encoding name
 * @param {boolean} fatal - Whether to throw on invalid sequences
 * @param {boolean} ignoreBom - Whether to ignore BOM
 * @param {DataView} bytes - The bytes to decode
 * @returns {Result} Ok string on success, Err on failure
 */
var decodeWith = F4(function(encoding, fatal, ignoreBom, bytes)
{
	try
	{
		var decoder = new TextDecoder(encoding, { fatal: fatal, ignoreBOM: ignoreBom });
		var uint8 = new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
		return _Encoding_ok(decoder.decode(uint8));
	}
	catch(e)
	{
		if (e instanceof RangeError)
		{
			return _Encoding_err(_Encoding_unsupportedEncoding(encoding));
		}
		return _Encoding_err(_Encoding_invalidByteSequence(e.message));
	}
});


// ============================================================================
// STREAMING DECODER
// ============================================================================

/**
 * Create a new streaming TextDecoder for the given encoding.
 * Returns an opaque object containing the TextDecoder instance.
 * @canopy-type String -> StreamDecoder
 * @name newStreamDecoder
 * @param {string} encoding - IANA encoding name
 * @returns {Object} Opaque stream decoder state
 */
function newStreamDecoder(encoding)
{
	return { _decoder: new TextDecoder(encoding, { fatal: false }) };
}

/**
 * Decode a chunk of bytes using a streaming decoder.
 * Returns a tuple of (newDecoder, decodedString). The decoder is reused
 * since TextDecoder maintains internal state for multi-byte sequences.
 * @canopy-type StreamDecoder -> Bytes -> ( StreamDecoder, String )
 * @name decodeChunk
 * @param {Object} state - The stream decoder state
 * @param {DataView} bytes - The chunk to decode
 * @returns {Tuple} (decoder, decoded string)
 */
var decodeChunk = F2(function(state, bytes)
{
	var uint8 = new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	var text = state._decoder.decode(uint8, { stream: true });
	return _Utils_Tuple2(state, text);
});

/**
 * Finish streaming decode, flushing any buffered partial characters.
 * @canopy-type StreamDecoder -> Result Error String
 * @name finishDecode
 * @param {Object} state - The stream decoder state
 * @returns {Result} Ok string on success, Err on failure
 */
function finishDecode(state)
{
	try
	{
		var text = state._decoder.decode();
		return _Encoding_ok(text);
	}
	catch(e)
	{
		return _Encoding_err(_Encoding_invalidByteSequence(e.message));
	}
}


// ============================================================================
// STREAMING ENCODER
// ============================================================================

/**
 * Create a new streaming encoder. Since TextEncoder is stateless for
 * UTF-8 encoding, this is simply a wrapper for consistency with the
 * streaming decoder API.
 * @canopy-type StreamEncoder
 * @name newStreamEncoder
 * @returns {Object} Opaque stream encoder state
 */
var newStreamEncoder = { _encoder: _Encoding_encoder };

/**
 * Encode a chunk of a string to UTF-8 bytes.
 * @canopy-type StreamEncoder -> String -> ( StreamEncoder, Bytes )
 * @name encodeChunk
 * @param {Object} state - The stream encoder state
 * @param {string} str - The string chunk to encode
 * @returns {Tuple} (encoder, encoded bytes)
 */
var encodeChunk = F2(function(state, str)
{
	var uint8 = state._encoder.encode(str);
	var view = new DataView(uint8.buffer, uint8.byteOffset, uint8.byteLength);
	return _Utils_Tuple2(state, view);
});

/**
 * Finish streaming encode. Since UTF-8 encoding is stateless, this
 * returns an empty byte buffer.
 * @canopy-type StreamEncoder -> Bytes
 * @name finishEncode
 * @param {Object} state - The stream encoder state
 * @returns {DataView} Empty bytes (no buffered data for UTF-8)
 */
function finishEncode(state)
{
	return new DataView(new ArrayBuffer(0));
}


// ============================================================================
// UTILITIES
// ============================================================================

/**
 * Get the byte length of a string when encoded as UTF-8.
 * Uses TextEncoder for accuracy without manual calculation.
 * @canopy-type String -> Int
 * @name utf8ByteLength
 * @param {string} str - The string to measure
 * @returns {number} The UTF-8 byte length
 */
function utf8ByteLength(str)
{
	return _Encoding_encoder.encode(str).byteLength;
}

/**
 * Check if a byte sequence is valid UTF-8.
 * Attempts to decode with fatal:true and returns whether it succeeds.
 * @canopy-type Bytes -> Bool
 * @name isValidUtf8
 * @param {DataView} bytes - The bytes to check
 * @returns {boolean} True if valid UTF-8
 */
function isValidUtf8(bytes)
{
	try
	{
		var decoder = new TextDecoder('utf-8', { fatal: true });
		var uint8 = new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
		decoder.decode(uint8);
		return true;
	}
	catch(e)
	{
		return false;
	}
}
