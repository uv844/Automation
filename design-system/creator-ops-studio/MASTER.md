# Design System Master File

> **LOGIC:** When building a specific page, first check `design-system/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** Creator Ops Studio
**Generated:** 2026-12-04 13:13:36
**Category:** Creator Operations / AI Media Publishing
**Design Dials:** Variance 4/10 (Balanced / Modern) | Motion 2/10 (Subtle) | Density 8/10 (Dense / Dashboard)

---

## Global Rules

### Color Palette

| Role | Hex | CSS Variable |
|------|-----|--------------|
| Role | Light | Dark | CSS Variable |
|------|-------|------|--------------|
| Canvas | `#F1F4F0` | `#141A17` | `--background` |
| Surface | `#FBFCFA` | `#1C2420` | `--surface` |
| Raised surface | `#FFFFFF` | `#232D28` | `--surface-raised` |
| Foreground | `#17201C` | `#F0F4F1` | `--foreground` |
| Muted surface | `#E7ECE7` | `#29332E` | `--muted` |
| Muted text | `#4B5A52` | `#B3BEB7` | `--muted-foreground` |
| Border | `#CDD6CF` | `#39463F` | `--border` |
| Primary / action | `#176B5B` | `#91D4BE` | `--primary` |
| On primary | `#FFFFFF` | `#14201B` | `--primary-foreground` |
| Editorial accent | `#C84F3A` | `#FF927A` | `--accent` |
| On accent | `#FFFFFF` | `#241512` | `--accent-foreground` |
| Focus ring | `#176B5B` | `#91D4BE` | `--ring` |
| Error | `#B42318` | `#FF8D82` | `--destructive` |
| Queued status | `#53615A` | `#BDC7C0` | `--status-queued` |
| Running status | `#155E75` | `#7DD3E8` | `--status-running` |
| Approval status | `#805500` | `#F4CF79` | `--status-approval` |
| Scheduled status | `#176B5B` | `#91D4BE` | `--status-scheduled` |
| Failed status | `#B42318` | `#FF8D82` | `--status-failed` |

**Color Notes:** Mineral green carries primary actions; warm vermilion marks editorial emphasis, not status. Operational states always include a written label and a distinct icon or shape. Avoid pure black/white extremes and never communicate state by hue alone.

### Typography

