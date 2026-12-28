import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createDatabaseSeed } from "./seed.mjs";
import { hashToken } from "./auth.mjs";
import { transact } from "./auction.mjs";

const start = Date.parse("2030-01-01T12:00:00Z");
function seed() {
  const d = createDatabaseSeed();
  d.users = ["desk","one","two","three"].map(id => ({
    id, name:id, email:id+"@example.org", status:"active", role:id === "desk" ? "admin" : "customer",
  }));
  d.sessions = d.users.map(u => ({userId:u.id, tokenHash:hashToken(u.id),expiresAt:"2099-01-01T00:00:00Z"}));
  return d;
}
const lot = (now, id="lot") => ({id, car:"Mercedes AMG", image:"/cars-hero/mercedes-night.jpg", startingPrice:20000, increment:100, reservePrice:20100,
  lifecycle:"scheduled", closesAt:new Date(now + 110000).toISOString(), bids:0});
const launch = {mode:"live",previous:"off",sessionId:null};
const first = {lotId:"lot",amountMinor:2000000,key:"request-0000000001"};
test("scheduled lot, deadline, private reserve, early closing and final expiry", () => {
  const d = seed();
  d.auctions = [lot(start), {...lot(start,"later"), opensAt:new Date(start+50000).toISOString()}];
  d.applications = [{kind:"auction",userId:"one",status:"approved"}];
  const run = (time,cmd,body,uid="desk") => transact(d,hashToken(uid),cmd,body,start+time);
  run(0,"control",launch);
  const later = {...first, lotId:"later",key:"request-0000000003"};
  assert.throws(()=>run(1,"bid",later,"one"),{status:403});
  run(1,"bid",first,"one");
  assert.equal(Date.parse(d.auctions[0].closesAt),start+230000);
  assert.equal(run(50000,"room",{},"one").result.lots[1].live,true);
  run(50001,"control",{mode:"close",lotId:"lot",sessionId:d.sale.id,previous:"live"});
  assert.equal(d.auctions[0].winner,undefined);
  assert.ok(d.sale);
  assert.equal(run(110000,"room",{},"one").result.mode,"off");
  assert.equal(d.sale,null);
  assert.throws(()=>run(110000,"bid",later,"one"),{status:403});
});

