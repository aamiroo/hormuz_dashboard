import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cacheGet, cacheSet } from "../redis.ts";

// These tests use the in-memory fallback (no Redis configured in test env).

describe("cacheGet / cacheSet (memory fallback)", () => {
  it("set then get returns value", async () => {
    await cacheSet("test:key1", { hello: "world" }, 60);
    const val = await cacheGet<{ hello: string }>("test:key1");
    assert.deepEqual(val, { hello: "world" });
  });

  it("get missing key returns null", async () => {
    const val = await cacheGet("test:nonexistent_key_12345");
    assert.equal(val, null);
  });

  it("set with short TTL expires", async () => {
    await cacheSet("test:ttl", "ephemeral", 0); // 0 seconds = immediate expiry
    // Wait a tick for the clock
    await new Promise((r) => setTimeout(r, 10));
    const val = await cacheGet<string>("test:ttl");
    assert.equal(val, null);
  });

  it("overwrites existing key", async () => {
    await cacheSet("test:overwrite", "first", 60);
    await cacheSet("test:overwrite", "second", 60);
    const val = await cacheGet<string>("test:overwrite");
    assert.equal(val, "second");
  });

  it("handles null values gracefully", async () => {
    await cacheSet("test:null", null, 60);
    const val = await cacheGet("test:null");
    // null stored — should come back as null (cache miss) or null (the value)
    // Both are acceptable since cacheGet returns null for miss
    assert.ok(val === null || val === undefined);
  });
});
