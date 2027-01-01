# Architecture and plan
Site: static ES modules + CSS, no bundler. `build.mjs` turns Markdown in `content/` into JSON in `docs/data/` and fails on thin or duplicate content.
Why not React for the site itself: it is hosted as static files and must open fast on a phone. React + TypeScript is taught and used in the learner projects.
Routing: plain hash names (`#lesson-di`). Rendering: one view function per page in `docs/views.js`.
Progress: key/value records `{v, t}` in localStorage, synced to a private per-user database when the host offers one. Last write wins per key.
Code: everything in `labs/` and `projects/` is compiled and run before publishing; lessons embed those files, so shown code is tested code.
## Record keys
done_<lesson> | bm_<id> | note_<lesson> | quiz_<ms> | code_<id> | proj_<id>_<step> | day_<n>_<item> | study_<yyyy-mm-dd> | conf_<questionId> | wrong_<mcqId>
## Milestones
1 Platform + Week 1 + Project 1 | 2 Prompting + OpenAI API (M3, M4) | 3 Embeddings + RAG + Project 2 (M5, M6) | 4 Agents, SK/Agent Framework, MCP + Projects 3, 4 (M7-M9) | 5 Azure, security, Python + Project 5 (M10-M12) | 6 remaining C# and AI topics, question banks to target counts
