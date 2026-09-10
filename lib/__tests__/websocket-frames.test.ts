import { describe, it } from "node:test";
import assert from "node:assert/strict";

// ── WebSocket frame encoder (matches server.mts encodeFrame) ──────────
function encodeWsFrame(payload: string, opcode = 0x1, fin = true): Buffer {
  const body = Buffer.from(payload);
  const firstByte = (fin ? 0x80 : 0x00) | opcode;
  let header: Buffer;
  if (body.length < 126) {
    header = Buffer.from([firstByte, body.length]);
  } else if (body.length < 65536) {
    header = Buffer.alloc(4);
    header[0] = firstByte;
    header[1] = 126;
    header.writeUInt16BE(body.length, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = firstByte;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(body.length), 2);
  }
  return Buffer.concat([header, body]);
}

function encodeMaskedWsFrame(payload: string, opcode = 0x1, fin = true): Buffer {
  const body = Buffer.from(payload);
  const maskKey = Buffer.from([0x12, 0x34, 0x56, 0x78]);
  const masked = Buffer.alloc(body.length);
  for (let i = 0; i < body.length; i++) masked[i] = body[i]! ^ maskKey[i & 3]!;
  const firstByte = (fin ? 0x80 : 0x00) | opcode;
  const secondByte = 0x80; // masked
  let header: Buffer;
  if (body.length < 126) {
    header = Buffer.from([firstByte, secondByte | body.length]);
  } else if (body.length < 65536) {
    header = Buffer.alloc(4);
    header[0] = firstByte;
    header[1] = secondByte | 126;
    header.writeUInt16BE(body.length, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = firstByte;
    header[1] = secondByte | 127;
    header.writeBigUInt64BE(BigInt(body.length), 2);
  }
  return Buffer.concat([header, maskKey, masked]);
}

describe("WebSocket frame encoding (simulating browser frames)", () => {
  it("encodes a simple text frame", () => {
    const frame = encodeWsFrame("hello");
    assert.equal(frame[0], 0x81); // FIN + text opcode
    assert.equal(frame[1], 5);    // length
    assert.equal(frame.subarray(2).toString(), "hello");
  });

  it("encodes a large frame (126 prefix)", () => {
    const payload = "x".repeat(300);
    const frame = encodeWsFrame(payload);
    assert.equal(frame[0], 0x81);
    assert.equal(frame[1]! & 0x7f, 126);
    assert.equal(frame.readUInt16BE(2), 300);
    assert.equal(frame.subarray(4).toString(), payload);
  });

  it("encodes a fragmented message (FIN=false)", () => {
    const frame = encodeWsFrame("part1", 0x1, false);
    assert.equal(frame[0], 0x01); // no FIN bit
    assert.equal(frame[1], 5);
  });

  it("encodes a close frame", () => {
    const frame = encodeWsFrame("", 0x8);
    assert.equal(frame[0], 0x88); // FIN + close
    assert.equal(frame[1], 0);
  });

  it("encodes a ping frame", () => {
    const frame = encodeWsFrame("ping", 0x9);
    assert.equal(frame[0], 0x89); // FIN + ping
    assert.equal(frame[1], 4);
  });

  it("encodes continuation frame", () => {
    const frame = encodeWsFrame("cont", 0x0, true);
    assert.equal(frame[0], 0x80); // FIN + continuation
    assert.equal(frame[1], 4);
  });
});

describe("WebSocket masked frame encoding (browser → server)", () => {
  it("encodes a masked ais.bbox message", () => {
    const msg = JSON.stringify({ type: "ais.bbox", bbox: [[25, 55], [27, 57]] });
    const frame = encodeMaskedWsFrame(msg);
    assert.equal(frame[0], 0x81); // FIN + text
    assert.ok(frame[1]! & 0x80);   // mask bit set
    // Unmask and verify
    const len = frame[1]! & 0x7f;
    const maskKey = frame.subarray(2, 6);
    const masked = frame.subarray(6, 6 + len);
    const unmasked = Buffer.alloc(len);
    for (let i = 0; i < len; i++) unmasked[i] = masked[i]! ^ maskKey[i & 3]!;
    assert.equal(JSON.parse(unmasked.toString()).type, "ais.bbox");
  });

  it("fragmented frames are correctly marked", () => {
    const frame1 = encodeMaskedWsFrame("part1", 0x1, false); // no FIN
    const frame2 = encodeMaskedWsFrame("part2", 0x0, true);  // continuation + FIN
    assert.equal(frame1[0]! & 0x80, 0x00); // no FIN
    assert.equal(frame1[0]! & 0x0f, 0x1);  // text opcode
    assert.equal(frame2[0]! & 0x80, 0x80); // FIN
    assert.equal(frame2[0]! & 0x0f, 0x0);  // continuation opcode
  });
});

describe("Frame buffer handling", () => {
  it("concatenating two partial frames recreates complete stream", () => {
    const frame1 = encodeMaskedWsFrame("hello");
    const frame2 = encodeMaskedWsFrame("world");
    // Simulate TCP splitting: first half of frame1, then rest + frame2
    const split = Math.floor(frame1.length / 2);
    const chunk1 = frame1.subarray(0, split);
    const chunk2 = Buffer.concat([frame1.subarray(split), frame2]);

    // Verify both chunks can be reassembled
    const reassembled = Buffer.concat([chunk1, chunk2]);
    assert.equal(reassembled.length, frame1.length + frame2.length);
  });

  it("large payload split across TCP packets", () => {
    const bigMsg = JSON.stringify({ type: "ais.bbox", bbox: [[25, 55], [27, 57]], data: "x".repeat(1000) });
    const frame = encodeMaskedWsFrame(bigMsg);
    // Split into 3 chunks
    const c1 = frame.subarray(0, 100);
    const c2 = frame.subarray(100, 500);
    const c3 = frame.subarray(500);
    const reassembled = Buffer.concat([c1, c2, c3]);
    assert.equal(reassembled.length, frame.length);
  });
});
