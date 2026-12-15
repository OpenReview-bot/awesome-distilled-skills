# Awesome Distilled Skills [![Awesome](https://awesome.re/badge.svg)](https://awesome.re)

> Curated, auto-categorized, and cross-linked repository of verified **Agent Skills** extracted by [`distill-anything`](https://github.com/imMamdouhaboammar/distill-anything).

![Skills](https://img.shields.io/badge/skills-4-blue?style=flat-square) ![Patterns](https://img.shields.io/badge/verified%20patterns-31-brightgreen?style=flat-square) ![Languages](https://img.shields.io/badge/languages-3-orange?style=flat-square)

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

### Architecture & Modularity

_System boundaries, layering, plugin/extensibility seams, and dependency inversion._

- <a id="skill-openbot"></a>**[openbot](skills/openbot/SKILL.md)** (`TypeScript` · `production` · 4 patterns · from [OpenBot](https://github.com/CopilotKit/OpenBot)) — Engineering playbook distilled from OpenBot (typescript, production). Use when designing or reviewing error_resilience, memory_performance, architecture where The Recorder runs as a Chrome MV3 extension whose service worker can restart at any time,…. — _Related:_ [`router`](#skill-router), [`rusket`](#skill-rusket)
- <a id="skill-router"></a>**[router](skills/router/SKILL.md)** (`Go` · `production` · 24 patterns · from [router](https://github.com/weave-os/router)) — Engineering playbook distilled from router (go, production). Use when designing or reviewing memory_performance, architecture, concurrency where Committed streaming responses must never be replayed. — _Related:_ [`openbot`](#skill-openbot), [`cli-anything`](#skill-cli-anything), [`rusket`](#skill-rusket)

### Concurrency & Parallelism

_Lock-free primitives, async coordination, backpressure, and worker pools._

- <a id="skill-router"></a>**[router](skills/router/SKILL.md)** (`Go` · `production` · 24 patterns · from [router](https://github.com/weave-os/router)) — Engineering playbook distilled from router (go, production). Use when designing or reviewing memory_performance, architecture, concurrency where Committed streaming responses must never be replayed. — _Related:_ [`openbot`](#skill-openbot), [`cli-anything`](#skill-cli-anything), [`rusket`](#skill-rusket)

### Memory & Performance

_Cache locality, zero-copy pipelines, allocation control, and hot-path optimization._

- <a id="skill-openbot"></a>**[openbot](skills/openbot/SKILL.md)** (`TypeScript` · `production` · 4 patterns · from [OpenBot](https://github.com/CopilotKit/OpenBot)) — Engineering playbook distilled from OpenBot (typescript, production). Use when designing or reviewing error_resilience, memory_performance, architecture where The Recorder runs as a Chrome MV3 extension whose service worker can restart at any time,…. — _Related:_ [`router`](#skill-router), [`rusket`](#skill-rusket)
- <a id="skill-router"></a>**[router](skills/router/SKILL.md)** (`Go` · `production` · 24 patterns · from [router](https://github.com/weave-os/router)) — Engineering playbook distilled from router (go, production). Use when designing or reviewing memory_performance, architecture, concurrency where Committed streaming responses must never be replayed. — _Related:_ [`openbot`](#skill-openbot), [`cli-anything`](#skill-cli-anything), [`rusket`](#skill-rusket)
- <a id="skill-rusket"></a>**[rusket](skills/rusket/SKILL.md)** (`Python` · `research_prototype` · 1 patterns · from [rusket](https://github.com/bmsuisse/rusket)) — Use when an exact bitmap intersection filter rejects many equal-width pairs and accepted masks need independent ownership for later traversal. Skip when rejected masks or counts are needed, or results must live in one contiguous arena. — _Related:_ [`openbot`](#skill-openbot), [`router`](#skill-router), [`cli-anything`](#skill-cli-anything)

### Error Resilience & Recovery

_Retries with jitter, circuit breakers, graceful degradation, and fault isolation._

- <a id="skill-openbot"></a>**[openbot](skills/openbot/SKILL.md)** (`TypeScript` · `production` · 4 patterns · from [OpenBot](https://github.com/CopilotKit/OpenBot)) — Engineering playbook distilled from OpenBot (typescript, production). Use when designing or reviewing error_resilience, memory_performance, architecture where The Recorder runs as a Chrome MV3 extension whose service worker can restart at any time,…. — _Related:_ [`router`](#skill-router), [`rusket`](#skill-rusket)
- <a id="skill-router"></a>**[router](skills/router/SKILL.md)** (`Go` · `production` · 24 patterns · from [router](https://github.com/weave-os/router)) — Engineering playbook distilled from router (go, production). Use when designing or reviewing memory_performance, architecture, concurrency where Committed streaming responses must never be replayed. — _Related:_ [`openbot`](#skill-openbot), [`cli-anything`](#skill-cli-anything), [`rusket`](#skill-rusket)

### State Management & Persistence

_Deterministic transitions, atomic updates, caching, and transactional integrity._

- <a id="skill-cli-anything"></a>**[cli-anything](skills/cli-anything/SKILL.md)** (`Python` · `production` · 2 patterns · from [CLI-Anything](https://github.com/HKUDS/CLI-Anything)) — Engineering playbook distilled from CLI-Anything (python, production). Use when designing or reviewing api_boundary, state_management where Shotcut documents one editing session per process. Its REPL replaces the active project, and its XML…. — _Related:_ [`router`](#skill-router), [`rusket`](#skill-rusket)
- <a id="skill-router"></a>**[router](skills/router/SKILL.md)** (`Go` · `production` · 24 patterns · from [router](https://github.com/weave-os/router)) — Engineering playbook distilled from router (go, production). Use when designing or reviewing memory_performance, architecture, concurrency where Committed streaming responses must never be replayed. — _Related:_ [`openbot`](#skill-openbot), [`cli-anything`](#skill-cli-anything), [`rusket`](#skill-rusket)

### Testing & Verification

_Property testing, deterministic harnesses, contract tests, and CI invariants._

- <a id="skill-router"></a>**[router](skills/router/SKILL.md)** (`Go` · `production` · 24 patterns · from [router](https://github.com/weave-os/router)) — Engineering playbook distilled from router (go, production). Use when designing or reviewing memory_performance, architecture, concurrency where Committed streaming responses must never be replayed. — _Related:_ [`openbot`](#skill-openbot), [`cli-anything`](#skill-cli-anything), [`rusket`](#skill-rusket)

### API Boundaries & Protocols

_Wire contracts, validation boundaries, serialization, and backward compatibility._

- <a id="skill-cli-anything"></a>**[cli-anything](skills/cli-anything/SKILL.md)** (`Python` · `production` · 2 patterns · from [CLI-Anything](https://github.com/HKUDS/CLI-Anything)) — Engineering playbook distilled from CLI-Anything (python, production). Use when designing or reviewing api_boundary, state_management where Shotcut documents one editing session per process. Its REPL replaces the active project, and its XML…. — _Related:_ [`router`](#skill-router), [`rusket`](#skill-rusket)
- <a id="skill-router"></a>**[router](skills/router/SKILL.md)** (`Go` · `production` · 24 patterns · from [router](https://github.com/weave-os/router)) — Engineering playbook distilled from router (go, production). Use when designing or reviewing memory_performance, architecture, concurrency where Committed streaming responses must never be replayed. — _Related:_ [`openbot`](#skill-openbot), [`cli-anything`](#skill-cli-anything), [`rusket`](#skill-rusket)

## Browse by Language

### Go

- **[router](skills/router/SKILL.md)** — 24 patterns · Domains: `api_boundary`, `architecture`, `concurrency`, `error_resilience`, `memory_performance`, `state_management`, `testing_verification`

### Python

- **[cli-anything](skills/cli-anything/SKILL.md)** — 2 patterns · Domains: `api_boundary`, `state_management`
- **[rusket](skills/rusket/SKILL.md)** — 1 patterns · Domains: `memory_performance`

### TypeScript

- **[openbot](skills/openbot/SKILL.md)** — 4 patterns · Domains: `architecture`, `error_resilience`, `memory_performance`

## Skill Cross-Link Map

| Skill | Language | Domains | Related Skills |
| :--- | :--- | :--- | :--- |
| [cli-anything](skills/cli-anything/SKILL.md) | Python | `api_boundary`, `state_management` | [router](skills/router/SKILL.md) (api_boundary, state_management)<br>[rusket](skills/rusket/SKILL.md) (same lang) |
| [openbot](skills/openbot/SKILL.md) | TypeScript | `architecture`, `error_resilience`, `memory_performance` | [router](skills/router/SKILL.md) (architecture, error_resilience, memory_performance)<br>[rusket](skills/rusket/SKILL.md) (memory_performance) |
| [router](skills/router/SKILL.md) | Go | `api_boundary`, `architecture`, `concurrency`, `error_resilience`, `memory_performance`, `state_management`, `testing_verification` | [openbot](skills/openbot/SKILL.md) (architecture, error_resilience, memory_performance)<br>[cli-anything](skills/cli-anything/SKILL.md) (api_boundary, state_management)<br>[rusket](skills/rusket/SKILL.md) (memory_performance) |
| [rusket](skills/rusket/SKILL.md) | Python | `memory_performance` | [openbot](skills/openbot/SKILL.md) (memory_performance)<br>[router](skills/router/SKILL.md) (memory_performance)<br>[cli-anything](skills/cli-anything/SKILL.md) (same lang) |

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
