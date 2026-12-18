/**
 * Delivery arrival estimate, after the approach GrabFood describes for its food ETAs: split
 * the trip into stages (the shop preparing the order, handing it to the rider, the ride
 * itself), learn each stage from the shop's own history, add them up, and show a range
 * rather than a single minute.
 *
 * - Preparation is a Bayesian ridge regression on the basket (cups, lines, add-ons), how
 *   busy the bar was (cups already in the queue) and the time (peak hours, weekends). The
 *   prior weights below are a barista's rule of thumb, so a new shop with no history still
 *   gets a sensible estimate, and real history pulls the weights toward what actually happens.
 * - Hand-off is a learned average, shrunk toward a prior while there are few samples.
 * - The ride is a second Bayesian ridge regression on road distance (from the customer's map
 *   pin, routed from the café) and rush hour, so a far address gets a later arrival.
 * - While the order moves along, time already spent in a stage is taken off, and the range narrows.
 *
 * Pure functions only, so it is unit tested; `lib/eta-server.ts` feeds it the history.
 */
import type { Fulfilment, OrderStatus } from "./types";

const TZ = "Asia/Manila";
const MIN = 60_000;

/** Prior prep weights (minutes): [bias, per cup, per line, per add-on, per queued cup, peak hour, weekend]. */
export const PRIOR_PREP = [3, 1.5, 0.3, 0.5, 0.6, 2, 1];
const PRIOR_PREP_SIGMA = 3;
const PRIOR_HANDOFF = { mean: 3, sigma: 2 };
/** Prior ride weights (minutes): [bias (parking, finding the gate), per road km, rush hour]. */
export const PRIOR_TRAVEL = [5, 3, 4];
const PRIOR_TRAVEL_SIGMA = 5;
/** Used when an order has no map pin (older orders): a typical trip in the shop's area. */
export const TYPICAL_KM = 2.5;
const RIDGE_LAMBDA = 4;
const MAX_STAGE_MIN = 180; // longer than this is a forgotten status, not a real duration

export type EtaFeatures = { cups: number; lines: number; addons: number; queueCups: number; at: Date; km?: number | null };
export type Duration = { mean: number; sigma: number; n: number };
export type Regression = { w: number[]; sigma: number; n: number };
export type EtaModel = { prep: Regression; handoff: Duration; travel: Regression; trainedOn: number };

export type EtaSample = EtaFeatures & {
  fulfilment: Fulfilment; receivedAt: Date | null; readyAt: Date | null; outAt: Date | null; deliveredAt: Date | null;
};

export type EtaInput = Omit<EtaFeatures, "at"> & {
  fulfilment: Fulfilment; status: OrderStatus; at?: Date;
  receivedAt?: Date | null; readyAt?: Date | null; outAt?: Date | null;
};

export type Eta = {
  at: Date; earliest: Date; latest: Date; minutes: number;
  parts: { prep: number; handoff: number; travel: number };
};

function manilaClock(d: Date) {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", hour: "2-digit", hourCycle: "h23" }).formatToParts(d);
  return { hour: Number(p.find((x) => x.type === "hour")!.value), weekday: p.find((x) => x.type === "weekday")!.value };
}

/** Morning, lunch and after-work rushes. */
const isPeak = (hour: number) => (hour >= 7 && hour < 9) || (hour >= 12 && hour < 14) || (hour >= 17 && hour < 19);

/** Ride features: [bias, road km, rush hour]. */
export function travelVector(km: number | null | undefined, at: Date): number[] {
  return [1, km ?? TYPICAL_KM, isPeak(manilaClock(at).hour) ? 1 : 0];
}

export function featureVector(f: EtaFeatures): number[] {
  const { hour, weekday } = manilaClock(f.at);
  return [1, f.cups, f.lines, f.addons, f.queueCups, isPeak(hour) ? 1 : 0, weekday === "Sat" || weekday === "Sun" ? 1 : 0];
}

/** Solves A·x = b by Gaussian elimination with partial pivoting (A is small and well-conditioned by the ridge term). */
function solve(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  const x = Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n];
    for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k];
    x[r] = s / M[r][r];
  }
  return x;
}

/**
 * Bayesian ridge regression with a prior mean: w = (XᵀX + λI)⁻¹ (Xᵀy + λ·prior).
 * With no data it returns the prior; with plenty it converges to least squares.
 */
export function fitBayesRidge(X: number[][], y: number[], prior: number[], lambda: number, priorSigma: number): Regression {
  if (X.length === 0) return { w: [...prior], sigma: priorSigma, n: 0 };
  const d = prior.length;
  const A = Array.from({ length: d }, (_, i) => Array.from({ length: d }, (_, j) => (i === j ? lambda : 0)));
  const b = prior.map((p) => lambda * p);
  X.forEach((x, r) => {
    for (let i = 0; i < d; i++) {
      b[i] += x[i] * y[r];
      for (let j = 0; j < d; j++) A[i][j] += x[i] * x[j];
    }
  });
  const w = solve(A, b);
  const k = 3; // the prior's spread counts as a few pseudo-samples
  const ssr = X.reduce((s, x, r) => s + (y[r] - x.reduce((t, v, i) => t + v * w[i], 0)) ** 2, 0);
  return { w, sigma: Math.sqrt((ssr + k * priorSigma ** 2) / (X.length + k)), n: X.length };
}

