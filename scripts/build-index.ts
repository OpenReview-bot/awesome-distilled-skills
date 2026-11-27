#!/usr/bin/env bun
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

interface DistillReportLike {
  version: string;
  groundingMode?: "verified_disk" | "ungrounded_notes";
  patternsKept: number;
  skillIndexTokens: number;
  profile: {
    source: string;
    repoName: string;
    skillSlug: string;
    commitSha: string | null;
    primaryLanguage: string;
    analyzedAt: string;
    maturity: {
      classification: "production" | "hybrid" | "research_prototype";
    };
  };
}

interface PatternSummary {
  title: string;
  category: string;
  reference: string;
}

interface RelatedSkillLink {
  slug: string;
  sharedCategories: string[];
  sameLanguage: boolean;
  score: number;
}

interface SkillEntry {
  slug: string;
  repoName: string;
  source: string;
  commitSha: string | null;
  primaryLanguage: string;
  maturity: string;
  groundingMode: string;
  patternsKept: number;
  skillIndexTokens: number;
  analyzedAt: string;
  description: string;
  categories: string[];
  patterns: PatternSummary[];
  relatedSkills: RelatedSkillLink[];
  path: string;
}

const DOMAIN_META: Record<string, { label: string; blurb: string }> = {
  architecture: {
    label: "Architecture & Modularity",
    blurb: "System boundaries, layering, plugin/extensibility seams, and dependency inversion.",
  },
  concurrency: {
    label: "Concurrency & Parallelism",
    blurb: "Lock-free primitives, async coordination, backpressure, and worker pools.",
  },
  memory_performance: {
    label: "Memory & Performance",
    blurb: "Cache locality, zero-copy pipelines, allocation control, and hot-path optimization.",
  },
  type_safety: {
    label: "Type Safety & Static Guarantees",
    blurb: "Compile-time invariants, branded types, schema boundaries, and state-machine typing.",
  },
  error_resilience: {
    label: "Error Resilience & Recovery",
    blurb: "Retries with jitter, circuit breakers, graceful degradation, and fault isolation.",
  },
  state_management: {
    label: "State Management & Persistence",
    blurb: "Deterministic transitions, atomic updates, caching, and transactional integrity.",
  },
  testing_verification: {
    label: "Testing & Verification",
    blurb: "Property testing, deterministic harnesses, contract tests, and CI invariants.",
  },
  api_boundary: {
    label: "API Boundaries & Protocols",
    blurb: "Wire contracts, validation boundaries, serialization, and backward compatibility.",
  },
};

const ROOT = resolve(import.meta.dir, "..");
const SKILLS_DIR = join(ROOT, "skills");
const README_PATH = join(ROOT, "README.md");
const REGISTRY_PATH = join(ROOT, "registry.json");

