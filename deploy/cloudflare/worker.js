import { DurableObject, WorkerEntrypoint } from "cloudflare:workers";

const port = 8787;

// Reachable only through the container's outbound intercept.
export class History extends WorkerEntrypoint {
  async fetch(request) {
    const key = "leuven/living.db";
    if (new URL(request.url).pathname !== "/living.db") return new Response(null, { status: 404 });
    if (request.method === "GET") {
      const file = await this.env.HISTORY.get(key);
      return file
        ? new Response(file.body, { headers: { etag: file.httpEtag, "content-length": String(file.size) } })
        : new Response(null, { status: 404 });
    }
    if (request.method !== "PUT") return new Response(null, { status: 405 });
    const file = await this.env.HISTORY.put(key, request.body, { onlyIf: request.headers });
    return file
      ? new Response(null, { status: 204, headers: { etag: file.httpEtag } })
      : new Response(null, { status: 412 });
  }
}

export class Leuven extends DurableObject {
  async ready(image) {
    const container = this.ctx.container;
    const running = await container.inspect();
    if (running?.image && running.image !== image) {
      // Let the old server flush history before restoring it into the new image.
      container.signal(15);
      await container.monitor();
    }
    await container.interceptOutboundHttp("history.internal", this.ctx.exports.History({}));
    if (!container.running) {
      container.start({
        image,
        instance: "basic",
        enableInternet: true,
        entrypoint: ["node", "deploy/cloudflare/start.mjs"],
        env: {
          PUBLIC_URL: "https://leuven.site",
          TRUST_PROXY: "cloudflare",
          AIRCRAFT_PROVIDER: "adsb.lol",
          DISABLE_ADAPTERS: "^(openwaters|aisstream|aishub)$",
        },
      });
    }
    await container.setInactivityTimeout(30 * 60 * 1000);
    const service = container.getTcpPort(port);
    for (let attempt = 0; attempt < 120; attempt++) {
      try {
        const response = await service.fetch("http://container/api/health", { signal: AbortSignal.timeout(2000) });
        await response.body?.cancel();
        if (response.ok) return service;
      } catch {
        // The container can be running before Node has restored its database and opened the port.
      }
      await scheduler.wait(500);
    }
    throw new Error("Leuven server startup timed out");
  }

  async fetch(request) {
    const container = this.ctx.container;
    const image = container.images.base;
    // The Durable Object can keep its cached port across an image-only deployment.
    if (!container.running || this.image !== image) this.port = undefined;
    if (!this.port) {
      this.starting ??= this.ready(image).finally(() => { this.starting = undefined; });
      this.port = await this.starting;
      this.image = image;
    }
    const service = this.port;
    const url = new URL(request.url);
    url.protocol = "http:";
    url.host = "container";
    try {
      return await service.fetch(new Request(url, request));
    } catch (error) {
      this.port = undefined;
      throw error;
    }
  }
}

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === "www.leuven.site") {
      url.hostname = "leuven.site";
      return Response.redirect(url, 308);
    }
    return env.GAME.getByName("leuven", { locationHint: "weur" }).fetch(request);
  },
};
