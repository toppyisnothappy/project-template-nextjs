# Project Rules & Technology Stack

## 1. Core Technology Stack
* **Framework**: Next.js 16.2.6 (App Router)
* **Styling**: Tailwind CSS v4 (CSS-first configuration, native nested rules)
* **Components**: shadcn/ui inspired premium primitives
* **State Management**: React 19 Client State (useState, useTransition)

---

## 2. Architecture: Feature-Based Design
Always group components, hooks, types, and logic by feature area. Avoid flat directories for large codebases.

### Directory Structure
```
app/
├── features/
│   ├── permissions/           # Permission feature area
│   │   ├── components/        # Role Matrix, Permission List, Logs Console
│   │   ├── hooks/             # usePermissions
│   │   └── types.ts           # Permission & Role definitions
│   └── menu/                  # Sidebar & Navigation feature area
│       ├── components/        # Sidebar, Topbar, MenuConfigurator
│       └── types.ts           # MenuItem definitions
├── globals.css                # Global CSS (Tailwind v4 imports)
├── layout.tsx                 # Root Layout
└── page.tsx                   # Main Dashboard Page / Playground
```

---

## 3. Design Tokens & Premium Aesthetics
* **Theme**: Deep space dark mode & ultra-clean light mode.
* **Colors**: Premium HSL palettes (zinc/emerald/rose/amber), smooth gradients.
* **FX**: Glassmorphism backdrop-blur, subtle borders, high premium shadows.
* **Micro-animations**: Smooth hover transitions, list item entry, layout animations.

---

## 4. Key Rules
1. **No Placeholders**: Every feature, user, or role must be fully functional and beautifully populated.
2. **Access Control**: Dynamic evaluation of permissions. Access denied states must be interactive and premium.
3. **Response Style**: Direct, terse, full-caveman prose. Code blocks clean and fully written.
4. **Caveman Mode**: Always use `/caveman full` mode when opening a session.
