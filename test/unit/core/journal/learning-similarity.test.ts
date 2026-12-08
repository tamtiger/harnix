import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { captureLearningAtFinish } from "src/core/journal/learning-capture.js";

import {
  MAX_SIMILAR,
  SIMILARITY_THRESHOLD,
  MERGE_THRESHOLD,
  findContradicted,
  findFoldedMatch,
  findSimilarMatch,
  foldObservation,
  jaccard,
  observationTokens,
  similarLearning,
} from "src/core/journal/learning-similarity.js";
import { readLearningStates, type LearningState } from "src/core/journal/learning-store.js";
import { at, buildEvidence, buildTaskV3 } from "test/support/builders.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { buildLearningEntry, writeJournalFile } from "test/support/learning-fixtures.js";

const temporaryRepository = useTemporaryRepositories("harnix-learning-contradiction-");

function state(id: string, statement: string, status: "draft" | "candidate" | "rejected" = "draft"): LearningState {
  const entry = buildLearningEntry({ id, statement, status });
  return { entry, candidate: entry.learning! };
}

describe("foldObservation", () => {
  it("makes accents, case, spacing and edge punctuation irrelevant", () => {
    const accented = foldObservation("  Luôn chạy test:gates trước KHI vào verifying. ");

    expect(accented).toBe("luon chay test:gates truoc khi vao verifying");
    expect(foldObservation("Đường dẫn")).toBe("duong dan");
    expect(foldObservation("luon  chay test:gates truoc khi vao verifying")).toBe(accented);
  });
});

describe("observationTokens and jaccard", () => {
  it("tokenises folded text into a set of words of two or more characters", () => {
    expect([...observationTokens("Chạy a test, test 42!")].sort()).toEqual(["42", "chay", "test"]);
  });

  it("is the intersection over the union and zero for empty sets", () => {
    expect(jaccard(new Set(["a", "b"]), new Set(["b", "c"]))).toBeCloseTo(1 / 3);
    expect(jaccard(new Set(["a"]), new Set(["a"]))).toBe(1);
    expect(jaccard(new Set(), new Set())).toBe(0);
  });
});

describe("findFoldedMatch", () => {
  const states = new Map([
    ["obs-a", state("obs-a", "Luôn chạy test:gates trước khi vào verifying")],
    ["obs-b", state("obs-b", "Khoá ghi tệp learned.md để tránh mất khối")],
  ]);

  it("finds the candidate whose statement differs only by accents, case or punctuation", () => {
    expect(findFoldedMatch(states, "LUON CHAY test:gates truoc khi vao verifying.")?.candidate.id).toBe("obs-a");
  });

  it("does not match a different statement", () => {
    expect(findFoldedMatch(states, "Luôn chạy test:gates sau khi vào verifying")).toBeUndefined();
  });

  it("prefers the newest entry when several share a folded key", () => {
    const older = state("obs-old", "Luôn chạy test:gates trước khi vào verifying");
    const newer = {
      ...state("obs-new", "Luon chay test:gates truoc khi vao verifying"),
      entry: buildLearningEntry({ id: "obs-new" }, { recordedAt: "2099-01-01T00:00:00.000+07:00" }),
    };
    const both = new Map([
      ["obs-old", older],
      [
        "obs-new",
        { ...newer, candidate: { ...newer.candidate, statement: "Luon chay test:gates truoc khi vao verifying" } },
      ],
    ]);

    expect(findFoldedMatch(both, "Luôn chạy test:gates trước khi vào verifying")?.candidate.id).toBe("obs-new");
  });
});

