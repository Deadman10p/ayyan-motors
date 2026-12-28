import { randomBytes, randomUUID } from "node:crypto";
import { ApiError } from "./domain.mjs";
import { DEV_ADMIN } from "./seed.mjs";
import { verifyPassword } from "./auth.mjs";

const WINDOW = 120_000;
const MAX = 100_000_000_000; // USD cents
const cents = price => Math.round(price * 100);
const iso = time => new Date(time).toISOString();
const deny = (status, message) => { throw new ApiError(status, message); };
const member = (data, lot) => !!data.sale && lot.saleId === data.sale.id && ["scheduled","live"].includes(lot.lifecycle);
const started = (lot, now) => !lot.opensAt || Date.parse(lot.opensAt) <= now;
const expired = (lot, now) => !(Date.parse(lot.closesAt) > now);
const minimum = lot => lot.bids ? lot.highMinor + cents(lot.increment) : cents(lot.startingPrice);
const met = lot => lot.bids > 0 && lot.highMinor >= cents(lot.reservePrice || 0);
export const application = (data, uid) => data.applications.find(a => a.kind === "auction" && a.userId === uid);

function validLot(lot, now) {
  if (expired(lot, now) || (lot.opensAt && !(Date.parse(lot.opensAt) < Date.parse(lot.closesAt))))
    deny(409, "Choose a future closing time after opening for " + lot.car + ".");
  for (const n of [lot.startingPrice, lot.increment, lot.reservePrice ?? 1]) {
    if (!Number.isSafeInteger(cents(n)) || cents(n) < 1 || cents(n) > MAX || cents(n)/100 !== n)
      deny(400, "Use positive USD amounts with up to two decimal places.");
  }
  if (lot.bids || lot.closedAt) deny(409, "Create a fresh lot for a new sale.");
}

function finish(lot, now, log) {
  lot.lifecycle = "ended";
  lot.status = "Closed";
  lot.closedAt = iso(Math.min(now, Date.parse(lot.closesAt)));
  if (met(lot)) {
    lot.winner = lot.leader;
    lot.reference = "AYM-" + randomBytes(8).toString("hex").toUpperCase();
  }
  log("LOT_CLOSED", lot, { winner: lot.winner, reference: lot.reference, highMinor: lot.highMinor });
}

// A deadline is effective even with no visitors. Materialise transitions on the
// first read or command after it. No standing job, including between sales.
function advance(data, now, log, stop = false) {
  if (!data.sale) return;
  for (const lot of data.auctions.filter(a => member(data, a))) {
    if (data.sale.mode === "live" && started(lot, now) && lot.lifecycle === "scheduled") {
      lot.lifecycle = "live";
      lot.status = "Open";
      log("LOT_OPENED", lot);
    }
    if (stop || expired(lot, now)) {
      if (lot.lifecycle === "live") finish(lot, now, log);
      else {
        delete lot.saleId;
        if (expired(lot, now)) lot.lifecycle = "draft";
      }
    }
  }
  if (!data.auctions.some(a => member(data, a))) {
    log("ROOM_OFF");
    data.sale = null;
  }
}

function control(data, body, now, log) {
  const { mode, lotId } = body;
  if ((data.sale?.id ?? null) !== body.sessionId || (data.sale?.mode ?? "off") !== body.previous)
    deny(409, "This sale has changed. Refresh the auction desk.");
  if (mode === "settle" || mode === "close") {
    const lot = data.auctions.find(a => a.id === lotId);
    if (mode === "close" && lot?.lifecycle === "live" && member(data, lot)) finish(lot, now, log);
    else if (mode === "settle" && lot?.lifecycle === "ended" && lot.reference) {
      lot.lifecycle = "completed";
      log("SETTLED", lot, { reference: lot.reference });
    } else deny(409, "This action is unavailable for this lot.");
    return;
  }
  if (mode === "off") return advance(data, now, log, true);
  if (!["preview", "live"].includes(mode) || data.sale?.mode === "live") deny(409, "End the current sale first.");
  if (data.sale && mode === "preview") deny(409, "Already in preview.");
  const lots = data.auctions.filter(a => a.lifecycle === "scheduled" && (!data.sale || member(data, a)));
  if (!lots.length) deny(409, "Schedule at least one lot first.");
  data.sale = { id: data.sale?.id || randomUUID(), mode };
  for (const lot of lots) {
    validLot(lot, now);
    lot.saleId = data.sale.id;
  }
  log(mode === "preview" ? "PREVIEW" : "ROOM_ON");
}

