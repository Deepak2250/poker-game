# DESIGN_GUIDELINES.md

# Design System & UI Guidelines — Private Poker Application

## 1. Design Vision

Build a premium, modern and professional poker experience for friends and private groups.

The application should feel like a thoughtfully designed digital poker platform rather than a generic admin dashboard or a basic gaming website.

The design should balance:

- Premium visual quality.
- Clear information hierarchy.
- Immersive poker-table experience.
- Intuitive interactions.
- Consistency across all screens.
- Excellent usability on desktop and mobile.

Every screen should feel like part of one cohesive product.

## 2. Design Philosophy

Think like a senior product designer before implementing UI.

Prioritize:

1. Visual hierarchy over decoration.
2. Usability over unnecessary effects.
3. Consistency over isolated design experiments.
4. Clear interactions over clever but confusing layouts.
5. Purposeful details over excessive visual complexity.

Avoid generic AI-generated dashboard aesthetics.

Do not use random gradients, excessive glassmorphism, unnecessary glowing effects, oversized rounded cards or decorative elements without a clear purpose.

Every visual decision should have a reason.

## 3. Visual Direction

The overall visual identity should communicate:

- Premium.
- Modern.
- Sophisticated.
- Immersive.
- Trustworthy.
- Social and welcoming.

The poker table should be the visual centerpiece during gameplay.

The lobby, room creation and other screens should share the same visual language without competing with the table experience.

Before making major visual changes:

1. Inspect the existing interface.
2. Identify its strongest and weakest design decisions.
3. Review layout, typography, spacing, colors and component consistency.
4. Propose a cohesive visual direction.
5. Explain major design decisions before implementing a full redesign.

Do not arbitrarily replace the entire visual identity without reviewing the existing implementation.

## 4. Color System

Use a deliberate and consistent color palette.

The palette should distinguish:

- Primary application surfaces.
- Secondary surfaces.
- Main text.
- Muted text.
- Borders and dividers.
- Primary actions.
- Secondary actions.
- Success, warning and error states.
- Poker-specific elements such as suits, cards and chips.

Requirements:

- Maintain sufficient text contrast.
- Avoid too many competing accent colors.
- Use semantic colors consistently.
- Keep card suits visually distinguishable.
- Ensure action buttons are immediately recognizable.

Define reusable color tokens instead of repeating arbitrary color values throughout components.

Exact color values should be selected after auditing the existing frontend and establishing the visual direction.

## 5. Typography

Typography should feel intentional and professional.

Establish a clear hierarchy for:

- Page titles.
- Section headings.
- Player names.
- Chip balances.
- Pot amounts.
- Card values.
- Button labels.
- Supporting information.
- Timers and game status.

Requirements:

- Use a limited, consistent font system.
- Maintain readable font sizes.
- Use appropriate font weights.
- Avoid unnecessary uppercase text.
- Use tabular numerals for chip amounts, timers and other changing numerical values where appropriate.
- Ensure important information remains legible at smaller screen sizes.

Do not introduce multiple fonts without a clear reason.

## 6. Layout and Spacing

Use a consistent spacing system throughout the application.

Requirements:

- Establish clear alignment and spacing rules.
- Keep layouts balanced and uncluttered.
- Use consistent container widths.
- Maintain predictable component spacing.
- Avoid cramped interfaces.
- Avoid excessive empty space that weakens information hierarchy.
- Keep important actions accessible.

Use reusable layout patterns rather than styling every screen independently.

## 7. Poker Table Experience

The poker table is the most important interface in the application.

It should feel immersive, polished and easy to understand.

The table should clearly communicate:

- Player positions.
- Player identities and avatars.
- Chip stacks.
- Current bets.
- Dealer button.
- Small blind and big blind.
- Community cards.
- Pot amount.
- Current player's turn.
- Remaining action time.
- Player status.

### Table design requirements

- Use a balanced table shape and proportions.
- Position seats logically around the table.
- Ensure player information does not overlap.
- Keep the community cards visually prominent.
- Make the pot amount easy to identify.
- Highlight the active player clearly.
- Display folded, disconnected and all-in states distinctly.
- Maintain visual balance when fewer than 10 players are seated.
- Avoid excessive decorations that distract from gameplay.

The table must remain readable with up to 10 seated players.

## 8. Playing Cards and Chips

Cards and chips are essential visual elements.

### Playing cards

- Use consistent card dimensions and proportions.
- Make rank and suit easy to recognize.
- Maintain clear contrast between red and black suits.
- Use consistent card backs.
- Make face-down and revealed cards visually distinct.
- Ensure cards remain readable on smaller screens.

### Poker chips