describe("similarLearning", () => {
  const FIXTURE: [string, string][] = [
    ["obs-1", "Luôn chạy test:gates trước khi vào verifying để bắt lỗi hợp đồng sớm"],
    ["obs-2", "Phải chạy test:gates trước khi chuyển verifying để bắt lỗi hợp đồng sớm hơn"],
    ["obs-3", "Ghi learned.md là đọc sửa ghi không có khoá nên hai lệnh đồng thời có thể mất khối"],
    ["obs-4", "Hai lệnh promote đồng thời có thể mất một khối vì learned.md không có khoá"],
    ["obs-5", "Đường dẫn tuyệt đối không được xuất hiện trong output chẩn đoán"],
  ];
  const all = new Map(FIXTURE.map(([id, text]) => [id, state(id, text)]));

  it("pairs near-duplicates and nothing else (precision and recall on the fixture)", () => {
    const expected = new Set(["obs-1|obs-2", "obs-3|obs-4"]);
    const found = new Set<string>();
    for (const [id] of FIXTURE)
      for (const match of similarLearning(all, id)) found.add([id, match.id].sort().join("|"));

    expect(found).toEqual(expected);
  });

  it("returns ids with a score at or above the threshold, best first, never the entry itself", () => {
    const matches = similarLearning(all, "obs-1");

    expect(matches.map((match) => match.id)).toEqual(["obs-2"]);
    expect(matches[0]!.score).toBeGreaterThanOrEqual(SIMILARITY_THRESHOLD);
    expect(Number.isInteger(matches[0]!.score * 100)).toBe(true);
  });

  it("ignores rejected entries and caps the list", () => {
    const crowd = new Map(all);
    crowd.set("obs-rej", state("obs-rej", FIXTURE[0]![1], "rejected"));
    for (let index = 0; index < 8; index += 1)
      crowd.set(`obs-c${index}`, state(`obs-c${index}`, `${FIXTURE[0]![1]} variant ${index}`));

    const matches = similarLearning(crowd, "obs-1");

    expect(matches.map((match) => match.id)).not.toContain("obs-rej");
    expect(matches).toHaveLength(MAX_SIMILAR);
  });

  it("returns nothing for an unknown id", () => {
    expect(similarLearning(all, "obs-missing")).toEqual([]);
  });
});

describe("findSimilarMatch", () => {
  const states = new Map([
    ["obs-a", state("obs-a", "Luôn chạy test:gates trước khi vào verifying để bắt lỗi hợp đồng sớm")],
    ["obs-b", state("obs-b", "Khoá ghi tệp learned.md để tránh mất khối khi hai lệnh chạy đồng thời")],
  ]);

  it("finds the stored note a reworded statement overlaps from the merge threshold", () => {
    expect(MERGE_THRESHOLD).toBeGreaterThanOrEqual(SIMILARITY_THRESHOLD);
    expect(
      findSimilarMatch(states, "Nên chạy test:gates trước khi vào verifying để bắt sớm lỗi hợp đồng")?.candidate.id,
    ).toBe("obs-a");
  });

  it("never merges notes of opposite polarity", () => {
    const polar = new Map([["obs-n", state("obs-n", "Không chạy trực tiếp lệnh deploy trên nhánh main")]]);

    expect(findSimilarMatch(polar, "Chạy trực tiếp lệnh deploy trên nhánh main")).toBeUndefined();
    expect(findSimilarMatch(polar, "Không nên chạy trực tiếp lệnh deploy trên nhánh main")?.candidate.id).toBe("obs-n");
  });

  it("prefers a live note over a rejected near-duplicate", () => {
    const mixed = new Map([
      ["obs-r", state("obs-r", "Luôn chạy test:gates trước khi vào verifying để bắt lỗi hợp đồng sớm", "rejected")],
      ["obs-l", state("obs-l", "Nên chạy test:gates trước khi vào verifying để bắt lỗi sớm hơn nữa", "draft")],
    ]);

    expect(
      findSimilarMatch(mixed, "Chạy test:gates trước khi vào verifying để bắt lỗi hợp đồng sớm")?.candidate.id,
    ).toBe("obs-l");
  });

  it("returns undefined when no stored note reaches the threshold", () => {
    expect(findSimilarMatch(states, "Chạy test:gates trước khi mở pull request mới")).toBeUndefined();
    expect(findSimilarMatch(new Map(), "Nên chạy test:gates trước khi vào verifying")).toBeUndefined();
  });
});

const rule = "Luôn tiêm đồng hồ vào test để kết quả chạy ổn định";
const opposite = "Không tiêm đồng hồ vào test để kết quả chạy ổn định";

function task(id: string, text: string) {
  return buildTaskV3({
    id,
    decisions: [{ id: "d1", text, rationale: "Because." }],
    evidence: [buildEvidence({ id: `ev-${id}` })],
  });
}

