---
name: frontend-design
description: Create distinctive, production-grade, accessible frontend interfaces that avoid the generic AI-generated look. Use this whenever the user asks to build or restyle a web page, app screen, component, landing page, dashboard, prototype or UI of any kind (HTML/CSS/JS, React, Vue, Svelte, Tailwind), asks to "make it look good", "make it beautiful", "polish the UI", or is building a product where visual quality and usability matter - including accessibility-focused products for people with disabilities.
---

# Frontend Design

Build interfaces that look like a skilled product designer made them on purpose: one
clear visual idea, executed consistently, usable by everyone. Generic output - purple
gradients, centred hero with three feature cards, emoji icons, Inter on white - reads as
"made by AI" and loses trust in seconds.

## 1. Decide before you draw

Answer these in two or three lines before writing code:
- **Who uses it, in what situation?** (one hand on a tablet in a hospital bed is not
  the same as a designer on a 27-inch monitor)
- **What is the one primary action** on each screen? Make it the most visible thing.
- **What is the tone?** Pick a nameable direction (calm and editorial, warm and
  tactile, sharp and technical) and commit to it.

## 2. Build a small system first

Define design tokens as CSS custom properties on `:root` and use only them:
- **Colour:** a ground, an ink, one accent, one danger/urgent colour, plus muted text
  and a line colour. Check contrast: body text at least 4.5:1, large text 3:1. Colours
  that must be told apart should also differ in lightness, not only hue.
- **Type:** one or two families chosen for the subject, a clear scale (for example
  15 / 18 / 22 / 30 / 44), and generous line height for body text.
- **Space and shape:** a spacing scale (4 or 8 based), a radius scale, one shadow at
  most. Consistency matters more than any single value.
- **Dark mode:** redefine tokens under `prefers-color-scheme: dark` when it fits.

## 3. Layout and hierarchy

- Use CSS grid and flexbox with `gap`; avoid magic margins.
- One focal point per screen; secondary actions are quieter (outline, smaller, muted).
- Group related controls; separate groups with space before reaching for borders.
- Test at phone width (375px) and the target device; nothing scrolls sideways.

## 4. Motion and detail

- Animate purposefully: state changes, appearing suggestions, pressed buttons. 150-250ms,
  ease-out. Respect `prefers-reduced-motion`.
- Icons: one consistent stroke icon set or inline SVG, never emoji as UI.
- Empty, loading and error states are part of the design - write them.
- Real copy, not lorem ipsum. Short, human, specific.

## 5. Accessibility is not optional

- Semantic elements: `button`, `a href`, `label` + `input`, headings in order.
- Every icon-only button gets an `aria-label`. Visible focus rings.
- Touch targets at least 44px (64px+ for motor-impaired users).
- Live regions (`aria-live`) for content that changes without user action.
- Never rely on colour alone to carry meaning.

## 6. Designing for people with disabilities or in vulnerable situations

When the product serves people with aphasia, motor, cognitive or visual impairments:
- Fewer choices per screen (about three), no nested menus, no time limits.
- Very large targets, generous spacing, forgiving hit areas; avoid drag and long press.
- Highly legible type (Atkinson Hyperlegible is a strong default), big sizes.
- Keep conventions users already know (for AAC: Fitzgerald-key colour coding).
- Adult, dignified tone: no cartoon styling or childish language.
- Make every action reversible and the emergency path one tap away.

## 7. Before you hand over

Check in a real browser: layout at phone and target sizes, keyboard navigation,
contrast, console errors. Report what you checked and what you did not.
