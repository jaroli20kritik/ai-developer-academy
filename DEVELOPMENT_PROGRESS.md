# Development progress
Last update: 1 January 2027, core lessons for all eight weeks.

## Counts against the brief
| Item | Done | Target |
|---|---|---|
| Days with a lesson | 56 (7 full 16-part, 49 core) | 56 in the 16-part format |
| Topics covered by a lesson | 187 | 206 |
| MCQs | 217 | 500 |
| Interview questions, all types | 178 (10 are scenarios) | 500+, with 200+ scenarios |
| Coding challenges | 10 | 100 C#, 100 SQL |
| Glossary terms | 66 | 200 |
| Full project guides with source | 1 | 5 |

A core lesson has: simple explanation, Hinglish, worked examples, mistakes, 2 interview questions, 3 MCQs, recap, sources. It does not yet have 10 interview questions or a line-by-line code section.

## Completed features
Dashboard, roadmap, modules, daily plan, lessons, interview bank with filters and ratings, quiz engine, coding practice, project guide, diagrams, glossary, revision, progress tracker, mock interview, search, bookmarks, notes, light and dark themes, backup and restore, per-user sync.

## Verified
- All `labs/*.cs` compiled and run on .NET 10 (SDK 10.0.116). SQL run on PostgreSQL 16.
- Project 1: 8 end-to-end checks pass against a fake provider.
- 39 examples in `content/days` are run by `node verify.mjs`, which compares real output with the page.
- Browser test: 102 pages, no dead links, no overflow at 375 px, all diagrams drawn, quiz, mock, search and persistence flows.

## Not verified
- Library examples (Microsoft.Extensions.AI, Agent Framework, MCP, EF Core, Azure, GitHub Actions). They follow the official docs and are labelled on the page. NuGet was not reachable.
- Project 1 against the live OpenAI API (no key). Its Dockerfile (no Docker here).
- SQL on SQL Server, Oracle or DB2.

## Current architecture
See ARCHITECTURE.md. Edit `content/`, run `node build.mjs`, commit, and GitHub Pages serves `docs/`.

## Files
`content/` lessons, scenarios, glossary, course data. `labs/` runnable code and its real output. `projects/` Project 1 and tests. `docs/` index.html, style.css, app.js, views.js, ui.js, store.js, data/. `build.mjs` build and quality gate.

## Known issues
- 19 topics have no lesson yet and are marked on the page.
- Official docs change often. Re-check model names, MCP and Agent Framework at each milestone.

## Next steps
1. Grow the RAG lessons (days 29 to 35) to the 16-part format and ship Project 2 with full source.
2. Same for weeks 2 and 3, then 6, 7 and 8, with Projects 3 to 5.
3. Write the 19 remaining topics, mostly C# revision.
4. Extend MCQs, interview questions, SQL and C# challenges, and the glossary to target.

Facts to build on (checked 1 January 2027): .NET 10 is the LTS release (support to November 2028). Microsoft Agent Framework 1.0 succeeded Semantic Kernel in April 2026. MCP C# SDK 2.x follows the 2026-07-28 specification, with stateless HTTP by default. Azure AI Foundry is now Microsoft Foundry.
