import express, {
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response as ExpressResponse,
  type Router,
} from "express";

export const VEHICLE_CATALOG_SOURCE = "https://qic.online/api/v3/";

const CACHE_TTL_MS = 30 * 60 * 1000;
const MAX_CACHE_ENTRIES = 500;
const SOURCE_TIMEOUT_MS = 10_000;
const MAX_SOURCE_BODY_BYTES = 2 * 1024 * 1024;
const MAX_ACTIVE_SOURCE_REQUESTS = 8;
const MAX_OPTION_ID_LENGTH = 32;

const OPTION_METADATA_KEYS = [
  "id",
  "name",
  "label",
  "popular",
  "group",
  "count",
] as const;
type OptionMetadataKey = (typeof OPTION_METADATA_KEYS)[number];

type CatalogOptionId = string | number;
type CatalogOption = {
  id: CatalogOptionId;
  name: string;
  label?: string;
  popular?: boolean;
  group?: string;
  count?: number;
};
type CatalogModelProps = {
  modelYears: CatalogOption[];
  seats: CatalogOption[];
  cylinders: CatalogOption[];
};
type CatalogPayload = CatalogOption[] | CatalogModelProps;

type VehicleCatalogFetcher = (
  input: string,
  init: RequestInit
) => Promise<globalThis.Response>;
type Clock = () => number;

export type VehicleCatalogRouterOptions = {
  fetcher?: VehicleCatalogFetcher;
  now?: Clock;
  cacheTtlMs?: number;
  maxCacheEntries?: number;
  timeoutMs?: number;
  maxActiveSourceRequests?: number;
};

const endpointDefinitions = {
  makes: { sourcePath: "makes", queryKeys: [] as const },
  models: { sourcePath: "models", queryKeys: ["makeId"] as const },
  "model-props": { sourcePath: "model-props", queryKeys: ["modelId"] as const },
  "model-years": { sourcePath: "model-years", queryKeys: ["modelId"] as const },
  "model-seats": {
    sourcePath: "model-seats",
    queryKeys: ["modelId", "modelYear"] as const,
  },
  "model-cylinders": {
    sourcePath: "model-cylinders",
    queryKeys: ["modelId", "modelYear", "seatsId"] as const,
  },
} as const;
type CatalogEndpoint = keyof typeof endpointDefinitions;

class CatalogRequestError extends Error {
  readonly status: 400 | 502 | 503;

  constructor(status: 400 | 502 | 503) {
    super("catalog request rejected");
    this.name = "CatalogRequestError";
    this.status = status;
  }
}

function sendError(
  response: ExpressResponse,
  status: number,
  code: string
): void {
  response.status(status).json({ error: code });
}

function hasRequestBody(request: Request): boolean {
  const contentLength = request.headers["content-length"];
  const transferEncoding = request.headers["transfer-encoding"];
  if (transferEncoding) return true;
  if (Array.isArray(contentLength)) return true;
  return contentLength !== undefined && contentLength !== "0";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isNumericString(
  value: string,
  maxLength = MAX_OPTION_ID_LENGTH
): boolean {
  return (
    value.length > 0 && value.length <= maxLength && /^[0-9]+$/.test(value)
  );
}

function isSourceOptionId(value: unknown): value is CatalogOptionId {
  if (typeof value === "string") return isNumericString(value);
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    String(value).length <= MAX_OPTION_ID_LENGTH
  );
}

function optionIdKey(value: CatalogOptionId): string {
  return typeof value === "number" ? String(value) : value;
}

function sanitizeOption(value: unknown): CatalogOption | null {
  if (
    !isRecord(value) ||
    !isSourceOptionId(value.id) ||
    typeof value.name !== "string" ||
    !value.name
  ) {
    return null;
  }

  const option: CatalogOption = { id: value.id, name: value.name };
  const optionalKeys: readonly OptionMetadataKey[] = [
    "label",
    "popular",
    "group",
    "count",
  ];
  for (const key of optionalKeys) {
    if (!(key in value)) continue;
    const field = value[key];
    if (key === "label" || key === "group") {
      if (typeof field !== "string") return null;
      option[key] = field;
    } else if (key === "popular") {
      if (typeof field !== "boolean") return null;
      option.popular = field;
    } else if (key === "count") {
      if (typeof field !== "number" || !Number.isFinite(field)) return null;
      option.count = field;
    }
  }
  return option;
}

