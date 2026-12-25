# GEMINI.md

# Private Poker Application — Project Instructions

## 1. Project Overview

We are building a private, invite-only Texas Hold'em poker web application for friends and family.

The application allows users to create private poker rooms, invite people through room codes or links, approve joining requests, and play poker together.

This application is intended for virtual chips only. It does not support real-money gambling, deposits, withdrawals, or cash-outs.

## 2. Technology Stack

The intended technology stack is:

- Next.js
- React
- TypeScript
- PostgreSQL
- Prisma ORM
- Socket.IO for real-time multiplayer functionality

Always inspect the existing project before assuming a technology is installed or configured.

## 3. Product Principles

- Private rooms only. No public matchmaking.
- Maximum 10 seated players per table.
- Spectators are supported.
- Room owners manage room settings and admission requests.
- Owners must not have unfair access to opponents' private cards or control over game outcomes.
- The server will eventually be authoritative for all poker operations.
- Virtual chips only.

## 4. Development Approach

We are developing the application incrementally.

Current direction:

- Frontend prototype first.
- Backend and database integration afterward.
- Real-time multiplayer functionality afterward.
- Security, testing and reliability throughout backend development.

Do not implement multiple major systems simultaneously without explicit approval.

## 5. Coding Rules

- Use the existing project structure.
- Use TypeScript consistently.
- Prefer reusable components and maintainable architecture.
- Avoid unnecessary dependencies.
- Do not create duplicate components or files unnecessarily.
- Do not overwrite working configurations without justification.
- Do not introduce Docker.
- Do not introduce Redis unless explicitly approved.
- Explain significant code changes in beginner-friendly language.

## 6. Project Safety

- Never expose secrets or environment variables.
- Never commit credentials.
- Never trust frontend input for financial-like chip accounting or game outcomes.
- Never expose private cards to unauthorized clients.
- Validate all future game actions on the server.
- Ask before destructive operations or major architectural changes.

## 7. Session Recovery

At the beginning of a new coding session:

1. Read this file.
2. Read AGENTS.md if it exists.
3. Read DESIGN_GUIDELINES.md if the task involves UI or frontend design.
4. Inspect the existing project structure.
5. Identify what is already implemented.
6. Identify incomplete or broken functionality.
7. Never assume previous conversations are available.

Before making significant changes, explain the intended approach.

After completing significant work, summarize:

- Files created.
- Files modified.
- Functionality implemented.
- Tests performed.
- Remaining issues.

## 8. Working With the Developer

The developer is learning full-stack development.

Do not simply generate large amounts of code without explanation.

Explain important implementation decisions, introduce concepts when needed, and work in manageable steps.

Prioritize correctness, maintainability, security and learning over speed.