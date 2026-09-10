import { describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { normalizeAisPosition, buildTrafficKpi, emptyVessels } from "../live-providers.ts";
import type { VesselFeature } from "../types.ts";

function makeAisMessage(lat: number, lon: number, mmsi = 123456789) {
  return {
    Message: {
      PositionReport: {
        UserID: mmsi,
        Latitude: lat,
        Longitude: lon,
        Sog: 10,
        TrueHeading: 90,
        Cog: 91,
      },
    },
    MetaData: { ShipName: "TEST VESSEL", ShipType: 80 },
  };
}

describe("normalizeAisPosition", () => {
  it("normal valid position", () => {
    const feature = normalizeAisPosition(makeAisMessage(26, 56));
    assert.ok(feature !== null);
    assert.equal(feature!.geometry.coordinates[0], 56);
    assert.equal(feature!.geometry.coordinates[1], 26);
    assert.equal(feature!.properties.vesselType, "oil_tanker");
    assert.equal(feature!.properties.name, "TEST VESSEL");
  });

  it("rejects latitude out of range", () => {
    assert.equal(normalizeAisPosition(makeAisMessage(91, 56)), null);
    assert.equal(normalizeAisPosition(makeAisMessage(-91, 56)), null);
  });

  it("rejects longitude out of range", () => {
    assert.equal(normalizeAisPosition(makeAisMessage(26, 181)), null);
    assert.equal(normalizeAisPosition(makeAisMessage(26, -181)), null);
  });

  it("rejects NaN coordinates", () => {
    assert.equal(normalizeAisPosition(makeAisMessage(NaN, 56)), null);
    assert.equal(normalizeAisPosition(makeAisMessage(26, NaN)), null);
  });

  it("rejects Infinity coordinates", () => {
    assert.equal(normalizeAisPosition(makeAisMessage(Infinity, 56)), null);
    assert.equal(normalizeAisPosition(makeAisMessage(26, -Infinity)), null);
  });

  it("rejects missing PositionReport", () => {
    assert.equal(normalizeAisPosition({ Message: {} }), null);
  });

  it("rejects non-numeric UserID", () => {
    const msg = { Message: { PositionReport: { UserID: "abc", Latitude: 26, Longitude: 56 } }, MetaData: {} };
    assert.equal(normalizeAisPosition(msg), null);
  });

  it("rejects completely malformed input", () => {
    assert.equal(normalizeAisPosition(null), null);
    assert.equal(normalizeAisPosition(undefined), null);
    assert.equal(normalizeAisPosition("hello"), null);
    assert.equal(normalizeAisPosition(42), null);
    assert.equal(normalizeAisPosition({}), null);
  });

  it("merges with previous vessel data", () => {
    const prev: VesselFeature = {
      type: "Feature",
      geometry: { type: "Point", coordinates: [55, 25] },
      properties: { mmsi: "123456789", name: "OLD NAME", vesselType: "cargo", speedKnots: 8, headingDeg: 45, flag: "SG" },
    };
    const feature = normalizeAisPosition(makeAisMessage(26, 56), prev);
    assert.ok(feature !== null);
    assert.equal(feature!.properties.name, "TEST VESSEL");
    assert.equal(feature!.properties.flag, "SG");
  });

  it("valid position at boundary", () => {
    assert.ok(normalizeAisPosition(makeAisMessage(90, 180)));
    assert.ok(normalizeAisPosition(makeAisMessage(-90, -180)));
  });
});

describe("buildTrafficKpi", () => {
  it("produces valid KPI", () => {
    const kpi = buildTrafficKpi(100);
    assert.equal(kpi.id, "hormuz_traffic");
    assert.equal(kpi.value, 100);
    assert.equal(kpi.unit, "شناور");
    assert.ok(Number.isFinite(kpi.changePct));
  });

  it("calculates change with previous count", () => {
    const kpi = buildTrafficKpi(110, 100);
    assert.equal(kpi.value, 110);
    assert.equal(kpi.changePct, 10);
  });

  it("handles zero previous count", () => {
    const kpi = buildTrafficKpi(50, 0);
    assert.equal(kpi.value, 50);
    assert.equal(kpi.changePct, 0);
  });

  it("handles undefined previous count", () => {
    const kpi = buildTrafficKpi(50);
    assert.equal(kpi.changePct, 0);
  });
});

describe("emptyVessels", () => {
  it("returns valid empty collection", () => {
    const v = emptyVessels();
    assert.equal(v.type, "FeatureCollection");
    assert.equal(v.features.length, 0);
    assert.equal(v.meta.count, 0);
    assert.ok(v.meta.updatedAt);
  });
});