function sanitizeOptionArray(value: unknown): CatalogOption[] | null {
  if (!Array.isArray(value)) return null;
  const result: CatalogOption[] = [];
  for (const item of value) {
    const option = sanitizeOption(item);
    if (!option) return null;
    result.push(option);
  }
  return result;
}

function sanitizeModelProps(value: unknown): CatalogModelProps | null {
  if (!isRecord(value)) return null;
  const modelYears = sanitizeOptionArray(value.modelYears);
  const seats = sanitizeOptionArray(value.seats);
  const cylinders = sanitizeOptionArray(value.cylinders);
  if (!modelYears || !seats || !cylinders) return null;
  return { modelYears, seats, cylinders };
}

function sanitizePayload(
  endpoint: CatalogEndpoint,
  value: unknown
): CatalogPayload | null {
  return endpoint === "model-props"
    ? sanitizeModelProps(value)
    : sanitizeOptionArray(value);
}

function parseExactQuery(
  request: Request,
  allowedKeys: readonly string[]
): Record<string, string> | null {
  const query = request.query as Record<string, unknown>;
  const keys = Object.keys(query);
  if (
    keys.length !== allowedKeys.length ||
    keys.some(key => !allowedKeys.includes(key))
  ) {
    return null;
  }

  const result: Record<string, string> = {};
  for (const key of allowedKeys) {
    const value = query[key];
    if (typeof value !== "string") return null;
    result[key] = value;
  }
  return result;
}

function validateQuery(
  endpoint: CatalogEndpoint,
  query: Record<string, string>
): boolean {
  const isOptionId = (key: string) => isNumericString(query[key] ?? "");
  switch (endpoint) {
    case "makes":
      return Object.keys(query).length === 0;
    case "models":
    case "model-props":
    case "model-years":
      return isOptionId(endpoint === "models" ? "makeId" : "modelId");
    case "model-seats":
      return isOptionId("modelId") && /^[0-9]{4}$/.test(query.modelYear ?? "");
    case "model-cylinders":
      return (
        isOptionId("modelId") &&
        /^[0-9]{4}$/.test(query.modelYear ?? "") &&
        isOptionId("seatsId")
      );
  }
}

function sourceUrl(
  endpoint: CatalogEndpoint,
  query: Record<string, string>
): string {
  const definition = endpointDefinitions[endpoint];
  const url = new URL(definition.sourcePath, VEHICLE_CATALOG_SOURCE);
  for (const key of definition.queryKeys) url.searchParams.set(key, query[key]);
  return url.toString();
}

