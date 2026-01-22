---
id: style-hemingway
type: reference
related_ids:
  - doc-standard
  - build-requirements-section-5
---

# Hemingway Style Guide

High signal. Low noise. Cut the fat.

---

## Naming Conventions

### Zod Schema
- Pattern: `PascalCase` + `Schema` suffix
- Example: `GameConfigSchema`, `EntityTypeSchema`

### Type Exports
- Interface: `I` prefix + `PascalCase` (e.g., `IGameConfig`)
- Type alias: `PascalCase` (e.g., `EntityType`)
- Inferred from Zod: `z.infer<typeof XxxSchema>`

### Forbidden Names
- `AbstractXxxImpl`
- `XxxManagerFactory`
- `BaseXxxHandler`
- Any name with `Manager`, `Handler`, `Helper`, `Util` suffix when avoidable

---

## Structure Rules

### Flat Over Deep
- Max nesting: 3 levels
- Flatten when possible

```typescript
// BAD: Deep nesting
config.game.world.entities.player.transform.position.x

// GOOD: Flat access
config.playerPosition.x
```

### Discriminated Unions Over Inheritance
- Use `type` field as discriminator
- Avoid class hierarchies

```typescript
// Pattern: { type, data }
type GameEvent =
  | { type: 'SPAWN'; data: { entityId: string } }
  | { type: 'DESTROY'; data: { entityId: string } }
  | { type: 'MOVE'; data: { entityId: string; position: Vector3 } }
```

### Component Pattern
```typescript
interface Component<T extends string, D> {
  type: T
  data: D
}
```

---

## Documentation Rules

### Use `.describe()` Not Comments
```typescript
// BAD
// The player's health points
health: z.number()

// GOOD
health: z.number().describe('Player health points')
```

### One Sentence Max
- State what it does
- Never explain why

### No Meta-Talk
Forbidden phrases:
- "In this section..."
- "We will explore..."
- "The following describes..."
- "As mentioned above..."

---

## Code Style

### Comments
- No "what" comments
- Only "why" comments when non-obvious

```typescript
// BAD: What comment
// Loop through entities
for (const entity of entities) { ... }

// GOOD: Why comment (only if needed)
// Skip destroyed entities to prevent double-free
for (const entity of entities.filter(e => !e.destroyed)) { ... }
```

### Type-First
Define types before implementation.

```typescript
// 1. Types
type EntityId = string
type Position = { x: number; y: number; z: number }

// 2. Schema
const PositionSchema = z.object({
  x: z.number(),
  y: z.number(),
  z: z.number()
})

// 3. Logic
function moveEntity(id: EntityId, pos: Position): void { ... }
```

### Pseudocode for Logic
```
FUNCTION processEntities(entities):
  FOR each entity IN entities:
    IF entity.type == 'PLAYER':
      updatePlayer(entity)
    ELSE:
      updateNPC(entity)
  RETURN entities
```

---

## Negative Constraints

| DO NOT | DO |
|--------|-----|
| Write introductions | Start with content |
| Use passive voice | Use active voice |
| Nest > 3 levels | Flatten structure |
| Use `any` type | Define explicit types |
| Write "what" comments | Let code speak |
| Use `Manager/Factory` names | Use domain nouns |
| Explain "why" in docs | State "what" only |

---

## Iceberg Principle

Show 10%. Hide 90%.

- Types reveal intent
- Implementation stays hidden
- API surface stays minimal

```typescript
// Exposed: Clean interface
export type GameConfig = z.infer<typeof GameConfigSchema>
export function loadConfig(path: string): GameConfig

// Hidden: Implementation details
// (validation, parsing, caching - all internal)
```
