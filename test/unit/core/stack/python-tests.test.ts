import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

import { detectEcosystemVerify } from "src/core/stack/verify-detection.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const repository = useTemporaryRepositories("harnix-python-tests-");
const UNITTEST = "import unittest\n\nclass T(unittest.TestCase):\n    pass\n";

async function testCommand(files: Record<string, string>): Promise<string | undefined> {
  const root = await repository();
  for (const [path, content] of Object.entries(files)) {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), content);
  }
  return (await detectEcosystemVerify(root))?.commands.test;
}

describe("the test command of a Python project", () => {
  it("is unittest when the tests import it and nothing names pytest", async () => {
    const files = { "requirements.txt": "flask\n", "tests/test_a.py": UNITTEST };
    expect(await testCommand({ ...files, "tests/__init__.py": "" })).toBe("python -m unittest");
    // Python 3.11 and later skip a folder without __init__.py, so bare discovery would run nothing.
    expect(await testCommand(files)).toBe("python -m unittest discover -s tests");
    expect(await testCommand({ ...files, "uv.lock": "", "tests/__init__.py": "" })).toBe("uv run python -m unittest");
  });

  it("finds unittest in a subfolder of the tests", async () => {
    const files = { "requirements.txt": "", "tests/unit/__init__.py": "", "tests/unit/test_a.py": UNITTEST };
    expect(await testCommand(files)).toBe("python -m unittest discover -s tests");
    expect(await testCommand({ ...files, "tests/unit/test_b.py": "import pytest\n" })).toBe("pytest");
  });

  it.each<[string, Record<string, string>]>([
    ["a pytest requirement", { "requirements-dev.txt": "pytest==8\n" }],
    ["a pytest.ini", { "pytest.ini": "" }],
    ["a conftest.py in the tests", { "tests/conftest.py": "" }],
    ["a test that imports pytest", { "tests/test_b.py": "import pytest\n" }],
    ["a pytest section", { "pyproject.toml": "[tool.pytest.ini_options]\n" }],
  ])("stays pytest with %s", async (_name, extra) => {
    expect(await testCommand({ "requirements.txt": "", "tests/test_a.py": UNITTEST, ...extra })).toBe("pytest");
  });

  it("names no test command when the project has no test folder at all", async () => {
    expect(await testCommand({ "requirements.txt": "" })).toBeUndefined();
  });

  it("stays pytest when no test names a framework", async () => {
    expect(await testCommand({ "requirements.txt": "", "tests/test_a.py": "def test_a():\n    pass\n" })).toBe(
      "pytest",
    );
  });
});