async function readResponseBody(
  response: globalThis.Response
): Promise<string> {
  if (!response.body) {
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength > MAX_SOURCE_BODY_BYTES)
      throw new CatalogRequestError(502);
    return new TextDecoder().decode(bytes);
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > MAX_SOURCE_BODY_BYTES) {
        await reader.cancel();
        throw new CatalogRequestError(502);
      }
      chunks.push(part.value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

function defaultFetcher(
  input: string,
  init: RequestInit
): Promise<globalThis.Response> {
  return fetch(input, init);
}

class CatalogState {
  private readonly cache = new Map<
    string,
    { value: CatalogPayload; expiresAt: number }
  >();
  private readonly inFlight = new Map<string, Promise<CatalogPayload>>();
  private readonly knownMakes = new Set<string>();
  private readonly knownModels = new Set<string>();
  private readonly knownModelsByMake = new Map<string, Set<string>>();
  private readonly knownModelYears = new Map<string, Set<string>>();
  private readonly knownSeats = new Map<string, Set<string>>();
  private readonly knownSeatsByModelYear = new Map<string, Set<string>>();
  private activeSourceRequests = 0;

  constructor(
    private readonly options: Required<VehicleCatalogRouterOptions>
  ) {}

  private rememberOptionIds(
    target: Set<string>,
    options: readonly CatalogOption[]
  ): void {
    for (const option of options) target.add(optionIdKey(option.id));
  }

  private rememberModelYears(
    modelId: string,
    options: readonly CatalogOption[]
  ): void {
    const years = this.knownModelYears.get(modelId) ?? new Set<string>();
    this.rememberOptionIds(years, options);
    this.knownModelYears.set(modelId, years);
  }

  private rememberSeats(
    modelId: string,
    options: readonly CatalogOption[]
  ): void {
    const seats = this.knownSeats.get(modelId) ?? new Set<string>();
    this.rememberOptionIds(seats, options);
    this.knownSeats.set(modelId, seats);
  }

  private rememberForEndpoint(
    endpoint: CatalogEndpoint,
    query: Record<string, string>,
    payload: CatalogPayload
  ): void {
    if (endpoint === "makes") {
      this.rememberOptionIds(this.knownMakes, payload as CatalogOption[]);
    } else if (endpoint === "models") {
      const makeId = query.makeId;
      const models = this.knownModelsByMake.get(makeId) ?? new Set<string>();
      for (const option of payload as CatalogOption[]) {
        const modelId = optionIdKey(option.id);
        this.knownModels.add(modelId);
        models.add(modelId);
      }
      this.knownModelsByMake.set(makeId, models);
    } else if (endpoint === "model-props") {
      const props = payload as CatalogModelProps;
      this.rememberModelYears(query.modelId, props.modelYears);
      this.rememberSeats(query.modelId, props.seats);
    } else if (endpoint === "model-years") {
      this.rememberModelYears(query.modelId, payload as CatalogOption[]);
    } else if (endpoint === "model-seats") {
      const seats = payload as CatalogOption[];
      const modelYearKey = `${query.modelId}:${query.modelYear}`;
      const byYear =
        this.knownSeatsByModelYear.get(modelYearKey) ?? new Set<string>();
      this.rememberOptionIds(byYear, seats);
      this.knownSeatsByModelYear.set(modelYearKey, byYear);
      this.rememberSeats(query.modelId, seats);
    }
  }

  isKnownQuery(
    endpoint: CatalogEndpoint,
    query: Record<string, string>
  ): boolean {
    if (endpoint === "makes") return true;
    if (endpoint === "models") return this.knownMakes.has(query.makeId);
    if (endpoint === "model-props" || endpoint === "model-years") {
      return this.knownModels.has(query.modelId);
    }
    if (!this.knownModels.has(query.modelId)) return false;
    const modelYears = this.knownModelYears.get(query.modelId);
    if (!modelYears?.has(query.modelYear)) return false;
    if (endpoint === "model-seats") return true;
    const seatsByYear = this.knownSeatsByModelYear.get(
      `${query.modelId}:${query.modelYear}`
    );
    const modelSeats = this.knownSeats.get(query.modelId);
    return Boolean(
      seatsByYear?.has(query.seatsId) || modelSeats?.has(query.seatsId)
    );
  }

  private evictExpired(now: number): void {
    for (const [key, entry] of this.cache) {
      if (entry.expiresAt <= now) this.cache.delete(key);
    }
  }

  private setCache(key: string, value: CatalogPayload, now: number): void {
    this.evictExpired(now);
    if (this.cache.has(key)) this.cache.delete(key);
    while (this.cache.size >= this.options.maxCacheEntries) {
      const oldestKey = this.cache.keys().next().value as string | undefined;
      if (oldestKey === undefined) break;
      this.cache.delete(oldestKey);
    }
    this.cache.set(key, { value, expiresAt: now + this.options.cacheTtlMs });
  }

  async request(
    endpoint: CatalogEndpoint,
    query: Record<string, string>
  ): Promise<CatalogPayload> {
    const key = sourceUrl(endpoint, query);
    const now = this.options.now();
    this.evictExpired(now);
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > now) return cached.value;

    const existing = this.inFlight.get(key);
    if (existing) return existing;
    if (this.activeSourceRequests >= this.options.maxActiveSourceRequests) {
      throw new CatalogRequestError(503);
    }

    const request = this.load(endpoint, query, key);
    this.inFlight.set(key, request);
    return request;
  }

  private async load(
    endpoint: CatalogEndpoint,
    query: Record<string, string>,
    key: string
  ): Promise<CatalogPayload> {
    this.activeSourceRequests += 1;
    const controller = new AbortController();
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      const operation = (async () => {
        const response = await this.options.fetcher(key, {
          method: "GET",
          headers: { Accept: "application/json" },
          credentials: "omit",
          redirect: "error",
          signal: controller.signal,
        });
        if (
          !response.ok ||
          response.redirected ||
          (response.url && response.url !== key)
        ) {
          throw new CatalogRequestError(502);
        }
        const body = await readResponseBody(response);
        let parsed: unknown;
        try {
          parsed = JSON.parse(body) as unknown;
        } catch {
          throw new CatalogRequestError(502);
        }
        const payload = sanitizePayload(endpoint, parsed);
        if (!payload) throw new CatalogRequestError(502);
        this.rememberForEndpoint(endpoint, query, payload);
        this.setCache(key, payload, this.options.now());
        return payload;
      })();
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeout = setTimeout(() => {
          controller.abort();
          reject(new CatalogRequestError(502));
        }, this.options.timeoutMs);
      });
      // Attach a rejection handler so a late fetch failure after a timeout cannot become unhandled.
      void operation.catch(() => undefined);
      return await Promise.race([operation, timeoutPromise]);
    } finally {
      if (timeout) clearTimeout(timeout);
      this.activeSourceRequests -= 1;
      this.inFlight.delete(key);
    }
  }
}