/** A stage's average duration, shrunk toward the prior while there are few samples. */
export function fitDuration(samples: number[], priorMean: number, priorSigma: number, k = 5): Duration {
  const n = samples.length;
  const mean = (k * priorMean + samples.reduce((s, v) => s + v, 0)) / (k + n);
  const ss = samples.reduce((s, v) => s + (v - mean) ** 2, 0);
  return { mean, sigma: Math.sqrt((k * priorSigma ** 2 + ss) / (k + n)), n };
}

const minutesBetween = (a: Date | null, b: Date | null) =>
  a && b ? (b.getTime() - a.getTime()) / MIN : null;
const usable = (m: number | null): m is number => m !== null && m > 0 && m <= MAX_STAGE_MIN;

/** Trains the three stages from finished orders. Pickup orders teach preparation too. */
export function trainEta(samples: EtaSample[]): EtaModel {
  const X: number[][] = [], y: number[] = [];
  const handoff: number[] = [];
  const TX: number[][] = [], ty: number[] = [];
  for (const s of samples) {
    const prep = minutesBetween(s.receivedAt, s.readyAt);
    if (usable(prep)) { X.push(featureVector({ ...s, at: s.receivedAt ?? s.at })); y.push(prep); }
    if (s.fulfilment !== "delivery") continue;
    const h = minutesBetween(s.readyAt, s.outAt);
    if (usable(h)) handoff.push(h);
    const t = minutesBetween(s.outAt, s.deliveredAt);
    if (usable(t)) { TX.push(travelVector(s.km, s.outAt!)); ty.push(t); }
  }
  return {
    prep: fitBayesRidge(X, y, PRIOR_PREP, RIDGE_LAMBDA, PRIOR_PREP_SIGMA),
    handoff: fitDuration(handoff, PRIOR_HANDOFF.mean, PRIOR_HANDOFF.sigma),
    travel: fitBayesRidge(TX, ty, PRIOR_TRAVEL, 2, PRIOR_TRAVEL_SIGMA),
    trainedOn: ty.length,
  };
}

export function predictPrep(model: EtaModel, f: EtaFeatures): number {
  const x = featureVector(f);
  return Math.max(2, x.reduce((s, v, i) => s + v * model.prep.w[i], 0));
}

/** Minutes for the ride, from road distance and the time the rider leaves. */
export function predictTravel(model: EtaModel, km: number | null | undefined, at: Date): number {
  const x = travelVector(km, at);
  return Math.max(3, x.reduce((s, v, i) => s + v * model.travel.w[i], 0));
}

const ACTIVE: OrderStatus[] = ["received", "preparing", "ready", "out_for_delivery"];

/**
 * When a delivery order should reach the customer. Null for pickup orders, for orders not yet
 * paid or confirmed, and for finished or cancelled ones.
 */
export function estimateArrival(input: EtaInput, model: EtaModel, now: Date): Eta | null {
  if (input.fulfilment !== "delivery" || !ACTIVE.includes(input.status)) return null;
  const since = (d?: Date | null) => (d ? Math.max(0, (now.getTime() - d.getTime()) / MIN) : 0);
  const fullPrep = predictPrep(model, { ...input, at: input.receivedAt ?? input.at ?? now });
  const { status } = input;

  // Time left in each stage, never below a minute or two while the stage is still open.
  const prep = status === "received" || status === "preparing" ? Math.max(1, fullPrep - since(input.receivedAt)) : 0;
  const handoff = status === "ready" ? Math.max(1, model.handoff.mean - since(input.readyAt))
    : status === "out_for_delivery" ? 0 : model.handoff.mean;
  // The ride is predicted for when the rider leaves (rush hour matters), from the road distance.
  const leaves = status === "out_for_delivery" && input.outAt ? input.outAt
    : new Date(now.getTime() + (prep + handoff) * MIN);
  const fullTravel = predictTravel(model, input.km, leaves);
  const travel = status === "out_for_delivery" ? Math.max(2, fullTravel - since(input.outAt)) : fullTravel;

  // Uncertainty shrinks with the share of each stage still to go.
  const share = (left: number, full: number) => (left <= 0 ? 0 : Math.min(1, Math.max(0.3, left / full)));
  const sigma = Math.sqrt(
    (model.prep.sigma * share(prep, fullPrep)) ** 2 +
    (model.handoff.sigma * share(handoff, model.handoff.mean)) ** 2 +
    (model.travel.sigma * share(travel, fullTravel)) ** 2,
  );
  const total = prep + handoff + travel;
  const band = Math.max(2, 1.28 * sigma); // ~80% of arrivals fall inside the range
  const at = new Date(now.getTime() + total * MIN);
  return {
    at, minutes: Math.round(total), parts: { prep, handoff, travel },
    earliest: new Date(Math.max(now.getTime() + MIN, at.getTime() - band * MIN)),
    latest: new Date(at.getTime() + band * MIN),
  };
}

/** The estimate before ordering (checkout): as if the order were confirmed now. */
export function previewArrival(f: Omit<EtaFeatures, "at">, model: EtaModel, now: Date): Eta {
  return estimateArrival({ ...f, fulfilment: "delivery", status: "received", receivedAt: now, at: now }, model, now)!;
}