test("HTTP application, approval, concurrent bids, retry, switch-off and winner", async t => {
  const dir = mkdtempSync(join(tmpdir(),"auction-test-"));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  process.env.AYAN_DB_FILE = join(dir,"test.json");
  process.env.VERCEL = "1";
  writeFileSync(process.env.AYAN_DB_FILE,JSON.stringify(seed()));
  const {default:handler} = await import("./index.mjs");
  async function call(user,path,body,status=200) {
    const req = Readable.from(body ? [Buffer.from(JSON.stringify(body))] : []);
    Object.assign(req,{method:body?"POST":"GET",url:"/api/"+path,headers:{cookie:"ayan_session="+user,"content-type":"application/json"}});
    let code,result;
    await handler(req,{setHeader(){},writeHead(c){code=c;},end(data){result=JSON.parse(data);}});
    if(status) assert.equal(code,status,path+" "+result?.error);
    return {code,...result};
  }
  const act = (action,payload,status) => call("desk","admin/actions",{action,payload},status);
  const ctrl = (body,status) => call("desk","admin/auction",body,status);
  const room = user => call(user,"auction/room");
  const form = {kind:"auction",data:{applicant:"Test Buyer",email:"other@example.org",phone:"+256700000000",detail:"Kampala"}};
  await call("","applications",form,401);
  await call("one","admin/auction",launch,403);
  const ids = {};
  for (const u of ["one","two","three"]) {
    const {id} = await call(u,"applications",form,201);
    ids[u] = id;
    await call(u,"applications",form,409);
    if (u !== "three") await act("setApplicationStatus",{id,status:"approved"});
  }
  assert.equal((await call("one","me/overview")).applications[0].email,"one@example.org");
  const {result:{id}} = await act("addAuction",{input:lot(Date.now())});
  const bid = {...first,lotId:id};
  await ctrl({...launch,mode:"preview"});
  const preview = await room("one");
  assert.equal(preview.lots.length,1);
  assert.equal((await room("three")).lots.length,0);
  await call("one","auction/bid",bid,403);
  await ctrl({...launch,sessionId:preview.channel,previous:"preview"});
  await act("setAuctionLifecycle",{id,lifecycle:"draft"},409);
  await act("resetAdminState",{},409);
  await call("three","auction/bid",bid,403);
  await call("one","auction/bid",{...bid,amountMinor:1.1},409);
  const users = ["one","two"];
  const results = await Promise.all(users.map(u=>call(u,"auction/bid",bid,0)));
  assert.deepEqual(results.map(r=>r.code).sort(),[200,409]);
  const leader = users[results.findIndex(r=>r.code===200)];
  const other = users.find(u=>u!==leader);
  await call(leader,"auction/bid",bid);
  await call(leader,"auction/bid",{...bid,amountMinor:2010000},409);
  const raise = {...bid,key:"request-0000000002",amountMinor:2010000};
  await call(leader,"auction/bid",raise,409);
  await act("setApplicationStatus",{id:ids[other],status:"suspended"});
  await call(other,"auction/bid",raise,403);
  await act("setApplicationStatus",{id:ids[other],status:"approved"});
  await call(other,"auction/bid",raise);
  assert.doesNotMatch(JSON.stringify(await room(leader)),/reservePrice|userId|@example|request-/);
  assert.deepEqual((await call("","content")).auctions,[]);
  await ctrl({mode:"off",sessionId:preview.channel,previous:"live"});
  await call(other,"auction/bid",raise);
  await call(leader,"auction/bid",{...raise,amountMinor:2020000},403);
  assert.equal((await room(leader)).wins.length,0);
  const win = await room(other);
  assert.equal(win.mode,"off");
  assert.match(win.wins[0].reference,/^AYM-/);
  await call(leader,"auction/handoff",{lotId:id},403);
  await call(other,"auction/handoff",{lotId:id});
  await ctrl({mode:"settle",lotId:id,sessionId:null,previous:"off"});
  assert.equal((await room(other)).wins[0].settled,true);
  const recorded = JSON.parse(readFileSync(process.env.AYAN_DB_FILE));
  assert.equal(recorded.auctionBids.length,2);
  assert.equal(recorded.auctionEvents.filter(e=>e.type==="LOT_CLOSED").length,1);
});

test("Supabase adapter retries a stale snapshot and revalidates after a competing commit", async t => {
  // Exercise the actual PostgREST request/response path against an isolated
  // compare-and-swap fixture. A deployment test must also run the real SQL.
  const state = seed();
  state.auctions=[lot(start)];
  state.applications=["one","two"].map(userId=>({kind:"auction",userId,status:"approved"}));
  transact(state,hashToken("desk"),"control",launch,start);
  const original = {...process.env};
  t.after(()=>{process.env=original;});
  delete process.env.AYAN_DB_FILE;
  process.env.VITE_SUPABASE_URL="https://auction.test";
  process.env.SUPABASE_SECRET_KEY="fixture-key";
  let version=1, conflicts=0;
  const ledger=[];
  t.mock.method(globalThis,"fetch",async (url, options)=>{
    const body=JSON.parse(options.body);
    if (String(url).endsWith("/rpc/auction_snapshot")) {
      return Response.json({state:{...state,auctionBids:ledger.filter(b=>b.key===body.request_key_in)},version,time:start+10});
    }
    assert.ok(String(url).endsWith("/rpc/auction_commit"));
    if (body.expected!==version) {conflicts++;return Response.json(false);}
    state.auctions=body.lots;
    state.sale=body.room;
    ledger.push(body.bid);
    version++;
    return Response.json(true);
  });
  const {createDatabase} = await import("./db.mjs?competition");
  const db=createDatabase();
  const bids=await Promise.allSettled(["one","two"].map(uid=>db.auction(hashToken(uid),"bid",first)));
  assert.equal(bids.filter(b=>b.status==="fulfilled").length,1,JSON.stringify(bids));
  assert.equal(conflicts,1);
  assert.equal(bids.find(b=>b.status==="rejected").reason.status,409);
  assert.equal(ledger.length,1);
  assert.equal(state.auctions[0].bids,1);
});