function place(data, userId, body, now, log) {
  const { lotId, key, amountMinor } = body;
  if (typeof key !== "string" || !/^[a-zA-Z0-9_-]{16,80}$/.test(key)) deny(400, "A bid request ID is required.");
  const prior = data.auctionBids?.find(b => b.userId === userId && b.key === key);
  if (prior) {
    if (prior.lotId !== lotId || prior.amountMinor !== amountMinor) deny(409, "This bid request ID has already been used.");
    return { accepted: true, sequence: prior.sequence };
  }
  const lot = data.auctions.find(a => a.id === lotId);
  if (data.sale?.mode !== "live" || !lot || !member(data,lot) || lot.lifecycle !== "live" || expired(lot, now))
    deny(403, "Bidding is closed.");
  if (application(data, userId)?.status !== "approved") deny(403, "Bidder approval is required.");
  if (lot.leader === userId) deny(409, "You already hold the highest bid.");
  if (!Number.isSafeInteger(amountMinor) || amountMinor < minimum(lot) || amountMinor > MAX)
    deny(409, "Check the new minimum and review your bid again.");
  const bid = { lotId, userId, key, amountMinor, sequence: lot.bids + 1, at: iso(now) };
  const wasMet = met(lot);
  lot.leader = userId;
  lot.highMinor = amountMinor;
  lot.currentBid = amountMinor / 100;
  lot.bids = bid.sequence;
  lot.recent = [bid, ...(lot.recent || [])].slice(0, 12);
  log("BID_ACCEPTED", lot, { sequence: bid.sequence, amountMinor });
  if (!wasMet && met(lot) && lot.reservePrice) log("RESERVE_MET", lot);
  if (Date.parse(lot.closesAt) - now <= WINDOW) {
    lot.closesAt = iso(Date.parse(lot.closesAt) + WINDOW);
    log("TIME_EXTENDED", lot, { closesAt: lot.closesAt });
  }
  (data.auctionBids ??= []).push(bid);
  return { accepted: true, sequence: bid.sequence };
}

function snapshot(data, uid, now) {
  const form = application(data, uid);
  const approved = form?.status === "approved";
  const lots = approved ? data.auctions.filter(a => member(data,a)).map(a => ({
    id: a.id, car: a.car, image: a.image, description: a.description,
    live: a.lifecycle === "live", opensAt: a.opensAt, closesAt: a.closesAt,
    highMinor: a.highMinor, minimum: minimum(a), increment: cents(a.increment),
    leading: a.leader === uid, count: a.bids, reserve: a.reservePrice ? met(a) : null,
    history: (a.recent || []).map(b => ({ sequence:b.sequence, amountMinor:b.amountMinor, at:b.at, mine:b.userId === uid })),
  })) : [];
  const wins = data.auctions.filter(a => a.reference && a.winner === uid).map(a => ({
    id: a.id, car: a.car, amountMinor: a.highMinor, reference: a.reference, settled: a.lifecycle === "completed",
  }));
  return { serverNow: now, status: form?.status, note: form?.notes?.[0]?.text, wins, lots,
    mode: approved ? data.sale?.mode || "off" : "off", channel: approved ? data.sale?.id : undefined };
}

export function transact(data, tokenHash, command, body, now, production = false) {
  const session = data.sessions.find(s => s.tokenHash === tokenHash && Date.parse(s.expiresAt) > now);
  const user = data.users.find(u => u.id === session?.userId && u.status === "active");
  if (!user) deny(401, "Sign in required.");
  const events = [];
  function log(type, lot, details = {}) {
    events.push({ type, saleId: data.sale?.id || lot?.saleId, lotId: lot?.id, actor: user.id, at: iso(now), ...details });
  }
  advance(data, now, log);
  // Expiry must commit even when the subsequent command would be refused.
  if (events.length && command !== "room") return { events, retry:true };
  if (command === "control") {
    if (user.role !== "admin") deny(403, "Administrator access required.");
    if (production && ["preview","live"].includes(body.mode) && data.users.some(u =>
      u.role === "admin" && u.status === "active" && verifyPassword(DEV_ADMIN.password, u.passwordHash)))
      deny(403, "Replace the default administrator password before opening auctions.");
    control(data, body, now, log);
    advance(data, now, log);
    return { events, result:{ ok:true } };
  }
  if (command === "bid") {
    if (user.role !== "customer") deny(403, "Use an approved customer account.");
    return { events, result:place(data, user.id, body, now, log) };
  }
  if (command === "handoff") {
    const lot = data.auctions.find(a => a.id === body.lotId && a.winner === user.id && a.reference && a.lifecycle === "ended");
    if (!lot) deny(403, "No open settlement for this account.");
    if (!lot.handoffAt) {
      lot.handoffAt = iso(now);
      log("WHATSAPP_REQUESTED", lot, { reference:lot.reference });
    }
    return { events, result:{ ok:true } };
  }
  return { events, result:snapshot(data, user.id, now) };
}
