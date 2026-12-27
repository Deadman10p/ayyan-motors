// Run after npm run build. All listing requests use fixtures, never a live database.
import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { createVehicleSeed } from "./seed.mjs";
import { servePreview, siteOrigin } from "./preview.mjs";

const cars=createVehicleSeed();
const request={method:"GET",headers:{host:"dealer.example"}};
const origin=siteOrigin(request);
async function render(id, image=false, vehicles=cars,req=request) {
  const response={
    writeHead(status,headers){Object.assign(this,{status,headers})},
    end(body){this.body=body}
  };
  await servePreview(req,response,{read:f=>f({vehicles})},id,image);
  return response;
}

test("production host is an HTTPS origin with or without an explicit scheme",()=>{
  const previous=process.env.VERCEL_PROJECT_PRODUCTION_URL;
  try {
    for(const host of ["motors.example","https://motors.example/"]) {
      process.env.VERCEL_PROJECT_PRODUCTION_URL=host;
      assert.equal(siteOrigin(request),"https://motors.example");
    }
  } finally {
    if(previous===undefined) delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    else process.env.VERCEL_PROJECT_PRODUCTION_URL=previous;
  }
});

test("each listing returns a distinct, public social card without needing JavaScript",async()=>{
  const images=new Set();
  for(const car of cars) {
    const page=await render(car.id);
    assert.equal(page.status,200);
    const html=page.body.toString();
    const head=html.split("</head>")[0];
    assert.ok(head.includes('property="og:url" content="'+origin+'/car/'+car.id+'"'));
    assert.ok(head.includes('property="og:title" content="'+car.name+' — Ayyan Motors"'));
    assert.equal(head.match(/<title>/g).length,1);
    assert.equal(head.match(/property="og:image"/g).length,1);
    assert.ok(html.includes('type="module"'));
    const src=head.match(/property="og:image" content="([^"]+)"/)[1];
    assert.equal(new URL(src).origin,origin);
    assert.equal(new URL(src).pathname,"/vehicle-preview/"+car.id+".jpg");
    assert.ok(head.includes('name="twitter:image" content="'+src+'"'));
    const image=await render(car.id,true);
    assert.equal(image.headers["Content-Type"],"image/jpeg");
    assert.ok(image.body.length<580000);
    const meta=await sharp(image.body).metadata();
    assert.deepEqual([meta.width,meta.height,meta.format],[1200,630,"jpeg"]);
    images.add(image.body.toString("base64"));
  }
  assert.equal(images.size,cars.length);
});

test("a WebP upload is resized, escaped and kept out of HTML",async()=>{
  const data=await sharp({create:{width:300,height:500,channels:3,background:"red"}}).webp().toBuffer();
  const car={...cars[0],name:'Truck "><script>hi</script>',gallery:[{src:"data:image/webp;base64,"+data.toString("base64")}]};
  const html=(await render(car.id,false,[car])).body.toString();
  assert.ok(html.includes("&lt;script&gt;") && !html.includes("data:image/") && !html.includes("<script>hi"));
  const image=await render(car.id,true,[car]);
  const pixel=await sharp(image.body).extract({left:600,top:315,width:1,height:1}).raw().toBuffer();
  assert.ok(pixel[0]>240 && pixel[1]<10);
  const head=await render(car.id,true,[car],{...request,method:"HEAD"});
  assert.equal(head.body,undefined);
  assert.equal(head.headers["Content-Length"],image.body.length);
});

test("missing and unpublished listings expose no listing data",async()=>{
  for(const publication of ["archived","draft"]) {
    const car={...cars[0],publication};
    const page=await render(car.id,false,[car]);
    assert.equal(page.status,404);
    assert.ok(!page.body.toString().includes(car.name));
    assert.equal((await render(car.id,true,[car])).status,404);
  }
  assert.equal((await render("missing",true)).status,404);
});
