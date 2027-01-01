# AI developer academy

An eight-week training site for .NET developers moving into generative AI, with lessons in English and Hinglish.

**Open it:** https://jaroli20kritik.github.io/ai-developer-academy/

Milestone 1 is complete: the platform, Week 1 (7 lessons), 70 MCQs, 80 interview questions, 10 coding challenges and a full ASP.NET Core chatbot project. Later weeks show the plan only. See [DEVELOPMENT_PROGRESS.md](DEVELOPMENT_PROGRESS.md).

Progress is saved in your own browser. Use **Progress tracker > Backup** to move it to another device.

## Run locally
    node build.mjs
    npx serve docs

## Folders
- `content/` lessons, questions and course data
- `labs/` C# and SQL files used in the lessons, with their real output
- `projects/` the chatbot and its tests
- `docs/` the website

No API key is stored here. The chatbot reads its key from user secrets or an environment variable.
