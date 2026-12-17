# Awesome Distilled Skills [![Awesome](https://awesome.re/badge.svg)](https://awesome.re)

> Curated, auto-categorized, and cross-linked repository of verified **Agent Skills** extracted by [`distill-anything`](https://github.com/imMamdouhaboammar/distill-anything).

![Skills](https://img.shields.io/badge/skills-4-blue?style=flat-square) ![Patterns](https://img.shields.io/badge/verified%20patterns-6-brightgreen?style=flat-square) ![Languages](https://img.shields.io/badge/languages-3-orange?style=flat-square)

Every skill in this repository is:
- **Token-capped** (`SKILL.md` <= 1,200 tokens, pattern files <= 900 tokens)
- **Citation-grounded** against source files on disk with verbatim snippets
- **Novelty-gated** to filter out textbook boilerplate
- **Cross-linked** with related skills sharing engineering domains or languages

## Contents

- [Browse by Engineering Domain](#browse-by-engineering-domain)
- [Browse by Language](#browse-by-language)
- [Skill Cross-Link Map](#skill-cross-link-map)
- [Using a Skill](#using-a-skill)
- [Auto-Publishing from distill-anything](#auto-publishing-from-distill-anything)

---

## Browse by Engineering Domain

### Memory & Performance

_Cache locality, zero-copy pipelines, allocation control, and hot-path optimization._

- <a id="skill-rusket"></a>**[rusket](skills/rusket/SKILL.md)** (`Python` · `research_prototype` · 1 patterns · from [rusket](https://github.com/bmsuisse/rusket)) — Use when an exact bitmap intersection filter rejects many equal-width pairs and accepted masks need independent ownership for later traversal. Skip when rejected masks or counts are needed, or results must live in one contiguous arena. — _Related:_ [`cli-anything`](#skill-cli-anything)

### Error Resilience & Recovery

_Retries with jitter, circuit breakers, graceful degradation, and fault isolation._

- <a id="skill-whatomate"></a>**[whatomate](skills/whatomate/SKILL.md)** (`Go` · `production` · 2 patterns · from [whatomate](https://github.com/shridarpatil/whatomate)) — Engineering playbook distilled from whatomate (go, production). Use when designing or reviewing error_resilience, testing_verification where Redis queues must survive worker crashes without losing or duplicating customer messages..

### State Management & Persistence

_Deterministic transitions, atomic updates, caching, and transactional integrity._

- <a id="skill-cli-anything"></a>**[cli-anything](skills/cli-anything/SKILL.md)** (`Python` · `production` · 2 patterns · from [CLI-Anything](https://github.com/HKUDS/CLI-Anything)) — Engineering playbook distilled from CLI-Anything (python, production). Use when designing or reviewing api_boundary, state_management where Shotcut documents one editing session per process. Its REPL replaces the active project, and its XML…. — _Related:_ [`chatwoot`](#skill-chatwoot), [`rusket`](#skill-rusket)

### Testing & Verification

_Property testing, deterministic harnesses, contract tests, and CI invariants._

- <a id="skill-whatomate"></a>**[whatomate](skills/whatomate/SKILL.md)** (`Go` · `production` · 2 patterns · from [whatomate](https://github.com/shridarpatil/whatomate)) — Engineering playbook distilled from whatomate (go, production). Use when designing or reviewing error_resilience, testing_verification where Redis queues must survive worker crashes without losing or duplicating customer messages..

### API Boundaries & Protocols

_Wire contracts, validation boundaries, serialization, and backward compatibility._

- <a id="skill-chatwoot"></a>**[chatwoot](skills/chatwoot/SKILL.md)** (`JavaScript` · `production` · 1 patterns · from [chatwoot](https://github.com/chatwoot/chatwoot)) — Engineering playbook distilled from chatwoot (javascript, production). Use when designing or reviewing api_boundary where Multi-surface frontend (dashboard, widget, survey, v3) built with Vite from one app/javascript tree. — _Related:_ [`cli-anything`](#skill-cli-anything)
- <a id="skill-cli-anything"></a>**[cli-anything](skills/cli-anything/SKILL.md)** (`Python` · `production` · 2 patterns · from [CLI-Anything](https://github.com/HKUDS/CLI-Anything)) — Engineering playbook distilled from CLI-Anything (python, production). Use when designing or reviewing api_boundary, state_management where Shotcut documents one editing session per process. Its REPL replaces the active project, and its XML…. — _Related:_ [`chatwoot`](#skill-chatwoot), [`rusket`](#skill-rusket)

## Browse by Language

### Go

- **[whatomate](skills/whatomate/SKILL.md)** — 2 patterns · Domains: `error_resilience`, `testing_verification`

### JavaScript

- **[chatwoot](skills/chatwoot/SKILL.md)** — 1 patterns · Domains: `api_boundary`

### Python

- **[cli-anything](skills/cli-anything/SKILL.md)** — 2 patterns · Domains: `api_boundary`, `state_management`
- **[rusket](skills/rusket/SKILL.md)** — 1 patterns · Domains: `memory_performance`

## Skill Cross-Link Map

| Skill | Language | Domains | Related Skills |
| :--- | :--- | :--- | :--- |
| [chatwoot](skills/chatwoot/SKILL.md) | JavaScript | `api_boundary` | [cli-anything](skills/cli-anything/SKILL.md) (api_boundary) |
| [cli-anything](skills/cli-anything/SKILL.md) | Python | `api_boundary`, `state_management` | [chatwoot](skills/chatwoot/SKILL.md) (api_boundary)<br>[rusket](skills/rusket/SKILL.md) (same lang) |
| [rusket](skills/rusket/SKILL.md) | Python | `memory_performance` | [cli-anything](skills/cli-anything/SKILL.md) (same lang) |
| [whatomate](skills/whatomate/SKILL.md) | Go | `error_resilience`, `testing_verification` | _None yet_ |

## Using a Skill

Copy or symlink any skill directory into your coding agent's skills folder:

```bash
# Claude Code / Codex / Antigravity
git clone https://github.com/imMamdouhaboammar/awesome-distilled-skills.git
cp -r awesome-distilled-skills/skills/<skill-slug> ~/.agents/skills/
```

## Auto-Publishing from `distill-anything`

Any skill generated by `distill-anything` can be published here automatically:

```bash
# Publish an existing skill directory and set this repo as default
distill-anything publish .claude/skills/<skill-slug> --repo imMamdouhaboammar/awesome-distilled-skills --set-default

# All subsequent distill-anything runs auto-publish here (use --no-publish to skip)
distill-anything https://github.com/example/repo
```

---

_Generated automatically by [`scripts/build-index.ts`](scripts/build-index.ts)._