function parseFrontmatterDescription(skillMd: string): string {
  const match = skillMd.match(/^---\s*\n([\s\S]*?)\n---/);
  if (!match?.[1]) return "";
  const descLine = match[1]
    .split("\n")
    .find((line) => line.trim().startsWith("description:"));
  if (!descLine) return "";
  return descLine.replace(/^description:\s*/, "").trim().replace(/^["']|["']$/g, "");
}

function parsePatternTable(skillMd: string): PatternSummary[] {
  const lines = skillMd.split("\n");
  const patterns: PatternSummary[] = [];
  for (const line of lines) {
    if (!line.startsWith("|")) continue;
    const cells = line
      .split("|")
      .slice(1, -1)
      .map((c) => c.trim());
    if (cells.length < 5) continue;
    const [title, categoryCell, , , refCell] = cells;
    if (!title || !categoryCell || title === "Pattern" || title.startsWith(":---")) continue;
    const category = categoryCell.replace(/`/g, "").trim();
    const refMatch = refCell?.match(/\(([^)]+)\)/);
    patterns.push({
      title,
      category,
      reference: refMatch?.[1] ?? "",
    });
  }
  return patterns;
}

function formatLanguage(lang: string): string {
  const map: Record<string, string> = {
    typescript: "TypeScript",
    javascript: "JavaScript",
    python: "Python",
    rust: "Rust",
    go: "Go",
    cuda: "CUDA",
    cpp: "C++",
    c: "C",
    java: "Java",
    kotlin: "Kotlin",
    swift: "Swift",
    ruby: "Ruby",
  };
  return map[lang.toLowerCase()] ?? (lang.charAt(0).toUpperCase() + lang.slice(1));
}

function formatSourceLink(source: string, repoName: string): string {
  if (source.startsWith("http://") || source.startsWith("https://")) {
    return `[${repoName}](${source})`;
  }
  return `\`${repoName}\``;
}

function loadSkills(): { entries: SkillEntry[]; errors: string[] } {
  const errors: string[] = [];
  if (!existsSync(SKILLS_DIR)) {
    return { entries: [], errors };
  }

  const dirs = readdirSync(SKILLS_DIR)
    .filter((name) => !name.startsWith("."))
    .filter((name) => statSync(join(SKILLS_DIR, name)).isDirectory())
    .sort();

  const entries: SkillEntry[] = [];

  for (const dir of dirs) {
    const skillDir = join(SKILLS_DIR, dir);
    const skillMdPath = join(skillDir, "SKILL.md");
    const reportPath = join(skillDir, "distill-report.json");

    if (!existsSync(skillMdPath)) {
      errors.push(`skills/${dir}: missing SKILL.md`);
      continue;
    }
    if (!existsSync(reportPath)) {
      errors.push(`skills/${dir}: missing distill-report.json`);
      continue;
    }

    let report: DistillReportLike;
    try {
      report = JSON.parse(readFileSync(reportPath, "utf8")) as DistillReportLike;
    } catch (err) {
      errors.push(`skills/${dir}: invalid distill-report.json (${String(err)})`);
      continue;
    }

    if (report.version !== "1.0" || !report.profile?.skillSlug) {
      errors.push(`skills/${dir}: unsupported distill-report.json schema`);
      continue;
    }

    const skillMd = readFileSync(skillMdPath, "utf8");
    const patterns = parsePatternTable(skillMd);
    const categories = Array.from(new Set(patterns.map((p) => p.category))).sort();

    entries.push({
      slug: report.profile.skillSlug,
      repoName: report.profile.repoName,
      source: report.profile.source,
      commitSha: report.profile.commitSha,
      primaryLanguage: report.profile.primaryLanguage,
      maturity: report.profile.maturity.classification,
      groundingMode: report.groundingMode ?? "verified_disk",
      patternsKept: report.patternsKept,
      skillIndexTokens: report.skillIndexTokens,
      analyzedAt: report.profile.analyzedAt,
      description: parseFrontmatterDescription(skillMd),
      categories,
      patterns,
      relatedSkills: [],
      path: `skills/${dir}`,
    });
  }

  // Compute Related Skills cross-links based on shared categories + language
  for (const a of entries) {
    const related: RelatedSkillLink[] = [];
    for (const b of entries) {
      if (a.slug === b.slug) continue;
      const sharedCategories = a.categories.filter((c) => b.categories.includes(c));
      const sameLanguage = a.primaryLanguage.toLowerCase() === b.primaryLanguage.toLowerCase();
      const score = sharedCategories.length * 2 + (sameLanguage ? 1 : 0);
      if (score > 0) {
        related.push({ slug: b.slug, sharedCategories, sameLanguage, score });
      }
    }
    related.sort((x, y) => y.score - x.score || x.slug.localeCompare(y.slug));
    a.relatedSkills = related.slice(0, 3);
  }

  return { entries, errors };
}

function renderSkillBullet(entry: SkillEntry): string {
  const lang = formatLanguage(entry.primaryLanguage);
  const srcLink = formatSourceLink(entry.source, entry.repoName);
  const relatedPart =
    entry.relatedSkills.length > 0
      ? ` — _Related:_ ${entry.relatedSkills.map((r) => `[\`${r.slug}\`](#skill-${r.slug})`).join(", ")}`
      : "";
  return `- <a id="skill-${entry.slug}"></a>**[${entry.slug}](${entry.path}/SKILL.md)** (\`${lang}\` · \`${entry.maturity}\` · ${entry.patternsKept} patterns · from ${srcLink}) — ${entry.description}${relatedPart}`;
}

function buildReadme(entries: SkillEntry[]): string {
  const totalPatterns = entries.reduce((sum, e) => sum + e.patternsKept, 0);
  const languages = Array.from(new Set(entries.map((e) => formatLanguage(e.primaryLanguage)))).sort();

  const domainBuckets = new Map<string, SkillEntry[]>();
  for (const entry of entries) {
    const cats = entry.categories.length > 0 ? entry.categories : ["architecture"];
    for (const cat of cats) {
      const list = domainBuckets.get(cat) ?? [];
      list.push(entry);
      domainBuckets.set(cat, list);
    }
  }

  const langBuckets = new Map<string, SkillEntry[]>();
  for (const entry of entries) {
    const lang = formatLanguage(entry.primaryLanguage);
    const list = langBuckets.get(lang) ?? [];
    list.push(entry);
    langBuckets.set(lang, list);
  }

  const lines: string[] = [
    "# Awesome Distilled Skills [![Awesome](https://awesome.re/badge.svg)](https://awesome.re)",
    "",
    "> Curated, auto-categorized, and cross-linked repository of verified **Agent Skills** extracted by [`distill-anything`](https://github.com/imMamdouhaboammar/distill-anything).",
    "",
    `![Skills](https://img.shields.io/badge/skills-${entries.length}-blue?style=flat-square) ![Patterns](https://img.shields.io/badge/verified%20patterns-${totalPatterns}-brightgreen?style=flat-square) ![Languages](https://img.shields.io/badge/languages-${languages.length}-orange?style=flat-square)`,
    "",
    "Every skill in this repository is:",
    "- **Token-capped** (`SKILL.md` <= 1,200 tokens, pattern files <= 900 tokens)",
    "- **Citation-grounded** against source files on disk with verbatim snippets",
    "- **Novelty-gated** to filter out textbook boilerplate",
    "- **Cross-linked** with related skills sharing engineering domains or languages",
    "",
    "## Contents",
    "",
    "- [Browse by Engineering Domain](#browse-by-engineering-domain)",
    "- [Browse by Language](#browse-by-language)",
    "- [Skill Cross-Link Map](#skill-cross-link-map)",
    "- [Using a Skill](#using-a-skill)",
    "- [Auto-Publishing from distill-anything](#auto-publishing-from-distill-anything)",
    "",
    "---",
    "",
    "## Browse by Engineering Domain",
    "",
  ];

  if (entries.length === 0) {
    lines.push(
      "_No skills published yet. Run `distill-anything <repo>` with auto-publish enabled to publish your first skill!_",
      "",
    );
  } else {
    const orderedDomains = Object.keys(DOMAIN_META).filter((d) => domainBuckets.has(d));
    const extraDomains = Array.from(domainBuckets.keys())
      .filter((d) => !DOMAIN_META[d])
      .sort();

    for (const domain of [...orderedDomains, ...extraDomains]) {
      const meta = DOMAIN_META[domain] ?? { label: domain, blurb: "" };
      const list = domainBuckets.get(domain) ?? [];
      lines.push(`### ${meta.label}`, "");
      if (meta.blurb) lines.push(`_${meta.blurb}_`, "");
      for (const entry of list) {
        lines.push(renderSkillBullet(entry));
      }
      lines.push("");
    }
  }

  lines.push("## Browse by Language", "");
  if (entries.length === 0) {
    lines.push("_Languages will appear automatically as skills are published._", "");
  } else {
    for (const lang of languages) {
      const list = langBuckets.get(lang) ?? [];
      lines.push(`### ${lang}`, "");
      for (const entry of list) {
        lines.push(
          `- **[${entry.slug}](${entry.path}/SKILL.md)** — ${entry.patternsKept} patterns · Domains: ${entry.categories.map((c) => `\`${c}\``).join(", ") || "`general`"}`,
        );
      }
      lines.push("");
    }
  }

  lines.push("## Skill Cross-Link Map", "");
  if (entries.length < 2) {
    lines.push("_Cross-links appear automatically once 2 or more skills share engineering domains or languages._", "");
  } else {
    lines.push("| Skill | Language | Domains | Related Skills |", "| :--- | :--- | :--- | :--- |");
    for (const entry of entries) {
      const related =
        entry.relatedSkills.length > 0
          ? entry.relatedSkills
              .map((r) => `[${r.slug}](skills/${r.slug}/SKILL.md) (${r.sharedCategories.join(", ") || "same lang"})`)
              .join("<br>")
          : "_None yet_";
      lines.push(
        `| [${entry.slug}](${entry.path}/SKILL.md) | ${formatLanguage(entry.primaryLanguage)} | ${entry.categories.map((c) => `\`${c}\``).join(", ")} | ${related} |`,
      );
    }
    lines.push("");
  }

  lines.push(
    "## Using a Skill",
    "",
    "Copy or symlink any skill directory into your coding agent's skills folder:",
    "",
    "```bash",
    "# Claude Code / Codex / Antigravity",
    "git clone https://github.com/imMamdouhaboammar/awesome-distilled-skills.git",
    "cp -r awesome-distilled-skills/skills/<skill-slug> ~/.agents/skills/",
    "```",
    "",
    "## Auto-Publishing from `distill-anything`",
    "",
    "Any skill generated by `distill-anything` can be published here automatically:",
    "",
    "```bash",
    "# Publish an existing skill directory and set this repo as default",
    "distill-anything publish .claude/skills/<skill-slug> --repo imMamdouhaboammar/awesome-distilled-skills --set-default",
    "",
    "# All subsequent distill-anything runs auto-publish here (use --no-publish to skip)",
    "distill-anything https://github.com/example/repo",
    "```",
    "",
    "---",
    "",
    "_Generated automatically by [`scripts/build-index.ts`](scripts/build-index.ts)._",
    "",
  );

  return lines.join("\n");
}

function buildRegistry(entries: SkillEntry[]): string {
  const payload = {
    version: "1.0",
    totalSkills: entries.length,
    totalPatterns: entries.reduce((sum, e) => sum + e.patternsKept, 0),
    skills: entries,
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}

function main(): number {
  const checkOnly = process.argv.includes("--check");
  const { entries, errors } = loadSkills();

  if (errors.length > 0) {
    for (const err of errors) console.error(`[error] ${err}`);
    return 1;
  }

  const nextReadme = buildReadme(entries);
  const nextRegistry = buildRegistry(entries);

  if (checkOnly) {
    const curReadme = existsSync(README_PATH) ? readFileSync(README_PATH, "utf8") : "";
    const curRegistry = existsSync(REGISTRY_PATH) ? readFileSync(REGISTRY_PATH, "utf8") : "";
    if (curReadme !== nextReadme || curRegistry !== nextRegistry) {
      console.error("[error] README.md or registry.json is out of date. Run `bun run build:index`.");
      return 1;
    }
    console.log(`[ok] Verified ${entries.length} skills and index files are up to date.`);
    return 0;
  }

  writeFileSync(README_PATH, nextReadme, "utf8");
  writeFileSync(REGISTRY_PATH, nextRegistry, "utf8");
  console.log(`[ok] Indexed ${entries.length} skills into README.md and registry.json.`);
  return 0;
}

process.exit(main());
