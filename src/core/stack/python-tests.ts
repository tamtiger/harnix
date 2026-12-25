import { readdir } from "node:fs/promises";
import { join } from "node:path";

import { compareCodeUnits } from "src/utils/order.js";
import { readTextInside } from "src/utils/safe-read.js";

const MAX_TEST_FILES = 20;
const CONFIG_FILES = ["pyproject.toml", "Pipfile", "setup.cfg", "setup.py", "tox.ini"] as const;
const REQUIREMENTS = /^requirements[\w.-]*\.txt$/u;
const TEST_FILE = /^(?:test.*|.*_test)\.py$/u;
const IMPORTS_UNITTEST = /^\s*(?:import\s+unittest\b|from\s+unittest\b)/mu;
const IMPORTS_PYTEST = /^\s*(?:import\s+pytest\b|from\s+pytest\b)/mu;

const names = async (dir: string): Promise<string[]> => (await readdir(dir).catch(() => [])).sort(compareCodeUnits);

/** Test files of the folder, then of its direct subfolders (`tests/unit/test_a.py`), up to the limit. */
async function testFiles(dir: string, found: readonly string[], nested: boolean): Promise<string[]> {
  const pick = (base: string, files: readonly string[]): string[] =>
    files.filter((file) => TEST_FILE.test(file)).map((file) => join(base, file));
  const paths = pick(dir, found);
  if (nested)
    for (const name of found.filter((entry) => !entry.includes(".")).slice(0, MAX_TEST_FILES))
      if (paths.length < MAX_TEST_FILES) paths.push(...pick(join(dir, name), await names(join(dir, name))));
  return paths.slice(0, MAX_TEST_FILES);
}

/**
 * The test command, without its runner prefix, of a Python project that has tests. `pytest` unless the tests import
 * `unittest` and nothing in the project names pytest: then pytest may not even be installed. Reads the config files and at
 * most ${MAX_TEST_FILES} test files.
 */
export async function pythonTestCommand(boundary: string, dir: string, entries: ReadonlySet<string>): Promise<string> {
  if (entries.has("pytest.ini") || entries.has("conftest.py")) return "pytest";
  const configs = [...entries].filter(
    (name) => (CONFIG_FILES as readonly string[]).includes(name) || REQUIREMENTS.test(name),
  );
  for (const name of configs)
    if (/pytest/iu.test((await readTextInside(boundary, join(dir, name))) ?? "")) return "pytest";

  const folder = ["tests", "test"].find((name) => entries.has(name));
  const testDir = folder === undefined ? dir : join(dir, folder);
  const found = await names(testDir);
  if (found.includes("conftest.py")) return "pytest";
  let unittest = false;
  for (const path of await testFiles(testDir, found, folder !== undefined)) {
    const text = (await readTextInside(boundary, path)) ?? "";
    if (IMPORTS_PYTEST.test(text)) return "pytest";
    unittest ||= IMPORTS_UNITTEST.test(text);
  }
  if (!unittest) return "pytest";
  // Bare discovery skips a folder that is not a package, and "Ran 0 tests" would then look like a pass.
  return folder === undefined || found.includes("__init__.py")
    ? "python -m unittest"
    : `python -m unittest discover -s ${folder}`;
}
