import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createDatabaseSeed } from "./seed.mjs";
import { hashToken } from "./auth.mjs";
import sharp from "sharp";

function seed() {
  const d = createDatabaseSeed();
  d.users = ["desk","one","two","three"].map(id => ({
    id, name:id, email:id+"@example.org", status:"active", role:id === "desk" ? "admin" : "customer",
  }));
  d.sessions = d.users.map(u => ({userId:u.id, tokenHash:hashToken(u.id),expiresAt:"2099-01-01T00:00:00Z"}));
  return d;
}

test("Marketplace requires seller and car approval, isolates inventory and enforces ownership", async t => {
  const dir = mkdtempSync(join(tmpdir(),"marketplace-test-"));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  process.env.AYAN_DB_FILE = join(dir,"test.json");
  process.env.VERCEL = "1";
  writeFileSync(process.env.AYAN_DB_FILE,JSON.stringify(seed()));
  const {default:handler} = await import("./index.mjs");
  async function call(user,path,body,status=200,method=body?"POST":"GET") {
    const req = Readable.from(body ? [Buffer.from(JSON.stringify(body))] : []);
    Object.assign(req,{method,url:"/api/"+path,headers:{cookie:"ayan_session="+user,"content-type":"application/json"}});
    let code,result;
    await handler(req,{setHeader(){},writeHead(c){code=c;},end(data){result=JSON.parse(data);}});
    if(status) assert.equal(code,status,path+" "+result?.error);
    return {code,...result};
  }
  const act = (action,payload,status) => call("desk","admin/actions",{action,payload},status);
  const content = async () => (await call("", "content")).vehicles;
  const dealer = await content();
  assert.ok(dealer.length && dealer.every(v=>v.sellerType==="Official dealer"));
  const route = "me/marketplace";
  const form = {kind:"seller",data:{applicant:"Owner",email:"two@example.org",phone:"+256700000000",detail:"Toyota Harrier"}};
  const png = await sharp({create:{width:8,height:8,channels:3,background:"#123456"}}).png().toBuffer();
  const listing = {make:"Toyota",model:"Harrier",type:"SUV",year:2020,km:10420,price:22000,
    gear:"Automatic",color:"Blue",fuel:"Petrol",desc:"One owner",photos:["data:image/png;base64,"+png.toString("base64")],
    id:dealer[0].id,publication:"published",source:"dealer",featured:true,sellerApplicationId:"spoof"};
  await call("","applications",form,401);
  await call("desk","applications",form,403);
  const {id} = await call("one","applications",form,201);
  await call("one","applications",form,409);
  await call("one",route,listing,403);
  await call("one","admin/actions",{action:"setApplicationStatus",payload:{id,status:"approved"}},403);
  const approval = await act("setApplicationStatus",{id,status:"approved"});
  assert.equal(approval.state.applications[0].email,"one@example.org");
  assert.equal((await call("two",route)).status,null);
  await call("one",route,{...listing,photos:["https://example.org/image.jpg"]},400);
  const created = (await call("one",route,listing,201)).listings[0];
  assert.equal(created.publication,"draft");
  assert.deepEqual(await content(),dealer);
  const publish = (status=200) => act("setVehiclePublication",{id:created.id,publication:"published"},status);
  await publish();
  const cars = await content();
  assert.deepEqual(cars.filter(v=>v.source!=="marketplace"),dealer);
  const car = cars.find(v=>v.id===created.id);
  assert.equal(car.source,"marketplace");
  assert.equal(car.featured,false);
  assert.equal(car.sellerApplicationId,undefined);
  assert.match(car.image,/^data:image\/webp;/);
  await act("updateVehicle",{id:created.id,input:{...listing,price:23000,photos:[car.image],availability:"available"}});
  assert.equal((await content()).find(v=>v.id===created.id).source,"marketplace");
  const other = await call("two","applications",form,201);
  await act("setApplicationStatus",{id:other.id,status:"approved"});
  await call("two",route,{id:created.id},403,"DELETE");
  await call("one",route,{id:dealer[0].id},403,"DELETE");
  await act("setApplicationStatus",{id,status:"suspended"});
  assert.deepEqual(await content(),dealer);
  await publish(409);
  await act("setApplicationStatus",{id,status:"approved"});
  assert.deepEqual(await content(),dealer);
  await publish();
  await call("one",route,{id:created.id},200,"DELETE");
  await publish(409);
  assert.deepEqual(await content(),dealer);
});
