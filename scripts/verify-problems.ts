// Checks every coding problem: the reference solution must pass all visible
// and hidden tests, and the starter code must fail at least one test (so the
// tests actually test something). Usage: npm run verify:problems [slug...]

import { LANGUAGES, listProblemSlugs, loadProblemMeta, readProblemFile } from "../lib/content";
import { runTests } from "../lib/runner";

async function main() {
  const only = process.argv.slice(2);
  const slugs = listProblemSlugs().filter((s) => only.length === 0 || only.includes(s));
  let failures = 0;

  for (const slug of slugs) {
    loadProblemMeta(slug); // validates meta.json
    for (const language of LANGUAGES) {
      const reference = await runTests({
        slug,
        language,
        code: readProblemFile(slug, language, "reference"),
        includeHidden: true,
      });
      const starter = await runTests({
        slug,
        language,
        code: readProblemFile(slug, language, "starter"),
        includeHidden: false,
      });

      const hiddenCount = reference.tests.filter((t) => t.hidden).length;
      const ok = reference.passed && hiddenCount > 0 && !starter.passed;
      if (!ok) failures++;
      const label = `${slug} [${language}]`.padEnd(40);
      console.log(
        `${ok ? "ok  " : "FAIL"} ${label} reference ${reference.tests.length} tests (${hiddenCount} hidden)` +
          ` ${reference.passed ? "pass" : "FAIL"} · starter ${starter.passed ? "PASSES (tests too weak)" : "fails as expected"}` +
          ` · ${reference.mode} ${reference.durationMs}ms`,
      );
      if (!reference.passed) {
        if (reference.error) console.log(`     error: ${reference.error.split("\n").slice(0, 15).join("\n     ")}`);
        for (const t of reference.tests.filter((t) => t.status === "fail")) {
          console.log(`     ${t.name}: ${t.output.split("\n").slice(0, 10).join("\n     ")}`);
        }
      }
      if (starter.error && /syntax|undefined:|cannot|ImportError|ModuleNotFound/i.test(starter.error)) {
        console.log(`     starter does not compile: ${starter.error.split("\n").slice(0, 5).join("\n     ")}`);
        failures++;
      }
    }
  }

  console.log(failures === 0 ? `\nAll ${slugs.length} problems verified.` : `\n${failures} check(s) failed.`);
  process.exit(failures === 0 ? 0 : 1);
}

void main();
