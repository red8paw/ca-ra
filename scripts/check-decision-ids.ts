// Every decision ID the repo cites (`// D52: …`) must have its section in docs/decisions, so a search finds it.
// Run by `pnpm lint`. Node runs this file as is (type stripping).
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";

const folder = "docs/decisions";
const idPattern = /\bD\d{2}b?\b/g;

// A section heading (`## D52, D69 · …`) or a row of a table of decisions (`| D02 | …`) defines its IDs.
const defined = new Set(
  readdirSync(folder)
    .filter((file) => file.endsWith(".md") && file !== "README.md")
    .flatMap((file) => readFileSync(`${folder}/${file}`, "utf8").split("\n"))
    .flatMap((line) => {
      if (line.startsWith("## ")) return line.split("·")[0]?.match(idPattern) ?? [];
      if (line.startsWith("| D")) return line.split("|")[1]?.match(idPattern) ?? [];
      return [];
    }),
);

// Applied migrations can't change, and the decisions README lists the removed IDs.
const cited = execFileSync(
  "git",
  [
    "grep",
    "-InowE",
    String.raw`D[0-9]{2}b?`,
    "--",
    ".",
    ":!supabase/migrations",
    `:!${folder}/README.md`,
    ":!.agents",
  ],
  { encoding: "utf8" },
)
  .trim()
  .split("\n")
  .map((line) => ({
    where: line.slice(0, line.lastIndexOf(":")),
    id: line.slice(line.lastIndexOf(":") + 1),
  }));

const missing = cited.filter(({ id }) => !defined.has(id));
for (const { where, id } of missing) console.error(`${where}: ${id} has no section in ${folder}`);
if (missing.length > 0) process.exit(1);
console.log(`Decision IDs: ${new Set(cited.map(({ id }) => id)).size} cited, all defined.`);
