import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { assertRefsOptions, createUnavailableRepoMapRefs, findRepoMapReferences } from "src/core/repo-map/refs.js";
import { refreshRepoMap } from "src/core/repo-map/service.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-repo-map-refs-");

describe("repository map symbol references of a numeric code", () => {
  it("accepts a token that starts with a digit, such as an error code", async () => {
    const root = await temporaryRepository();
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(join(root, "src", "errors.ts"), "export const CODE = 'ERR-00908';\nexport const OTHER = 00908;\n");
    const { map } = await refreshRepoMap({ root });

    const result = await findRepoMapReferences(map, { limit: 20, root, symbol: "00908" });

    expect(result.references.map((reference) => reference.line)).toEqual([1, 2]);
    await expect(findRepoMapReferences(map, { limit: 20, root, symbol: "a b" })).rejects.toThrow(/identifier/u);
  });
});

describe("repository map symbol references inside strings", () => {
  it("marks a line whose only mention is inside a quoted string as a string reference", async () => {
    const root = await temporaryRepository();
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(
      join(root, "src", "svc.ts"),
      [
        "export function getRecords(): number {",
        "  return 1;",
        "}",
        "const total = getRecords();",
        'log("Svc::getRecords SQL error");',
        "const both = getRecords() + 'getRecords';",
        "",
      ].join("\n"),
    );
    const { map } = await refreshRepoMap({ root });

    const result = await findRepoMapReferences(map, { limit: 20, root, symbol: "getRecords" });

    expect(result.references.map(({ kind, line }) => `${line}:${kind}`)).toEqual([
      "1:declaration",
      "4:reference",
      "5:string",
      "6:reference",
    ]);
  });
});

describe("repository map symbol references", () => {
  it("finds declarations, imports and call references across the repository and scopes by target path", async () => {
    const root = await temporaryRepository();
    await mkdir(join(root, "src", "billing"), { recursive: true });
    await mkdir(join(root, "src", "unrelated"), { recursive: true });
    await mkdir(join(root, "test", "unit", "billing"), { recursive: true });

    await writeFile(
      join(root, "src", "billing", "charge.ts"),
      [
        "export function chargeInvoice(invoiceId: string): string {",
        "  const secret = 'api_key = hidden_secret_token_for_chargeInvoice_999';",
        "  return `charged:${invoiceId}`;",
        "}",
        "",
      ].join("\n"),
    );
    await writeFile(
      join(root, "src", "billing", "checkout.ts"),
      [
        "import { chargeInvoice } from './charge.js';",
        "",
        "export function runCheckout(id: string): string {",
        "  return chargeInvoice(id);",
        "}",
        "",
      ].join("\n"),
    );
    await writeFile(
      join(root, "test", "unit", "billing", "charge.test.ts"),
      [
        "import { chargeInvoice } from 'src/billing/charge.js';",
        "export const result = chargeInvoice('inv-1');",
        "",
      ].join("\n"),
    );
    await writeFile(
      join(root, "src", "unrelated", "other.ts"),
      ["export function chargeInvoice(): string {", "  return 'unrelated';", "}", ""].join("\n"),
    );

    const { map } = await refreshRepoMap({ root });

    const scoped = await findRepoMapReferences(map, {
      limit: 20,
      root,
      symbol: "chargeInvoice",
      target: "src/billing/charge.ts",
    });

    expect(scoped).toEqual({
      generator: "harnix",
      limit: 20,
      references: [
        {
          kind: "declaration",
          line: 1,
          path: "src/billing/charge.ts",
          preview: "export function chargeInvoice(invoiceId: string): string {",
        },
        {
          kind: "import",
          line: 1,
          path: "src/billing/checkout.ts",
          preview: "import { chargeInvoice } from './charge.js';",
        },
        {
          kind: "reference",
          line: 4,
          path: "src/billing/checkout.ts",
          preview: "return chargeInvoice(id);",
        },
        {
          kind: "import",
          line: 1,
          path: "test/unit/billing/charge.test.ts",
          preview: "import { chargeInvoice } from 'src/billing/charge.js';",
        },
        {
          kind: "reference",
          line: 2,
          path: "test/unit/billing/charge.test.ts",
          preview: "export const result = chargeInvoice('inv-1');",
        },
      ],
      schemaVersion: 1,
      scope: "project",
      status: "ready",
      symbol: "chargeInvoice",
      target: "src/billing/charge.ts",
      truncated: false,
    });

    const unscoped = await findRepoMapReferences(map, {
      limit: 2,
      root,
      symbol: "chargeInvoice",
    });
    expect(unscoped.references).toHaveLength(2);
    expect(unscoped.truncated).toBe(true);
    expect(unscoped.target).toBeUndefined();
  });

  it("reports not-found, missing and invalid states and validates symbol and path options", async () => {
    const root = await temporaryRepository();
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(join(root, "src", "app.ts"), "export const app = true;\n");
    const { map } = await refreshRepoMap({ root });

    const notFound = await findRepoMapReferences(map, {
      limit: 10,
      root,
      symbol: "app",
      target: "src/missing.ts",
    });
    expect(notFound).toEqual({
      generator: "harnix",
      limit: 10,
      references: [],
      schemaVersion: 1,
      scope: "project",
      status: "not-found",
      symbol: "app",
      target: "src/missing.ts",
      truncated: false,
    });

    expect(createUnavailableRepoMapRefs("missing", { limit: 5, symbol: "app" })).toEqual({
      generator: "harnix",
      hint: "run harnix repo-map --refresh",
      limit: 5,
      references: [],
      schemaVersion: 1,
      scope: "project",
      status: "missing",
      symbol: "app",
      truncated: false,
    });

    await expect(findRepoMapReferences(map, { limit: 10, root, symbol: "bad symbol!" })).rejects.toThrow(
      /valid identifier/i,
    );
    await expect(findRepoMapReferences(map, { limit: 10, root, symbol: "bad symbol!" })).rejects.toThrow(
      /harnix repo-map --query/u,
    );
    await expect(findRepoMapReferences(map, { limit: 0, root, symbol: "app" })).rejects.toThrow(
      /integer between 1 and 20/i,
    );
    await expect(
      findRepoMapReferences(map, { limit: 10, root, symbol: "app", target: "../escape.ts" }),
    ).rejects.toThrow(/exact normalized repository-relative POSIX path/i);
  });
});

