// Slider settings: limits, the shareable link, and matching to CBO's scored changes.
import { RATES } from "../engine/engine.js";

export const LIMIT = 5;
export const STEP = 0.5;

const clean = (points) => Math.round(Math.max(-LIMIT, Math.min(LIMIT, points)) / STEP) * STEP || 0;

export const noChanges = () => Object.fromEntries(RATES.map((r) => [r, 0]));

// Link format: #rates-0-0-0-20-20-20-20, in tenths of a point. "m" means minus.
export function toHash(changes) {
  if (RATES.every((r) => !changes[r])) return "";
  return "#rates-" + RATES.map((r) => (changes[r] < 0 ? "m" : "") + Math.abs(changes[r]) * 10).join("-");
}

export function fromHash(hash) {
  const parts = /^#rates((?:-m?\d{1,3}){7})$/.exec(hash)?.[1].slice(1).split("-");
  if (!parts) return noChanges();
  return Object.fromEntries(RATES.map((r, i) => [r, clean(Number(parts[i].replace("m", "-")) / 10)]));
}

export const findCboMatch = (rows, changes) =>
  rows.find((row) => RATES.every((r) => (row.changes[r] ?? 0) === (changes[r] ?? 0)));
