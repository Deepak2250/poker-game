# AGENTS.md

# Development Guidelines — Private Poker Application

## 1. Purpose

This file defines how AI coding agents should work on this project.

All agents must follow these guidelines when inspecting, planning, implementing, debugging, or modifying the application.

The goal is to build a reliable, maintainable and professional application while helping the developer understand the code.

## 2. Before Starting Any Task

Before making changes:

1. Inspect the existing project structure.
2. Read `GEMINI.md` for project context.
3. Read `DESIGN_GUIDELINES.md` when working on UI or frontend design, if it exists.
4. Inspect the relevant existing files and components.
5. Understand the current implementation before proposing replacements.
6. Identify dependencies and existing patterns before introducing new ones.

Never assume that a feature, package, component or configuration is missing without checking.

## 3. Development Workflow

Follow this workflow for meaningful tasks:

1. **Understand:** Identify the requested outcome and inspect the relevant code.
2. **Plan:** Briefly explain the proposed approach and files likely to change.
3. **Implement:** Make focused, incremental changes.
4. **Verify:** Run appropriate checks and inspect the result.
5. **Explain:** Summarize what changed and why.

Do not implement unrelated features while working on a specific task.

Do not make large architectural changes without discussing them first.

## 4. Existing Project Protection

- Work inside the existing Next.js project.
- Do not create a separate React application.
- Do not reinstall dependencies that are already available.
- Preserve working functionality and existing configurations.
- Avoid unnecessary packages and duplicate components.
- Do not overwrite files without understanding their purpose.
- Do not delete or rename important files without approval.
- Do not introduce Docker.
- Do not introduce Redis unless explicitly approved.

If an existing implementation needs replacement, explain why before proceeding.

## 5. Code Quality

Write code that is:

- Readable and understandable.
- Modular and reusable.
- Consistent with the existing architecture.
- Type-safe wherever practical.
- Easy to test and maintain.
- Free from unnecessary complexity.

Additional rules:

- Use TypeScript consistently.
- Avoid excessive use of `any`.
- Avoid unnecessary abstractions.
- Keep components focused on their responsibilities.
- Separate UI from business logic where appropriate.
- Handle loading, error, empty and disabled states.
- Avoid hardcoded values when a reusable configuration is more appropriate.
- Use meaningful names for variables, functions and components.

Do not sacrifice maintainability just to reduce the amount of code.

## 6. Frontend and Design Standards

The existing frontend is a starting implementation, not a reason to preserve weak design decisions.

When working on the interface:

- Aim for professional, production-quality UI.
- Prioritize visual hierarchy, spacing, typography and consistency.
- Make layouts responsive across desktop and mobile browsers.
- Use reusable design patterns and components.
- Ensure buttons, forms, cards and interactive elements have clear states.
- Avoid generic layouts and unnecessary visual clutter.
- Do not introduce arbitrary colors, fonts or styling patterns.
- Follow `DESIGN_GUIDELINES.md` when it exists.

Do not redesign unrelated screens when the task only concerns one component or section.

## 7. Poker Logic and Application Integrity

Poker functionality must eventually be controlled by the server.

Never treat frontend state or mock data as authoritative game state.

Important rules:

- Never trust client-side chip balances or betting amounts.
- Never expose opponents' unrevealed cards.
- Never allow the room owner to manipulate cards or game outcomes.
- Validate player actions and permissions on the server.
- Prevent duplicate or stale actions from being processed.
- Keep chip transactions consistent and traceable.
- Preserve correct betting, side-pot and payout calculations.
- Use secure randomness for card shuffling.

AI-generated poker logic must be reviewed and tested carefully before integration.

## 8. Frontend and Backend Boundaries

The current frontend may use mock data for interface development.

Keep the code structured so that mock data can eventually be replaced by real API and realtime server data.

Do not mix mock data with production game logic.

Do not implement critical poker rules inside UI components.

The server must eventually remain the single source of truth for:

- Cards and dealing.
- Player turns and legal actions.
- Betting and pot calculations.
- Chip balances and payouts.
- Timers and game state.
- Player permissions and private information.

## 9. Security and Privacy

- Never expose `.env` values, credentials, tokens or secrets.
- Never commit secrets to Git.
- Never weaken authentication or authorization for convenience.
- Validate and sanitize untrusted input.
- Protect private room information.
- Enforce permissions on the server, not only in the UI.
- Avoid logging private cards, credentials or sensitive session data.

Ask before making changes that affect authentication, authorization, privacy or game fairness.

## 10. Testing and Verification

After making changes:

- Run relevant tests when available.
- Check TypeScript errors.
- Check for linting or build issues where appropriate.
- Verify affected screens and interactions.
- Test responsive behavior when modifying layouts.
- Check that existing functionality has not broken.

Never claim that something works unless it has been verified.

If a test cannot be performed, clearly mention that limitation.

## 11. Working With the Developer

The developer is learning full-stack development and wants to understand the implementation.

Therefore:

- Explain important code changes in beginner-friendly language.
- Explain unfamiliar concepts when they are introduced.
- Avoid dumping large amounts of unexplained code.
- Prefer manageable implementation steps.
- Explain important architectural decisions and trade-offs.
- Encourage the developer to understand and write critical application logic.

The developer wants a hybrid workflow: personally understand and lead important logic while using AI assistance for UI, boilerplate and repetitive tasks.

Do not take over the entire project without direction.

## 12. Git and File Safety

- Inspect the current Git status before significant changes.
- Do not overwrite uncommitted user work.
- Do not reset, clean, rebase or force-push without explicit approval.
- Do not create commits unless requested.
- Keep changes focused and easy to review.
- Never delete project files as a cleanup shortcut.

## 13. Completion Report

After completing a meaningful task, provide a concise report containing:

1. What was implemented.
2. Files created.
3. Files modified.
4. Important technical decisions.
5. Tests and checks performed.
6. Any known issues or unfinished work.
7. Suggested next step.

Keep the report factual. Clearly distinguish completed work from recommendations and future plans.