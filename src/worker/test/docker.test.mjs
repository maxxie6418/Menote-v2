import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { dockerBundleOptions } from "../docker/build.mjs";

test("Docker HTTP serves the Web app and preserves session and API guards", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "menote-docker-test-"));
  const instances = [];
  t.after(async () => {
    for (const { runtime, env } of instances) {
      await new Promise((done) => runtime.server.close(done));
      await runtime.drain();
      env.DB.close();
    }
    await rm(directory, { recursive: true, force: true });
  });
  await writeFile(join(directory, "index.html"), "<h1>Menote fixture</h1>");
  const { outputFiles } = await build({ ...dockerBundleOptions, entryPoints: undefined, write: false,
    stdin: { resolveDir: dockerBundleOptions.absWorkingDir, contents: [
      'export { createMenoteServer } from "./server.mjs";',
      'export { scheduledJobs } from "../src/jobs/scheduled.ts";',
      'export { openStorage } from "./storage.mjs";',
      'export { readAccountArchive, downloadAccountArchive } from "./account-archive.mjs";',
      'export { runMobileClipQueue } from "../src/services/mobileClipService.ts";',
    ].join("\n") } });
  const bundle = join(directory, "server.mjs");
  await writeFile(bundle, outputFiles[0].contents);
  const { scheduledJobs, createMenoteServer, openStorage, readAccountArchive, downloadAccountArchive, runMobileClipQueue } =
    await import(pathToFileURL(bundle));
  const origin = "https://menote.example.test";
  async function start(name) {
    const env = { ...await openStorage({}, join(directory, name)), AUTH_PEPPER: "test-pepper-" + name,
      READ_ACCOUNT_ARCHIVE: readAccountArchive, DOWNLOAD_ACCOUNT_ARCHIVE: downloadAccountArchive };
    const runtime = createMenoteServer({ origin, assets: directory, ready: () => Response.json({ status: "ready" }), env });
    instances.push({ runtime, env });
    runtime.server.listen(0, "127.0.0.1");
    await once(runtime.server, "listening");
    return { url: "http://127.0.0.1:" + runtime.server.address().port, db: env.DB, env };
  }
  await assert.rejects(openStorage({ CF_D1_DATABASE_ID: "legacy" }, directory), /retired/);
  const { url, db, env: sourceEnv } = await start("source");
  assert.match(await (await fetch(url + "/notes")).text(), /Menote fixture/);
  assert.equal((await fetch(url + "/api/unknown")).status, 404);
  assert.equal((await fetch(url + "/api/health/live")).status, 200);

  const credentials = JSON.stringify({ username: "docker-owner", password: "DockerFixture2026!" });
  const response = await fetch(url + "/api/auth/bootstrap", {
    method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: credentials,
  });
  assert.equal(response.status, 201);
  const session = response.headers.getSetCookie()[0];
  assert.match(session, /Secure/);
  assert.match(session, /SameSite=Strict/);
  await response.arrayBuffer();
  const cookie = session.split(";")[0];
  assert.equal((await fetch(url + "/api/auth/me", { headers: { Cookie: cookie } })).status, 200);
  const crossOrigin = await fetch(url + "/api/auth/logout", {
    method: "POST", headers: { Origin: "https://other.example.test", Cookie: cookie },
  });
  assert.equal(crossOrigin.status, 403);

  const payload = new Uint8Array([72, 105, 33]);
  const upload = await fetch(url + "/api/attachments", {
    method: "POST", headers: {
      Origin: origin, Cookie: cookie, "Content-Type": "text/plain", "X-File-Extension": ".txt",
    }, body: payload,
  });
  assert.equal(upload.status, 201);
  const { sha256 } = await upload.json();
  const attachment = await fetch(url + "/api/attachments/" + sha256, { headers: { Cookie: cookie } });
  assert.equal(attachment.headers.get("cache-control"), "private, no-store");
  assert.deepEqual(new Uint8Array(await attachment.arrayBuffer()), payload);
  const noteId = crypto.randomUUID();
  const operation = {
    operationId: crypto.randomUUID(), entityId: noteId, entity: "item", action: "upsert",
    userId: "ignored", baseRev: 0, baseMetaRev: 0, contentHash: "fixture-hash", attachmentRefs: [sha256],
    payload: { item: {
      id: noteId, userId: "ignored", type: "note", topicId: null, groupId: null, title: "Docker note",
      tags: [], status: null, attachmentHashes: [sha256], source: "manual", rev: 1, metaRev: 1,
      contentHash: "fixture-hash", pinned: false, starred: false, createdAt: Date.now(),
      updatedAt: Date.now(), deletedAt: null, content: { scope: "plain", markdown: "Docker fixture" },
    } },
  };
  const push = await fetch(url + "/api/sync/push", {
    method: "POST", headers: { Origin: origin, Cookie: cookie, "Content-Type": "application/json" },
    body: JSON.stringify({ deviceId: "docker-device", operations: [operation] }),
  });
  assert.equal((await push.json()).results[0].result, "applied");
  const pull = await fetch(url + "/api/sync/pull?cursor=0", { headers: { Cookie: cookie } });
  assert.ok((await pull.json()).items.some((item) => item.id === noteId));

  const user = await db.prepare("SELECT id FROM users LIMIT 1").first();
  const template = { schemaVersion: 1, id: "example", name: "Article", enabled: true, exclude: [],
    match: { hosts: ["example.com"], paths: [] }, selectors: { title: { selector: "h1", value: "text" }, content: { selector: "article", value: "html" } } };
  await db.prepare("INSERT INTO clip_templates VALUES (?, ?, ?, 1, 1, 1)").bind(template.id, user.id, JSON.stringify(template)).run();
  const tableId = crypto.randomUUID();
  await db.prepare("INSERT INTO items (id,user_id,type,title,content_markdown,tags_json,attachment_hashes_json,source,rev,meta_rev,content_hash,created_at,updated_at) VALUES (?,?,'table','Bookmarks','Rows','[]','[]','manual',1,1,'hash',1,1)").bind(tableId, user.id).run();
  await db.prepare("INSERT INTO raindrop_bindings (user_id,table_item_id,collection_id,created_at,updated_at) VALUES (?,?,21,1,1)").bind(user.id, tableId).run();
  await db.prepare("INSERT INTO raindrop_sync_rows VALUES (?, 'row-one', '123', '{}', 'hash', 'synced', 1)").bind(user.id).run();
  const extraUpload = await fetch(url + "/api/attachments", { method: "POST", headers: {
    Origin: origin, Cookie: cookie, "Content-Type": "text/plain", "X-File-Extension": ".txt",
  }, body: "unreferenced attachment" });
  assert.equal(extraUpload.status, 201);
  const extraHash = (await extraUpload.json()).sha256;
  const download = await fetch(url + "/api/backup/archive/download", { method: "POST", headers: { Origin: origin, Cookie: cookie } });
  assert.equal(download.status, 200);
  assert.equal(download.headers.get("content-type"), "application/zip");
  const zip = await download.arrayBuffer();
  const clean = await start("destination");
  const owner = await fetch(clean.url + "/api/auth/bootstrap", { method: "POST", headers: {
    Origin: origin, "Content-Type": "application/json",
  }, body: JSON.stringify({ username: "new-owner", password: "SeparateFixture!" }) });
  assert.equal(owner.status, 201, await owner.text());
  const restoreCookie = owner.headers.getSetCookie()[0].split(";")[0];
  for (const action of ["verify", "restore", "restore"]) {
    const result = await fetch(clean.url + "/api/backup/archive/" + action, { method: "POST",
      headers: { Origin: origin, Cookie: restoreCookie, "Content-Type": "application/zip" }, body: zip });
    const body = await result.json();
    assert.equal(result.status, 200, JSON.stringify(body));
    assert.equal(body.result.attachments, 2);
    assert.equal(body.result.templates, 1);
  }
  assert.equal((await clean.db.prepare("SELECT collection_id FROM raindrop_bindings").first()).collection_id, 21);
  assert.equal((await clean.db.prepare("SELECT raindrop_id FROM raindrop_sync_rows").first()).raindrop_id, "123");
  assert.equal(await (await fetch(clean.url + "/api/attachments/" + extraHash, { headers: { Cookie: restoreCookie } })).text(), "unreferenced attachment");
  assert.equal((await clean.db.prepare("SELECT title FROM items WHERE id=?").bind(noteId).first()).title, "Docker note");
  assert.equal((await clean.db.prepare("SELECT count(*) AS n FROM clip_templates").first()).n, 1);

  await t.test("mobile shares reach the owner's inbox exactly once", async () => {
    const body = JSON.stringify({ operationId: crypto.randomUUID(), text: "https://example.org/capture", capturedAt: Date.now() });
    const capture = (headers) => fetch(url + "/api/mobile/v1/capture", {
      method: "POST", headers: { "Content-Type": "application/json", ...headers }, body,
    });
    assert.equal((await capture({ Cookie: cookie, Origin: origin })).status, 401);
    const login = await fetch(url + "/api/mobile/v1/login", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: credentials,
    });
    assert.equal(login.status, 200);
    assert.equal(login.headers.get("cache-control"), "no-store");
    assert.equal(login.headers.get("set-cookie"), null);
    const { token } = await login.json();
    const auth = { Authorization: `Bearer ${token}` };
    assert.equal((await fetch(url + "/api/auth/me", { headers: { Cookie: "mn_session=" + token } })).status, 401);
    const stored = await db.prepare("SELECT token_hash FROM mobile_sessions").first();
    assert.match(stored.token_hash, /^[0-9a-f]{64}$/);
    const responses = await Promise.all([capture(auth), capture(auth)]);
    assert.deepEqual(responses.map(result => result.status).sort(), [200, 201]);
    const operationId = JSON.parse(body).operationId;
    const page = await (await fetch(url + "/api/sync/pull?cursor=0", { headers: { Cookie: cookie } })).json();
    const items = page.items.filter(item => item.id === operationId);
    assert.equal(items.length, 1);
    assert.equal(items[0].type, "note");
    assert.equal(items[0].source, "mobile");
    assert.equal(items[0].topicId, null);
    assert.equal(items[0].title, "来自 example.org 的链接");
    assert.match(items[0].content.markdown, /\[打开原链接 · example\.org\]\(<https:\/\/example\.org\/capture>\)/);
    assert.equal((await db.prepare("SELECT count(*) AS n FROM mobile_clip_queue").first()).n, 0);
    assert.equal((await fetch(url + "/api/mobile/v1/logout", { method: "POST", headers: auth })).status, 204);
    assert.equal((await capture(auth)).status, 401);
  });

  await t.test("mobile clip jobs enrich the saved note and preserve edits", async () => {
    const headers = { "Content-Type": "application/json" };
    const login = await fetch(url + "/api/mobile/v1/login", { method: "POST", headers, body: credentials });
    assert.equal(login.status, 200);
    const { token } = await login.json();
    const capture = (text, operationId = crypto.randomUUID()) => fetch(url + "/api/mobile/v1/capture", {
      method: "POST", headers: { ...headers, Authorization: `Bearer ${token}` },
      body: JSON.stringify({ operationId, text, capturedAt: Date.now() }),
    });
    const workspace = async (cursor = 0) => {
      const response = await fetch(url + "/api/sync/pull?cursor=" + cursor, { headers: { Cookie: cookie } });
      return response.json();
    };
    const wechat = "https://mp.weixin.qq.com/s/public-article?tracking=keep-in-note";
    const github = "https://github.com/octocat/Hello-World";
    const articleId = crypto.randomUUID();
    assert.equal((await capture(wechat, articleId)).status, 201);
    assert.equal((await capture(wechat, articleId)).status, 200);
    const readme = await capture(github);
    assert.equal(readme.status, 201);
    const { itemId: readmeId } = await readme.json();
    const before = await workspace();
    const article = before.items.find(item => item.id === articleId);
    assert.equal(article.rev, 1);
    assert.match(article.content.markdown, /tracking=keep-in-note/);

    let requests = 0;
    const outbound = async (target, options) => {
      requests++;
      assert.equal(options.redirect, "error");
      assert.equal(options.credentials, "omit");
      if (target.hostname === "api.github.com") {
        assert.equal(target.href, "https://api.github.com/repos/octocat/Hello-World/readme");
        return new Response("<article><h1>README</h1><p>Public repository documentation.</p></article>",
          { headers: { "Content-Type": "application/vnd.github.html+json" } });
      }
      assert.equal(target.href, "https://mp.weixin.qq.com/s/public-article");
      const change = {
        ...operation, operationId: crypto.randomUUID(), entityId: articleId,
        baseRev: article.rev, baseMetaRev: article.metaRev, contentHash: "edited-mobile-note", attachmentRefs: [],
        payload: { item: { ...article, title: "我的标题", contentHash: "edited-mobile-note",
          content: { scope: "plain", markdown: article.content.markdown + "\n我的备注\n" } } },
      };
      const edited = await fetch(url + "/api/sync/push", {
        method: "POST", headers: { ...headers, Origin: origin, Cookie: cookie },
        body: JSON.stringify({ deviceId: "docker-device", operations: [change] }),
      });
      assert.equal((await edited.json()).results[0].result, "applied");
      return new Response(
        '<meta property="og:title" content="原文章标题"><div id="js_content">' +
        '<p>公开文章的<strong>正文</strong>。</p><script>omitted()</script>' +
        '<p><a href="javascript:alert(1)">保留链接文本</a><img data-src="https://mmbiz.qpic.cn/image" alt="插图"></p></div>',
        { headers: { "Content-Type": "text/html; charset=utf-8" } },
      );
    };
    await Promise.all([runMobileClipQueue(db, outbound), runMobileClipQueue(db, outbound)]);
    const after = await workspace(before.nextCursor);
    assert.deepEqual(after.items.map(item => item.id).sort(), [articleId, readmeId].sort());
    const enriched = after.items.find(item => item.id === articleId);
    assert.equal(enriched.title, "我的标题");
    assert.equal(enriched.rev, 3);
    assert.match(enriched.content.markdown, /我的备注[\s\S]*公开文章的\*\*正文\*\*。/);
    assert.match(enriched.content.markdown, /page_title: "原文章标题"/);
    assert.match(enriched.content.markdown, /https:\/\/mmbiz\.qpic\.cn\/image/);
    assert.doesNotMatch(enriched.content.markdown, /javascript|omitted/);
    const readmeNote = after.items.find(item => item.id === readmeId);
    assert.equal(readmeNote.title, "octocat/Hello-World · README");
    assert.equal(readmeNote.metaRev, 2);
    assert.match(readmeNote.content.markdown, /Public repository documentation/);
    assert.equal((await capture(wechat, articleId)).status, 200);
    await runMobileClipQueue(db, outbound);
    assert.equal(requests, 2);
  });

  await t.test("blocked or unsupported mobile links remain in the inbox", async () => {
    const headers = { "Content-Type": "application/json" };
    const login = await fetch(url + "/api/mobile/v1/login", { method: "POST", headers, body: credentials });
    const { token } = await login.json();
    async function capture(text) {
      const response = await fetch(url + "/api/mobile/v1/capture", {
        method: "POST", headers: { ...headers, Authorization: `Bearer ${token}` },
        body: JSON.stringify({ operationId: crypto.randomUUID(), text, capturedAt: Date.now() }),
      });
      assert.equal(response.status, 201);
      return (await response.json()).itemId;
    }
    const blocked = await capture("分享附带的标题\nhttps://mp.weixin.qq.com/s/blocked");
    const metadataOnly = await capture("https://mp.weixin.qq.com/s/title-only");
    const unknown = await capture("https://mp.weixin.qq.com//localhost/s/pretend");
    const privateUrl = await capture("https://127.0.0.1/s/article");
    const nonArticle = await capture("https://github.com/octocat/Hello-World/issues/1");
    const removed = await capture("https://mp.weixin.qq.com/s/removed");
    const deleted = await fetch(url + "/api/sync/push", {
      method: "POST", headers: { ...headers, Origin: origin, Cookie: cookie },
      body: JSON.stringify({ deviceId: "docker-device", operations: [{
        operationId: crypto.randomUUID(), entity: "item", entityId: removed, action: "delete",
        baseRev: 1, baseMetaRev: 1, payload: {},
      }] }),
    });
    assert.equal((await deleted.json()).results[0].result, "applied");
    const urls = [];
    const outbound = async (target) => {
      urls.push(target.href);
      if (target.pathname.endsWith("title-only")) {
        return new Response('<h1 id="activity-name">只有标题</h1><div id="js_content"></div>',
          { headers: { "Content-Type": "text/html" } });
      }
      return new Response("Forbidden", { status: 403 });
    };
    await runMobileClipQueue(db, outbound);
    await runMobileClipQueue(db, outbound);
    await runMobileClipQueue(db, outbound);
    assert.deepEqual(urls, ["https://mp.weixin.qq.com/s/blocked", "https://mp.weixin.qq.com/s/title-only"]);
    const page = await (await fetch(url + "/api/sync/pull?cursor=0", { headers: { Cookie: cookie } })).json();
    for (const id of [blocked, unknown, privateUrl, nonArticle]) {
      const item = page.items.find(note => note.id === id);
      assert.equal(item.rev, 1);
      assert.match(item.content.markdown, /打开原链接/);
    }
    const blockedNote = page.items.find(item => item.id === blocked);
    assert.equal(blockedNote.title, "分享附带的标题");
    assert.match(blockedNote.content.markdown, /> 分享附带的标题/);
    assert.equal(page.items.find(item => item.id === metadataOnly).title, "只有标题");
    assert.equal((await db.prepare("SELECT count(*) AS n FROM mobile_clip_queue").first()).n, 0);
  });

  await t.test("the mobile workspace reuses account-scoped pull with a separately authorized session", async () => {
    const pull = (headers, cursor = "0") => fetch(url + "/api/mobile/v1/workspace/pull?cursor=" + cursor, { headers });
    const login = async (workspace) => {
      const response = await fetch(url + "/api/mobile/v1/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...JSON.parse(credentials), workspace }),
      });
      assert.equal(response.status, 200);
      return { Authorization: "Bearer " + (await response.json()).token };
    };
    assert.equal((await pull({ Cookie: cookie })).status, 401);
    const captureOnly = await login(undefined);
    assert.equal((await pull(captureOnly)).status, 403);
    const auth = await login(true);
    assert.equal((await pull(auth, "invalid")).status, 400);

    const ownTopic = crypto.randomUUID();
    const foreignTopic = crypto.randomUUID();
    const otherId = crypto.randomUUID();
    await db.batch([
      db.prepare("INSERT INTO users (id, username, role, created_at) VALUES (?, ?, 'member', ?)")
        .bind(otherId, "mobile-other", Date.now()),
      db.prepare("INSERT INTO topic_nodes (id, user_id, name, depth) VALUES (?, ?, 'Other topic', 0)").bind(foreignTopic, otherId),
      db.prepare("INSERT INTO topic_nodes (id, user_id, name, depth) VALUES (?, ?, 'Own topic', 0)").bind(ownTopic, user.id),
      db.prepare("INSERT INTO sync_log (user_id, entity, entity_id, op, created_at) VALUES (?, 'topic', ?, 'upsert', ?)")
        .bind(otherId, foreignTopic, Date.now()),
      db.prepare("INSERT INTO sync_log (user_id, entity, entity_id, op, created_at) VALUES (?, 'topic', ?, 'upsert', ?)")
        .bind(user.id, ownTopic, Date.now()),
    ]);
    const response = await pull(auth);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    const page = await response.json();
    assert.ok(page.items.some(item => item.id === noteId));
    assert.deepEqual(page.topics.map(topic => topic.id), [ownTopic]);
    assert.equal("settings" in page, false);
    assert.equal("wraps" in page, false);
    const next = await (await pull(auth, page.nextCursor)).json();
    assert.deepEqual(next.items, []);
    assert.deepEqual(next.topics, []);
    assert.equal((await fetch(url + "/api/mobile/v1/logout", { method: "POST", headers: auth })).status, 204);
    assert.equal((await pull(auth)).status, 401);
  });

  await t.test("quick records require explicit write permission and retry without duplicating manual entries", async () => {
    const loginMobile = async (write) => {
      const result = await fetch(url + "/api/mobile/v1/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...JSON.parse(credentials), workspace: true, write }),
      });
      assert.equal(result.status, 200);
      return { Authorization: "Bearer " + (await result.json()).token };
    };
    const create = (headers, record) => fetch(url + "/api/mobile/v1/workspace/create", {
      method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(record),
    });
    const memo = { operationId: crypto.randomUUID(), kind: "memo", title: null, markdown: "Offline #quick-test", createdAt: Date.now() };
    const note = { operationId: crypto.randomUUID(), kind: "note", title: "Quick note", markdown: "A draft body.", createdAt: Date.now() };
    assert.equal((await create({ Cookie: cookie, Origin: origin }, memo)).status, 401);
    assert.equal((await create(await loginMobile(false), memo)).status, 403);
    const auth = await loginMobile(true);
    assert.equal((await create(auth, { ...note, title: "无标题", markdown: " " })).status, 400);
    const deliveries = await Promise.all([create(auth, memo), create(auth, memo), create(auth, note)]);
    assert.deepEqual(deliveries.map(response => response.status).sort(), [200, 201, 201]);
    const page = await (await fetch(url + "/api/mobile/v1/workspace/pull", { headers: auth })).json();
    const records = page.items.filter(item => item.id === memo.operationId || item.id === note.operationId);
    assert.equal(records.length, 2);
    assert.deepEqual(records.find(item => item.id === memo.operationId).tags, ["quick-test"]);
    assert.equal(records.find(item => item.id === note.operationId).content.markdown, note.markdown);
    for (const item of records) {
      assert.equal(item.userId, user.id);
      assert.equal(item.source, "manual");
      assert.equal(item.topicId, null);
    }
  });

  await t.test("scheduled S3 and WebDAV snapshots include all account data", async () => {
    const originalFetch = globalThis.fetch;
    const files = new Map();
    const targets = [];
    // A target already at its limit, plus two more recent interrupted uploads.
    for (const kind of ["s3", "webdav"]) {
      const root = kind === "s3" ? "https://s3.backup.test/backup/menote/" : "https://webdav.backup.test/menote/";
      for (let n = 1; n <= 12; n++) {
        const path = root + `200001${String(n).padStart(2, "0")}T000000000Z-00000001/`;
        files.set(path + "manifest.json", "{}");
        if (n <= 10) files.set(path + "COMPLETE", "fixture");
      }
      files.set(root + "notes/keep.txt", "keep");
    }
    globalThis.fetch = async (url, options) => {
      const req = new Request(url, options);
      const address = new URL(req.url);
      if (!address.hostname.endsWith(".backup.test")) return originalFetch(url, options);
      if (address.hostname === "s3.backup.test") assert.match(req.headers.get("authorization"), /\/s3\/aws4_request/);
      const key = req.url;
      const paths = [...files.keys()].filter(path => path.startsWith(address.origin + "/")).map(path => new URL(path).pathname);
      if (req.method === "GET" && address.searchParams.has("list-type")) {
        const prefix = address.searchParams.get("prefix");
        const entries = paths.map(path => path.slice("/backup/".length)).filter(key => key.startsWith(prefix));
        if (address.searchParams.has("delimiter")) {
          const dirs = [...new Set(entries.map(key => key.slice(0, key.lastIndexOf("/") + 1)))];
          return new Response(`<ListBucketResult>${dirs.map(dir => `<CommonPrefixes><Prefix>${dir}</Prefix></CommonPrefixes>`).join("")}</ListBucketResult>`);
        }
        return new Response(`<ListBucketResult>${entries.map(key => `<Contents><Key>${key}</Key></Contents>`).join("")}</ListBucketResult>`);
      }
      if (req.method === "PROPFIND") {
        const prefix = address.pathname + "/";
        const hrefs = [...new Set(paths.filter(path => path.startsWith(prefix)).map(path => prefix + path.slice(prefix.length).split("/")[0]))];
        return new Response(`<d:multistatus xmlns:d="DAV:">${hrefs.map(href => `<d:response><d:href>${href}</d:href>${address.pathname === "/menote" ? "<d:collection/>" : ""}</d:response>`).join("")}</d:multistatus>`, { status: 207 });
      }
      if (req.method === "HEAD") return new Response(null, { status: files.has(key) ? 200 : 404 });
      if (req.method === "DELETE") { files.delete(key); return new Response(null, { status: 204 }); }
      if (req.method === "MKCOL") return new Response(null, { status: 201 });
      if (req.method === "PUT") { files.set(key, await req.arrayBuffer()); return new Response(null); }
      if (req.method === "GET") return new Response(files.get(key), { status: files.has(key) ? 200 : 404 });
      throw new Error("unexpected backup request");
    };
    try {
      for (const kind of ["s3", "webdav"]) {
        const created = await fetch(url + "/api/backup/targets", { method: "POST",
          headers: { Origin: origin, Cookie: cookie, "Content-Type": "application/json" },
          body: JSON.stringify({ kind, endpoint: "https://" + kind + ".backup.test", bucket: "backup", username: "fixture", secret: "fixture", schedule: "manual" }) });
        assert.equal(created.status, 201);
        const { id } = await created.json();
        targets.push(id);
        await db.prepare("UPDATE backup_targets SET schedule='daily' WHERE id=?").bind(id).run();
      }
      const job = scheduledJobs.find(job => job.name === "backup_push");
      await job.run(sourceEnv);
      const pushed = await db.prepare("SELECT last_pushed_at FROM backup_targets").all();
      assert.ok(pushed.results.every(row => row.last_pushed_at > 0));
      for (const [index, kind] of ["s3", "webdav"].entries()) {
        const remaining = [...files.keys()].filter(path => new URL(path).hostname === kind + ".backup.test");
        assert.equal(remaining.filter(path => path.endsWith("manifest.json")).length, 10);
        assert.ok(remaining.some(path => path.endsWith("/notes/keep.txt")));
        assert.ok(!remaining.some(path => /200001(?:01|11|12)T/.test(path)), "先清理两个未完成快照，再轮替最早的完整快照");
        const marker = remaining.find(path => path.endsWith("/COMPLETE") && !path.includes("/200001"));
        assert.ok(marker);
        const id = marker.split("/").at(-2);
        const response = await fetch(url + "/api/backup/targets/" + targets[index] + "/backups/" + id + "/restore", {
          method: "POST", headers: { Origin: origin, Cookie: cookie },
        });
        assert.equal(response.status, 200);
        assert.equal((await response.json()).attachments, 2);
        const manifest = JSON.parse(new TextDecoder().decode(files.get(marker.replace("COMPLETE", "manifest.json"))));
        assert.equal(manifest.extra.accountExtras.clipTemplates[0].id, template.id);
        assert.equal(manifest.extra.accountExtras.raindrop.rows[0].raindrop_id, "123");
      }
      const count = files.size;
      await job.run(sourceEnv);
      assert.equal(files.size, count);
    } finally { globalThis.fetch = originalFetch; }
  });
});
