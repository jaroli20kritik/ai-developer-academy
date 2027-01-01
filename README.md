# AI developer academy

An eight-week training site for .NET developers moving into generative AI, with lessons in English and Hinglish.

**Open it:** https://jaroli20kritik.github.io/ai-developer-academy/

There is a lesson for each of the 56 days, with worked examples in simple English and Hinglish. Week 1 has full-length lessons; weeks 2 to 8 have shorter core lessons. Also included: 217 MCQs, 178 interview questions, 10 coding challenges and one complete ASP.NET Core project. See [DEVELOPMENT_PROGRESS.md](DEVELOPMENT_PROGRESS.md) for what is still missing.

Progress is saved in your own browser. Use **Progress tracker > Backup** to move it to another device.

## Run locally
    node verify.mjs   # optional: runs the examples, needs .NET 10 and Python
    node build.mjs
    npx serve docs

## Folders
- `content/` lessons, questions and course data
- `labs/` C# and SQL files used in the lessons, with their real output
- `projects/` the chatbot and its tests
- `docs/` the website

No API key is stored here. The chatbot reads its key from user secrets or an environment variable.