describe("repository map symbol references: declarations and paging", () => {
  async function csharpProject(): Promise<string> {
    const root = await temporaryRepository();
    await mkdir(join(root, "Svc"), { recursive: true });
    await writeFile(
      join(root, "Svc", "DepositService.cs"),
      [
        "namespace Svc {",
        "  public partial class DepositService {",
        "    public int Collect(int a) { return a; }",
        "    public int Collect(string a, int b) { return b; }",
        "    public async Task<int> Collect(long a) { return 1; }",
        "    public void Sync() { Collect(1); }",
        "  }",
        "}",
        "",
      ].join("\n"),
    );
    return root;
  }

  it("marks the declaration of every C# method overload and the class, and a call as a reference", async () => {
    const root = await csharpProject();
    const { map } = await refreshRepoMap({ root });

    const method = await findRepoMapReferences(map, { limit: 20, root, symbol: "Collect" });
    const type = await findRepoMapReferences(map, { limit: 20, root, symbol: "DepositService" });

    expect(method.references.map(({ kind, line }) => [line, kind])).toEqual([
      [3, "declaration"],
      [4, "declaration"],
      [5, "declaration"],
      [6, "reference"],
    ]);
    expect(type.references[0]).toMatchObject({ kind: "declaration", line: 2 });
  });

  it("marks a TypeScript class method as a declaration", async () => {
    const root = await temporaryRepository();
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(
      join(root, "src", "order.ts"),
      [
        "export class Order {",
        "  createOrder(id: string): string {",
        "    return id;",
        "  }",
        "}",
        "new Order().createOrder('a');",
        "",
      ].join("\n"),
    );
    const { map } = await refreshRepoMap({ root });

    const result = await findRepoMapReferences(map, { limit: 20, root, symbol: "createOrder" });

    expect(result.references.map(({ kind, line }) => [line, kind])).toEqual([
      [2, "declaration"],
      [6, "reference"],
    ]);
  });

  it("pages through all references with offset and nextOffset", async () => {
    const root = await temporaryRepository();
    await mkdir(join(root, "src"), { recursive: true });
    const calls = Array.from({ length: 7 }, (_, index) => `run(${index});`);
    await writeFile(join(root, "src", "many.ts"), ["export function run(n: number) {}", ...calls, ""].join("\n"));
    const { map } = await refreshRepoMap({ root });

    const first = await findRepoMapReferences(map, { limit: 3, root, symbol: "run" });
    const second = await findRepoMapReferences(map, { limit: 3, offset: first.nextOffset ?? 0, root, symbol: "run" });
    const last = await findRepoMapReferences(map, { limit: 3, offset: second.nextOffset ?? 0, root, symbol: "run" });

    expect(first).toMatchObject({ nextOffset: 3, truncated: true });
    expect(second).toMatchObject({ nextOffset: 6, truncated: true });
    expect([...first.references, ...second.references, ...last.references].map(({ line }) => line)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8,
    ]);
    expect(last).toMatchObject({ truncated: false });
    expect(last).not.toHaveProperty("nextOffset");
    expect((await findRepoMapReferences(map, { limit: 3, root, symbol: "run" })).references).toHaveLength(3);
  });

  it("finds references in every file of a partial class", async () => {
    const root = await csharpProject();
    await writeFile(
      join(root, "Svc", "DepositService.Sync.cs"),
      [
        "namespace Svc {",
        "  public partial class DepositService {",
        "    public void Sync() { Collect(2); }",
        "  }",
        "}",
        "",
      ].join("\n"),
    );
    const { map } = await refreshRepoMap({ root });

    const result = await findRepoMapReferences(map, { limit: 20, root, symbol: "Collect" });

    expect([...new Set(result.references.map(({ path }) => path))].sort()).toEqual([
      "Svc/DepositService.Sync.cs",
      "Svc/DepositService.cs",
    ]);
  });
});

describe("repository map symbol references given as file:symbol", () => {
  it("answers with the command that takes both", () => {
    expect(() => assertRefsOptions({ symbol: "src/core/a.ts:loadTask", limit: 20 })).toThrow(
      "harnix repo-map --refs loadTask --path src/core/a.ts",
    );
  });
});