- **Display Font:** Newsreader
- **Interface Font:** Public Sans
- **Data Font:** IBM Plex Mono
- **Mood:** editorial, precise, contemporary, operational
- **Google Fonts:** [Newsreader + Public Sans + IBM Plex Mono](https://fonts.googleapis.com/css2?family=Newsreader:wght@400;500;600&family=Public+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap)

**CSS Import:**
```css
@import url('https://fonts.googleapis.com/css2?family=Newsreader:wght@400;500;600&family=Public+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap');
```

Use Newsreader for page titles and high-value editorial moments only. Public Sans is the UI workhorse. IBM Plex Mono is reserved for task IDs, timestamps, and compact technical metadata. Do not set type size with viewport units or apply negative letter spacing.

### Spacing Variables

*Density: 8/10 — Dense / Dashboard*

| Token | Value | Usage |
|-------|-------|-------|
| `--space-1` | `4px` | Inline icon gap, compact label gap |
| `--space-2` | `8px` | Dense control padding, table cell gap |
| `--space-3` | `12px` | Input padding, compact section gap |
| `--space-4` | `16px` | Standard component padding |
| `--space-6` | `24px` | Panel and section spacing |
| `--space-8` | `32px` | Major section spacing |
| `--space-10` | `40px` | Page gutter at desktop |
| `--space-14` | `56px` | Login and page title breathing room |

Use a 4px base rhythm. Dense tables may use 8px vertical cell padding; preserve 44px minimum interactive targets even when neighboring content is dense.

### Shadow Depths

| Level | Value | Usage |
|-------|-------|-------|
| `--shadow-sm` | `0 1px 2px rgba(0,0,0,0.05)` | Subtle lift |
| `--shadow-md` | `0 4px 6px rgba(0,0,0,0.1)` | Cards, buttons |
| `--shadow-lg` | `0 10px 15px rgba(0,0,0,0.1)` | Modals, dropdowns |
| `--shadow-xl` | `0 20px 25px rgba(0,0,0,0.15)` | Hero images, featured cards |

---

## Component Specs

### Buttons and Action States

```css
/* Primary Button */
.btn-primary {
  background: var(--primary);
  color: var(--primary-foreground);
  min-height: 40px;
  padding: 0 16px;
  border-radius: 6px;
  font-weight: 600;
  transition: background-color 160ms ease, color 160ms ease, box-shadow 160ms ease;
  cursor: pointer;
}

.btn-primary:hover {
  filter: brightness(0.94);
}

.btn-primary:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
.btn-primary:disabled { opacity: 0.52; cursor: not-allowed; }
.btn-primary[aria-busy="true"] { cursor: progress; }

/* Secondary Button */
.btn-secondary {
  background: transparent;
  color: var(--foreground);
  border: 1px solid var(--border);
  min-height: 40px;
  padding: 0 16px;
  border-radius: 6px;
  font-weight: 600;
  transition: background-color 160ms ease, border-color 160ms ease;
  cursor: pointer;
}
```

### Panels and Selection States

```css
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 16px;
}

.queue-item[aria-current="true"] {
  border-inline-start: 3px solid var(--primary);
  background: var(--muted);
}

.queue-item:focus-visible { outline: 2px solid var(--ring); outline-offset: -2px; }
```

### Inputs

```css
.input {
  min-height: 42px;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 5px;
  font-size: 14px;
  transition: border-color 160ms ease, box-shadow 160ms ease;
}

.input:focus {
  border-color: var(--ring);
  outline: 2px solid var(--ring);
  outline-offset: 1px;
}

.input[aria-invalid="true"] { border-color: var(--destructive); }
.input:disabled { background: var(--muted); color: var(--muted-foreground); cursor: not-allowed; }
```

### Modals

```css
.modal-overlay {
  background: rgb(12 18 15 / 58%);
}

.modal {
  background: var(--surface-raised);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 24px;
  box-shadow: var(--shadow-lg);
  max-width: 560px;
  width: 90%;
}

### Status, Tables, and Preview

- Status badges use an icon or shape plus a concise text label; use the status color token as supporting emphasis only.
- Table rows remain at least 48px tall, keep IDs and timestamps in monospace, and expose sorting and row actions to keyboard users.
- Thumbnail preview uses a stable 16:9 frame. Skeletons preserve that ratio; mobile-safe-zone overlays are opt-in and labeled.
- Loading, success, empty, stale, and error states each have a visible message. Toasts announce asynchronous results through a polite live region.
- Destructive actions require a clear target and confirmation. A successful approval immediately disables duplicate submission and announces the publishing state.
```

---

## Style Guidelines

**Style:** Minimalism & Swiss Style, adapted for an editorial creator-operations workbench

**Keywords:** Clean, simple, spacious, functional, white space, high contrast, geometric, sans-serif, grid-based, essential

**Best For:** Enterprise apps, dashboards, documentation sites, SaaS platforms, professional tools

**Key Effects:** Crisp rules, strong alignment, restrained surface contrast, fast 160ms transitions, no layout-shifting hover effects

### Page Pattern

**Pattern Name:** Creator Operations Command Center

- **Conversion Strategy:** Prioritize the next operational decision. Keep queue health, approval work, channel state, and failures visible without marketing-style hero content.
- **Primary actions:** Upload tasks, review draft, approve and schedule, request a revision.
- **Section Order:** Persistent role-aware navigation > compact page title and context > KPI strip > task table or review workspace > contextual details.

---

## Motion

**State transitions** (Subtle) — Trigger: task state, menu, or toast change | Duration: 140-180ms | Easing: ease-out

```js
<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.16, ease: 'easeOut' }} />
```

**Framework notes:** Use Framer Motion only for state changes that benefit from continuity. Respect `prefers-reduced-motion`; render semantic state changes immediately and never animate essential task information into view.

- ✅ Animate opacity or a small color change; keep the interface calm during polling
- ❌ Do not animate layout dimensions, row positions, or repeated polling updates
- ✅ Disable nonessential motion under `prefers-reduced-motion: reduce`

---

## Anti-Patterns (Do NOT Use)

- ❌ Marketing landing-page patterns inside an operational workbench
- ❌ Ambiguous approval and revision actions or silent publishing transitions
- ❌ Color-only pipeline state, hidden errors, or untraceable task changes
- ❌ Exposing raw webhook URLs, credentials, or workflow internals to the browser
- ❌ Destructive controls without a clear target and confirmation
- ❌ Unbounded dashboard density, clipped labels, or low-resolution thumbnail previews

### Additional Forbidden Patterns

- ❌ **Emojis as icons** — Use SVG icons (Heroicons, Lucide, Simple Icons)
- ❌ **Missing cursor:pointer** — All clickable elements must have cursor:pointer
- ❌ **Layout-shifting hovers** — Avoid scale transforms that shift layout
- ❌ **Low contrast text** — Maintain 4.5:1 minimum contrast ratio
- ❌ **Instant state changes** — Always use transitions (150-300ms)
- ❌ **Invisible focus states** — Focus states must be visible for a11y

---

## Pre-Delivery Checklist

Before delivering any UI code, verify:

- [ ] No emojis used as icons (use SVG instead)
- [ ] All icons from consistent icon set (Heroicons/Lucide)
- [ ] `cursor-pointer` on all clickable elements
- [ ] Hover states with smooth transitions (150-300ms)
- [ ] Light mode: text contrast 4.5:1 minimum
- [ ] Focus states visible for keyboard navigation
- [ ] `prefers-reduced-motion` respected
- [ ] Responsive: 375px, 768px, 1024px, 1440px
- [ ] No content hidden behind fixed navbars
- [ ] No horizontal scroll on mobile
- [ ] Both light and dark semantic tokens retain readable contrast
- [ ] Every pipeline state has text and non-color visual meaning
- [ ] Keyboard approval/revision shortcuts are discoverable and disabled while typing
- [ ] Skeleton preview retains the final 16:9 geometry
