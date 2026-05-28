<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Agent instructions

1. Read [`Requirements.md`](../Requirements.md) first — it is the product spec.
2. Read [`ARCHITECTURE.md`](./ARCHITECTURE.md) for layer and import rules.
3. Follow patterns from `~/vocab-learning` for Docker, deploy scripts, and Prisma — but **no Clerk**.
4. Minimize Gemini API calls: exactly **one** call per quiz at creation; zero during play.
5. Keep the UI playful and animated (Wahl-O-Mat inspired), not corporate or earnest.
