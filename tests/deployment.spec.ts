import { test, expect, request } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { blank } from "../lib/model";

test("session flags, origin, large export and logout", async () => {
  const baseURL = process.env.APP_ORIGIN!;
  const origin = new URL(baseURL);
  if (origin.hostname !== "localhost") throw Error("Local test origin required");
  const client = await request.newContext({
    baseURL, ignoreHTTPSErrors: origin.protocol === "https:",
  });
  const password = randomUUID();
  const credentials = {email: randomUUID()+"@example.invalid",password};
  const send = (payload: object, file?: Buffer, source=baseURL) =>
    client.post("/api",{ headers: { origin:source }, multipart: {
      data: JSON.stringify(payload),
      ...(file ? {file:{name:"test.pdf",mimeType:"application/pdf",buffer:file}} : {})
    }});
  try {
    expect((await send({action:"login"},undefined,"https://example.invalid")).status()).toBe(403);
    const response=await send({action:"register",...credentials,code:process.env.INVITE_CODE});
    expect(response.status()).toBe(200);
    const cookie=(await client.storageState()).cookies[0];
    expect(cookie.httpOnly).toBe(true);
    expect(cookie.sameSite).toBe("Lax");
    if(origin.protocol==="https:"){
      expect(cookie.name).toBe("__Host-susu");
      expect(cookie.secure).toBe(true);
    }
    expect((await send({...blank,name:"Test",action:"profile"})).ok()).toBe(true);
    const file=Buffer.alloc(3499999,65);
    file.write("%PDF-1.5");
    const saved=await send({action:"save",area:"Journal",kind:"Daily journal",
      body:"",tags:"",date:"2026-12-01",deadline:"",time:"",status:"To do",priority:"Normal",
      parentId:null,pillarId:null,details:{},title:"Export test",progress:0},file);
    expect(saved.status()).toBe(200);
    const exported=await client.get("/api?export");
    expect(exported.headers()["cache-control"]).toContain("no-store");
    expect((await exported.body()).length).toBeGreaterThan(4500000);
    const record=(await exported.json()).files[0];
    expect(Buffer.from(record.bytes,"base64").equals(file)).toBe(true);
    expect((await (await client.get("/api?file="+record.id)).body()).equals(file)).toBe(true);
    expect((await send({action:"logout"})).ok()).toBe(true);
    expect((await client.storageState()).cookies.length).toBe(0);
    expect((await client.get("/api")).status()).toBe(401);
  } finally {
    await send({...credentials,action:"login"});
    await send({action:"erase",password});
    await client.dispose();
  }
});