describe("contradiction signals", () => {
  it("findContradicted matches the opposite polarity of a promoted rule, not the same polarity", async () => {
    const root = await temporaryRepository();
    await writeJournalFile(root, "2026-09-29.jsonl", [
      buildLearningEntry({ id: "obs-rule", statement: rule, status: "promoted" }),
    ]);
    const states = await readLearningStates(root);

    expect(findContradicted(states, opposite)?.candidate.id).toBe("obs-rule");
    expect(findContradicted(states, `${rule} nhé`)).toBeUndefined();
    expect(findContradicted(states, "Một ghi chú hoàn toàn khác về giấy phép thư viện")).toBeUndefined();
  });

  it("counts a contradicting note once per task on the promoted rule, keeps its status and never removes it", async () => {
    const root = await temporaryRepository();
    await writeJournalFile(root, "2026-09-29.jsonl", [
      buildLearningEntry({ id: "obs-rule", statement: rule, status: "promoted" }),
    ]);
    const journalPath = join(root, "2026-09-29.jsonl");
    const contradicting = task("20260929-090000-a", opposite);

    await captureLearningAtFinish(root, journalPath, "tam", contradicting, at(10));
    await captureLearningAtFinish(root, journalPath, "tam", contradicting, at(11));
    const states = await readLearningStates(root);
    await captureLearningAtFinish(root, journalPath, "tam", task("20260929-090100-b", opposite), at(12));
    const second = (await readLearningStates(root)).get("obs-rule")?.candidate.contradictions;

    expect(states.get("obs-rule")?.candidate).toMatchObject({
      status: "promoted",
      contradictions: 1,
      lastObservedAt: at(10),
    });
    expect(second).toBe(2);
  });

  it("records corroborations and lastObservedAt on a captured note, and reads an old record without them", async () => {
    const root = await temporaryRepository();
    const journalPath = join(root, "2026-09-29.jsonl");
    await captureLearningAtFinish(root, journalPath, "tam", task("20260929-090000-a", rule), at(5));
    await captureLearningAtFinish(root, journalPath, "tam", task("20260929-090100-b", rule), at(6));
    const [{ candidate }] = [...(await readLearningStates(root)).values()] as unknown as [
      { candidate: Record<string, unknown> },
    ];

    expect(candidate).toMatchObject({ corroborations: 2, lastObservedAt: at(6) });
    expect(candidate.contradictions).toBeUndefined();

    const legacy = await temporaryRepository();
    await writeJournalFile(legacy, "2026-09-29.jsonl", [buildLearningEntry({ id: "obs-old" })]);
    expect((await readLearningStates(legacy)).get("obs-old")?.candidate.corroborations).toBeUndefined();
  });

  it("counts two contradicting notes of one task once, without failing the capture", async () => {
    const root = await temporaryRepository();
    await writeJournalFile(root, "2026-09-29.jsonl", [
      buildLearningEntry({ id: "obs-rule", statement: rule, status: "promoted" }),
    ]);
    const twice = buildTaskV3({
      id: "20260929-090000-a",
      decisions: [
        { id: "d1", text: opposite, rationale: "Because." },
        { id: "d2", text: `${opposite} nữa nhé`, rationale: "Because." },
      ],
      evidence: [buildEvidence({ id: "ev-a" })],
    });

    await captureLearningAtFinish(root, join(root, "2026-09-29.jsonl"), "tam", twice, at(10));

    expect((await readLearningStates(root)).get("obs-rule")?.candidate.contradictions).toBe(1);
  });

  it("does not revive a lapsed draft through a contradicting note", async () => {
    const root = await temporaryRepository();
    await writeJournalFile(root, "2026-09-29.jsonl", [
      buildLearningEntry({ id: "obs-old", statement: rule, status: "draft" }, { recordedAt: at(0) }),
    ]);
    const states = await readLearningStates(root);

    expect(findContradicted(states, opposite, Date.parse(at(0)) + 60 * 86_400_000)).toBeUndefined();
    expect(findContradicted(states, opposite, Date.parse(at(0)) + 86_400_000)?.candidate.id).toBe("obs-old");
  });
});
