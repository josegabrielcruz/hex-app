# hex — Documentation

## Contents

| Document | Description |
|---|---|
| [System Architecture](./system-architecture.md) | High-level overview of layers, boundaries, and deployment |
| [AI Pipeline](./ai-pipeline.md) | Streaming, structured output, conversation history, security |
| [Color System](./color-system.md) | OKLCH math, 11-stop scale generation, harmony, contrast |
| [State Management](./state-management.md) | `useConversation`, `pinnedTurnId`, `effectiveSystem`, streaming state |
| [Data Flow](./data-flow.md) | Full request cycle from brief → stream → palette → UI |
| [Component Architecture](./component-architecture.md) | Component tree, responsibilities, naming conventions |
| [API Reference](./api-reference.md) | `POST /api/suggest`, `GET /api/css`, `GET /api/og` |
| [Export System](./export-system.md) | CSS vars, Tailwind v3/v4, Figma, Style Dictionary, CDN fonts |
| [Prompt Engineering](./prompt-engineering.md) | System prompt structure, design decisions, security model |

## Quick orientation

**Start here if you want to understand:**

- How the AI call works → [AI Pipeline](./ai-pipeline.md)
- Why colors look right across the scale → [Color System](./color-system.md)
- How the conversation history is managed → [State Management](./state-management.md)
- How data moves from user input to rendered UI → [Data Flow](./data-flow.md)
- How the system prompt is designed → [Prompt Engineering](./prompt-engineering.md)
