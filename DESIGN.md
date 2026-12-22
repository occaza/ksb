# KarsaBuilder Design Direction

## Identity & Purpose

- **Product:** Universal Web Foundation (UWF) / KarsaBuilder — reusable web application starter template.
- **Mode:** `Operate` for Admin Dashboard, `Read` / `Persuade` depending on derived Public Website.
- **Visual Direction:** Minimalist Neutral. Neutral core dashboard so every derived project defines its own brand identity via theme tokens and configuration without modifying core structure.

## Palette & Theme

- **Core Base:** Neutral white/off-white (`--background`, `--card`) in light mode; deep neutral charcoal in dark mode (`.dark`).
- **Accent:** Configurable per project via CSS variables (`--primary`, `--accent`). Default stays neutral high-contrast until project branding is set.
- **Contrast:** Minimum 4.5:1 for normal text, 3:1 for large text and UI boundaries.
- **Bans:** No default blue-purple gradients, no page-wide glassmorphism, no decorative glows or pulsing status dots.

## Typography & Hierarchy

- Clean sans-serif system/UI stack with clear scale between page heading (`h1`), section heading (`h2`), body, and muted metadata.
- Tabular figures for metrics, timestamps, and tables.

## Layout & Spacing

- Dashboard: flat ground plane, crisp 1px borders (`--border`), restrained radius (`0.5rem`), shadows reserved only for overlays/popovers.
- Public shell: responsive header, main content, footer; structure follows real content needs.

## Motion

- Subtle, purposeful transitions (`150ms–200ms`) for interactive states (hover, focus, dropdowns, dialogs).
- Respect `prefers-reduced-motion: reduce`.
- No endless loops or decorative animations.
