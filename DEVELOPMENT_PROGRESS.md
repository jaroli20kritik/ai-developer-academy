# Development progress
Last update: 1 January 2027, end of milestone 1.

## Counts against the brief
| Item | Done | Target |
|---|---|---|
| Lessons in the 16-part format | 7 lessons covering 19 topics | 206 topics |
| MCQs | 70 | 500 |
| Interview questions, all types | 80 (10 are scenarios) | 500+, with 200+ scenarios |
| Coding challenges | 10 (3 SQL, 2 LINQ) | 100 C#, 100 SQL |
| Glossary terms | 66 | 200 |
| Requested architecture diagrams | 11 | 11 |
| Full project guides | 1 | 5 |
| Study days with full content | 7 | 56 |

## Completed features
Dashboard, roadmap, modules, daily plan, lessons, interview bank with filters and ratings, quiz engine, coding practice, project guide, diagrams, glossary, revision, progress tracker, mock interview, search, bookmarks, notes, light and dark themes, backup and restore, per-user sync.

## Verified
- All `labs/*.cs` compiled and run on .NET 10 (SDK 10.0.116). SQL run on PostgreSQL 16.
- Project 1: 8 end-to-end checks pass against a fake provider.
- Browser test: 51 pages, no dead links, no overflow at 375 px, all diagrams drawn, quiz, mock, search and persistence flows.

## Not verified
- Project 1 against the live OpenAI API (no key). Its Dockerfile (no Docker here).
- SQL on SQL Server, Oracle or DB2.

## Current architecture
See ARCHITECTURE.md. Edit `content/`, run `node build.mjs`, commit, and GitHub Pages serves `docs/`.

## Files
`content/` lessons, scenarios, glossary, course data. `labs/` runnable code and its real output. `projects/` Project 1 and tests. `docs/` index.html, style.css, app.js, views.js, ui.js, store.js, data/. `build.mjs` build and quality gate.

## Known issues
- Pending topics are listed with their milestone and have no lesson yet.
- Official docs change often. Re-check model names, MCP and Agent Framework at each milestone.

## Next steps
1. Milestone 2: modules 3 and 4, weeks 2 and 3, 30 prompt exercises, Project 1 on the official SDK with `IChatClient`.
2. Milestone 3: modules 5 and 6, weeks 4 and 5, Project 2 (Chat With PDF, React + TypeScript, pgvector).
3. Milestone 4: modules 7 to 9, week 6, Projects 3 and 4.
4. Milestone 5: modules 10 to 12, weeks 7 and 8, Project 5.
5. Milestone 6: remaining C# and AI topics, question banks to target.

Facts to build on (checked 1 January 2027): .NET 10 is the LTS release (support to November 2028). Microsoft Agent Framework 1.0 succeeded Semantic Kernel in April 2026. MCP C# SDK 2.x follows the 2026-07-28 specification, with stateless HTTP by default.
