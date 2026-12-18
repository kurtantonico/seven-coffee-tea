import { describe, expect, it } from "vitest";
import {
  estimateArrival, featureVector, fitBayesRidge, fitDuration, predictTravel, PRIOR_PREP, trainEta, type EtaSample,
} from "@/lib/eta";

const base = { cups: 2, lines: 1, addons: 0, queueCups: 0, at: new Date("2026-12-15T10:00:00+08:00") };

describe("featureVector", () => {
  it("is [bias, cups, lines, add-ons, queue cups, peak hour, weekend]", () => {
    expect(featureVector({ ...base, at: new Date("2026-12-15T08:15:00+08:00") })).toEqual([1, 2, 1, 0, 0, 1, 0]);
    expect(featureVector({ ...base, cups: 5, lines: 3, addons: 2, queueCups: 7, at: new Date("2026-12-19T15:00:00+08:00") })).toEqual([1, 5, 3, 2, 7, 0, 1]);
  });
});

describe("fitBayesRidge", () => {
  it("returns the prior when there is no history", () => {
    const m = fitBayesRidge([], [], PRIOR_PREP, 4, 3);
    expect(m.w).toEqual(PRIOR_PREP);
    expect(m.n).toBe(0);
    expect(m.sigma).toBe(3);
  });

  it("learns the real weights from enough history", () => {
    const truth = [2, 3, 1, 0.5, 0.4, 4, 0];
    const X: number[][] = [], y: number[] = [];
    for (let i = 0; i < 400; i++) {
      const x = [1, 1 + (i % 9), 1 + (i % 3), i % 4, (i * 7) % 15, i % 5 === 0 ? 1 : 0, 0];
      X.push(x);
      y.push(x.reduce((s, v, k) => s + v * truth[k], 0));
    }
    const m = fitBayesRidge(X, y, PRIOR_PREP, 4, 3);
    m.w.slice(0, 6).forEach((w, k) => expect(w).toBeCloseTo(truth[k], 0));
    expect(m.sigma).toBeLessThan(1);
  });
});

describe("fitDuration", () => {
  it("shrinks a few samples toward the prior", () => {
    expect(fitDuration([], 15, 5).mean).toBe(15);
    const few = fitDuration([25], 15, 5);
    expect(few.mean).toBeGreaterThan(15);
    expect(few.mean).toBeLessThan(25);
    const many = fitDuration(Array(200).fill(25), 15, 5);
    expect(many.mean).toBeCloseTo(25, 0);
  });
});

describe("estimateArrival", () => {
  const model = trainEta([]);
  const now = new Date("2026-12-15T10:00:00+08:00");

  it("only estimates delivery orders that are on their way to the customer", () => {
    expect(estimateArrival({ ...base, fulfilment: "pickup", status: "received", receivedAt: now }, model, now)).toBeNull();
    expect(estimateArrival({ ...base, fulfilment: "delivery", status: "awaiting_payment" }, model, now)).toBeNull();
    expect(estimateArrival({ ...base, fulfilment: "delivery", status: "delivered", receivedAt: now }, model, now)).toBeNull();
  });

  it("adds prep, hand-off and travel, as a range around the middle", () => {
    const e = estimateArrival({ ...base, fulfilment: "delivery", status: "received", receivedAt: now }, model, now)!;
    expect(e.minutes).toBe(Math.round(e.parts.prep + e.parts.handoff + e.parts.travel));
    expect(e.earliest.getTime()).toBeLessThan(e.at.getTime());
    expect(e.latest.getTime()).toBeGreaterThan(e.at.getTime());
    expect(e.earliest.getTime()).toBeGreaterThanOrEqual(now.getTime());
  });

  it("a farther address means a later arrival", () => {
    const near = estimateArrival({ ...base, km: 1, fulfilment: "delivery", status: "received", receivedAt: now }, model, now)!;
    const far = estimateArrival({ ...base, km: 6, fulfilment: "delivery", status: "received", receivedAt: now }, model, now)!;
    expect(far.parts.travel - near.parts.travel).toBeGreaterThan(10);
  });

  it("more cups and a busier queue mean a later arrival", () => {
    const small = estimateArrival({ ...base, fulfilment: "delivery", status: "received", receivedAt: now }, model, now)!;
    const big = estimateArrival({ ...base, cups: 8, queueCups: 12, fulfilment: "delivery", status: "received", receivedAt: now }, model, now)!;
    expect(big.at.getTime()).toBeGreaterThan(small.at.getTime());
  });

  it("counts down: once the rider has left only travel time remains", () => {
    const left = new Date(now.getTime() - 5 * 60_000);
    const e = estimateArrival({ ...base, fulfilment: "delivery", status: "out_for_delivery", receivedAt: new Date(now.getTime() - 30 * 60_000), outAt: left }, model, now)!;
    expect(e.parts.prep).toBe(0);
    expect(e.parts.handoff).toBe(0);
    expect(e.parts.travel).toBeCloseTo(predictTravel(model, 2.5, left) - 5, 5);
  });

  it("never says it has already arrived while the order is still out", () => {
    const longAgo = new Date(now.getTime() - 3 * 3600_000);
    const e = estimateArrival({ ...base, fulfilment: "delivery", status: "out_for_delivery", receivedAt: longAgo, outAt: longAgo }, model, now)!;
    expect(e.at.getTime()).toBeGreaterThan(now.getTime());
  });
});

describe("trainEta", () => {
  it("learns minutes per km from deliveries at different distances", () => {
    const t0 = new Date("2026-12-15T10:00:00+08:00").getTime();
    const samples: EtaSample[] = Array.from({ length: 80 }, (_, i) => {
      const km = 1 + (i % 6);
      return { fulfilment: "delivery" as const, cups: 1, lines: 1, addons: 0, queueCups: 0, km, at: new Date(t0),
        receivedAt: new Date(t0), readyAt: new Date(t0 + 5 * 60_000), outAt: new Date(t0 + 7 * 60_000),
        deliveredAt: new Date(t0 + (7 + 4 + 5 * km) * 60_000) };
    });
    const m = trainEta(samples);
    const at = new Date("2026-12-15T10:00:00+08:00");
    expect(predictTravel(m, 5, at) - predictTravel(m, 1, at)).toBeCloseTo(20, 0);
  });

  it("learns that this shop's riders take longer than the prior", () => {
    const t0 = new Date("2026-12-15T10:00:00+08:00").getTime();
    const samples: EtaSample[] = Array.from({ length: 60 }, (_, i) => ({
      fulfilment: "delivery", cups: 2, lines: 1, addons: 0, queueCups: 0, km: 2,
      at: new Date(t0 + i * 3600_000), receivedAt: new Date(t0), readyAt: new Date(t0 + 8 * 60_000),
      outAt: new Date(t0 + 10 * 60_000), deliveredAt: new Date(t0 + 40 * 60_000),
    }));
    const m = trainEta(samples);
    expect(predictTravel(m, 2, new Date("2026-12-15T10:00:00+08:00"))).toBeGreaterThan(25);
    expect(m.trainedOn).toBe(60);
  });
});