function asyncRoute(handler: RequestHandler): RequestHandler {
  return (request, response, next) => {
    Promise.resolve(handler(request, response, next)).catch(next);
  };
}

function endpointHandler(
  state: CatalogState,
  endpoint: CatalogEndpoint
): RequestHandler {
  return asyncRoute(async (request, response) => {
    if (hasRequestBody(request)) {
      sendError(response, 400, "invalid_request");
      return;
    }
    const query = parseExactQuery(
      request,
      endpointDefinitions[endpoint].queryKeys
    );
    if (
      !query ||
      !validateQuery(endpoint, query) ||
      !state.isKnownQuery(endpoint, query)
    ) {
      sendError(response, 400, "invalid_request");
      return;
    }
    try {
      const payload = await state.request(endpoint, query);
      response.json(payload);
    } catch (error) {
      if (error instanceof CatalogRequestError && error.status === 503) {
        sendError(response, 503, "temporarily_unavailable");
        return;
      }
      sendError(response, 502, "catalog_unavailable");
    }
  });
}

export function createVehicleCatalogRouter(
  suppliedOptions: VehicleCatalogRouterOptions = {}
): Router {
  const options: Required<VehicleCatalogRouterOptions> = {
    fetcher: suppliedOptions.fetcher ?? defaultFetcher,
    now: suppliedOptions.now ?? Date.now,
    cacheTtlMs: suppliedOptions.cacheTtlMs ?? CACHE_TTL_MS,
    maxCacheEntries: suppliedOptions.maxCacheEntries ?? MAX_CACHE_ENTRIES,
    timeoutMs: suppliedOptions.timeoutMs ?? SOURCE_TIMEOUT_MS,
    maxActiveSourceRequests:
      suppliedOptions.maxActiveSourceRequests ?? MAX_ACTIVE_SOURCE_REQUESTS,
  };
  const state = new CatalogState(options);
  const router = express.Router({ caseSensitive: true, strict: true });

  router.use((request, response, next) => {
    if (request.method !== "GET") {
      response.set("Allow", "GET");
      sendError(response, 405, "method_not_allowed");
      return;
    }
    next();
  });

  for (const endpoint of Object.keys(
    endpointDefinitions
  ) as CatalogEndpoint[]) {
    router.get(`/${endpoint}`, endpointHandler(state, endpoint));
  }

  router.use((_request, response) => {
    sendError(response, 404, "not_found");
  });
  router.use(
    (
      _error: unknown,
      _request: Request,
      response: ExpressResponse,
      _next: NextFunction
    ) => {
      if (!response.headersSent)
        sendError(response, 502, "catalog_unavailable");
    }
  );

  return router;
}

export const vehicleCatalogRouter = createVehicleCatalogRouter();
export default vehicleCatalogRouter;