- Use visually distinct chip designs.
- Ensure chip values are readable.
- Avoid overly decorative chip designs that reduce clarity.
- Maintain consistent sizing and styling.
- Make chip stacks easy to distinguish from individual bets.

## 9. Player Seats and Status

Player components should communicate information without overcrowding the table.

Each player position should support:

- Avatar.
- Display name.
- Chip balance.
- Current bet.
- Player status.
- Dealer or blind indicator.
- Turn indicator.

Support clear visual states for:

- Active.
- Waiting.
- Folded.
- All-in.
- Disconnected.
- Sitting out.
- Spectating.

Do not rely on color alone to communicate important states.

## 10. Game Controls

The action controls must be intuitive and immediately understandable.

Support:

- Fold.
- Check.
- Call.
- Bet/Raise.
- All-in.

Requirements:

- Make the available action obvious.
- Highlight the primary available action.
- Clearly show disabled actions.
- Display call amounts and raise values.
- Provide an understandable raise control.
- Prevent accidental interaction through appropriate spacing.
- Keep controls accessible without covering important table information.

The controls should adapt to the current game state rather than displaying every action as permanently available.

## 11. Lobby and Room Creation

The lobby should feel like part of the same product as the poker table.

It should make the following tasks simple:

- Create a private room.
- Join using an invite code or link.
- View room information.
- Request player access.
- Request spectator access.
- View pending approval.
- Manage room members.

Room creation forms should be simple, clearly grouped and easy to understand.

Avoid unnecessary configuration options that make creating a room complicated.

## 12. Components and Design Consistency

Build reusable UI components wherever appropriate.

Examples:

- Buttons.
- Inputs.
- Dialogs.
- Cards.
- Player profiles.
- Player seats.
- Playing cards.
- Poker chips.
- Status indicators.
- Navigation elements.
- Notifications.
- Loading states.

Components should have consistent:

- Typography.
- Spacing.
- Colors.
- Borders.
- Radius.
- Interaction states.
- Responsive behavior.

Avoid creating slightly different versions of the same component across different screens without a reason.

## 13. Motion and Interaction

Motion should improve understanding and provide useful feedback.

Appropriate examples:

- Card dealing.
- Community card reveals.
- Chip movement.
- Player turn changes.
- Button hover and press feedback.
- Dialog transitions.
- Notifications.
- Loading transitions.

Requirements:

- Keep animations smooth and purposeful.
- Avoid excessive animation.
- Do not delay important interactions with unnecessary effects.
- Respect reduced-motion preferences.
- Ensure animations do not interfere with gameplay or readability.

Prioritize functional correctness over animation complexity.

## 14. Responsive Design

The application must work well on desktop and mobile browsers.

Do not simply shrink the desktop layout to fit a mobile screen.

Consider how each screen should adapt.

### Desktop

- Use available space effectively.
- Keep the table balanced and immersive.
- Maintain comfortable spacing between players.
- Keep controls and information accessible.

### Mobile

- Prioritize the table, cards and action controls.
- Keep important player information readable.
- Prevent horizontal overflow.
- Avoid overlapping player seats.
- Make buttons comfortable to tap.
- Adapt the table layout intelligently.
- Ensure the current player's actions remain easy to reach.

Test layouts at multiple viewport sizes.

## 15. UI States and Accessibility

Every interactive component should have appropriate states.

Consider:

- Default.
- Hover.
- Active.
- Focused.
- Disabled.
- Loading.
- Success.
- Error.

Accessibility requirements:

- Maintain sufficient color contrast.
- Use semantic HTML elements.
- Provide keyboard navigation where appropriate.
- Make interactive elements identifiable.
- Provide accessible labels.
- Do not communicate critical information through color alone.

## 16. Design Quality Review

Before considering a screen complete, review it from the perspective of a professional product designer.

Ask:

1. Does the screen look polished and intentional?
2. Is the visual hierarchy clear?
3. Are spacing and alignment consistent?
4. Is the typography readable?
5. Are the most important actions obvious?
6. Does the screen match the rest of the application?
7. Does it work at different viewport sizes?
8. Are there unnecessary decorative elements?
9. Does the interface feel like a real product rather than a basic prototype?
10. Are all interactive states accounted for?

Do not consider a screen finished simply because it renders without errors.

## 17. Implementation Rules

- Inspect existing components before redesigning them.
- Preserve working functionality during visual improvements.
- Separate reusable design components from page-specific layouts.
- Use consistent design tokens.
- Avoid unnecessary dependencies.
- Do not hardcode inconsistent styling throughout the project.
- Do not redesign unrelated screens without approval.
- Explain significant visual and structural changes.
- Verify the actual rendered interface after implementation.

The goal is not just to make the application look attractive in a screenshot. It must remain usable, consistent and functional during real interactions.