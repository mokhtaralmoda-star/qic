import express from "express";
import { createServer, type Server } from "http";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createVehicleCatalogRouter,
  type VehicleCatalogRouterOptions,
} from "./car-catalog";

type SourceCall = { input: string; init: RequestInit };
type SourceHandler = (input: string, init: RequestInit) => Promise<Response>;

function jsonResponse(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json" },
  });
}

async function startTestServer(
  source: SourceHandler,
  options: Omit<VehicleCatalogRouterOptions, "fetcher"> = {}
): Promise<{ baseUrl: string; server: Server }> {
  const app = express();
  app.use(
    "/api/vehicle-catalog",
    createVehicleCatalogRouter({ ...options, fetcher: source })
  );
  const server = createServer(app);
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address();
  if (!address || typeof address === "string")
    throw new Error("test server did not bind");
  return {
    baseUrl: `http://127.0.0.1:${address.port}/api/vehicle-catalog`,
    server,
  };
}

async function stopTestServer(server: Server): Promise<void> {
  await new Promise<void>((resolve, reject) =>
    server.close(error => (error ? reject(error) : resolve()))
  );
}

async function readJson(response: Response): Promise<unknown> {
  return response.json();
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("anonymous public vehicle catalog router", () => {
  it("serves filtered makes locally and sends only the fixed public GET request", async () => {
    const calls: SourceCall[] = [];
    const source: SourceHandler = async (input, init) => {
      calls.push({ input, init });
      return jsonResponse([
        {
          id: "0775",
          name: "Toyota",
          label: "Toyota",
          popular: true,
          group: "Popular",
          count: 12,
          secret: "must-not-leave-source",
        },
      ]);
    };
    const { baseUrl, server } = await startTestServer(source);
    try {
      const response = await fetch(`${baseUrl}/makes`, {
        headers: {
          Authorization: "Bearer should-not-forward",
          Cookie: "session=should-not-forward",
          "X-Custom": "should-not-forward",
        },
      });
      expect(response.status).toBe(200);
      expect(await readJson(response)).toEqual([
        {
          id: "0775",
          name: "Toyota",
          label: "Toyota",
          popular: true,
          group: "Popular",
          count: 12,
        },
      ]);
      expect(calls).toHaveLength(1);
      expect(calls[0]?.input).toBe("https://qic.online/api/v3/makes");
      expect(calls[0]?.init).toMatchObject({
        method: "GET",
        credentials: "omit",
        redirect: "error",
      });
      expect(calls[0]?.init.headers).toEqual({ Accept: "application/json" });
      expect(calls[0]?.init.body).toBeUndefined();
      expect(calls[0]?.init.signal).toBeInstanceOf(AbortSignal);

      const cached = await fetch(`${baseUrl}/makes`);
      expect(cached.status).toBe(200);
      expect(calls).toHaveLength(1);
    } finally {
      await stopTestServer(server);
    }
  });

  it("allows the six documented GET shapes and validates IDs from prior catalog responses", async () => {
    const calls: SourceCall[] = [];
    const source: SourceHandler = async (input, init) => {
      calls.push({ input, init });
      const url = new URL(input);
      switch (url.pathname) {
        case "/api/v3/makes":
          return jsonResponse([{ id: "0775", name: "Toyota" }]);
        case "/api/v3/models":
          return jsonResponse([
            { id: "775039", name: "Land Cruiser", group: "Land Cruiser" },
          ]);
        case "/api/v3/model-props":
          return jsonResponse({
            modelYears: [{ id: 2024, name: "2024", private: "drop" }],
            seats: [{ id: "7", name: "7" }],
            cylinders: [{ id: "1006", name: "6" }],
            private: "drop",
          });
        case "/api/v3/model-years":
          return jsonResponse([{ id: 2024, name: "2024", count: 1 }]);
        case "/api/v3/model-seats":
          return jsonResponse([{ id: "7", name: "7", popular: true }]);
        case "/api/v3/model-cylinders":
          return jsonResponse([{ id: "1006", name: "6", label: "6" }]);
        default:
          throw new Error(`unexpected source path ${url.pathname}`);
      }
    };
    const { baseUrl, server } = await startTestServer(source);
    try {
      expect((await fetch(`${baseUrl}/makes`)).status).toBe(200);
      expect((await fetch(`${baseUrl}/models?makeId=0775`)).status).toBe(200);
      const propsResponse = await fetch(
        `${baseUrl}/model-props?modelId=775039`
      );
      expect(propsResponse.status).toBe(200);
      expect(await readJson(propsResponse)).toEqual({
        modelYears: [{ id: 2024, name: "2024" }],
        seats: [{ id: "7", name: "7" }],
        cylinders: [{ id: "1006", name: "6" }],
      });
      expect(
        (await fetch(`${baseUrl}/model-years?modelId=775039`)).status
      ).toBe(200);
      expect(
        (await fetch(`${baseUrl}/model-seats?modelId=775039&modelYear=2024`))
          .status
      ).toBe(200);
      expect(
        (
          await fetch(
            `${baseUrl}/model-cylinders?modelId=775039&modelYear=2024&seatsId=7`
          )
        ).status
      ).toBe(200);

      const paths = calls.map(call => call.input);
      expect(paths).toEqual([
        "https://qic.online/api/v3/makes",
        "https://qic.online/api/v3/models?makeId=0775",
        "https://qic.online/api/v3/model-props?modelId=775039",
        "https://qic.online/api/v3/model-years?modelId=775039",
        "https://qic.online/api/v3/model-seats?modelId=775039&modelYear=2024",
        "https://qic.online/api/v3/model-cylinders?modelId=775039&modelYear=2024&seatsId=7",
      ]);
      expect(calls.every(call => call.init.method === "GET")).toBe(true);
    } finally {
      await stopTestServer(server);
    }
  });

  it("rejects unknown paths, query keys, methods, and IDs before source access", async () => {
    const source = vi.fn<SourceHandler>(async () =>
      jsonResponse([{ id: "0775", name: "Toyota" }])
    );
    const { baseUrl, server } = await startTestServer(source);
    try {
      expect((await fetch(`${baseUrl}/makes?unexpected=value`)).status).toBe(
        400
      );
      expect((await fetch(`${baseUrl}/models?makeId=0775`)).status).toBe(400);
      expect((await fetch(`${baseUrl}/unknown`)).status).toBe(404);
      expect((await fetch(`${baseUrl}/makes`, { method: "POST" })).status).toBe(
        405
      );
      expect((await fetch(`${baseUrl}/makes`, { method: "HEAD" })).status).toBe(
        405
      );
      expect((await fetch(`${baseUrl}/makes/`)).status).toBe(404);
      expect(source).not.toHaveBeenCalled();

      expect((await fetch(`${baseUrl}/makes`)).status).toBe(200);
      expect((await fetch(`${baseUrl}/models?makeId=999999`)).status).toBe(400);
      expect(
        (await fetch(`${baseUrl}/model-props?modelId=999999`)).status
      ).toBe(400);
      expect(
        (await fetch(`${baseUrl}/model-seats?modelId=0775&modelYear=24`)).status
      ).toBe(400);
      expect(source).toHaveBeenCalledTimes(1);
    } finally {
      await stopTestServer(server);
    }
  });

  it("does not forward malformed upstream data and does not cache a failed response", async () => {
    let attempts = 0;
    const source: SourceHandler = async () => {
      attempts += 1;
      return jsonResponse({ secret: "upstream detail must not be exposed" });
    };
    const { baseUrl, server } = await startTestServer(source);
    try {
      const first = await fetch(`${baseUrl}/makes`);
      expect(first.status).toBe(502);
      expect(await readJson(first)).toEqual({ error: "catalog_unavailable" });
      const second = await fetch(`${baseUrl}/makes`);
      expect(second.status).toBe(502);
      expect(await readJson(second)).toEqual({ error: "catalog_unavailable" });
      expect(attempts).toBe(2);
    } finally {
      await stopTestServer(server);
    }
  });

  it("expires successful cache entries and returns a generic timeout failure", async () => {
    let now = 1_000;
    let calls = 0;
    const source: SourceHandler = async () => {
      calls += 1;
      return jsonResponse([{ id: "0775", name: "Toyota" }]);
    };
    const cacheServer = await startTestServer(source, {
      now: () => now,
      cacheTtlMs: 10,
    });
    try {
      expect((await fetch(`${cacheServer.baseUrl}/makes`)).status).toBe(200);
      expect((await fetch(`${cacheServer.baseUrl}/makes`)).status).toBe(200);
      expect(calls).toBe(1);
      now += 11;
      expect((await fetch(`${cacheServer.baseUrl}/makes`)).status).toBe(200);
      expect(calls).toBe(2);
    } finally {
      await stopTestServer(cacheServer.server);
    }

    const timeoutServer = await startTestServer(
      () => new Promise<Response>(() => undefined),
      { timeoutMs: 20 }
    );
    try {
      const response = await fetch(`${timeoutServer.baseUrl}/makes`);
      expect(response.status).toBe(502);
      expect(await readJson(response)).toEqual({
        error: "catalog_unavailable",
      });
    } finally {
      await stopTestServer(timeoutServer.server);
    }
  });
});
