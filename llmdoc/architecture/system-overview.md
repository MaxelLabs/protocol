---
id: system-overview
type: architecture
status: draft
related_ids: [build-requirements-section-5, shared-utilities]
---

# System Architecture

**Purpose:** Define 3-layer protocol for AI-driven game config generation.

---

## Type Definitions

### Layer 1: Definition (src/)

```typescript
// primitives.ts
type Vector3 = { x: number; y: number; z: number }
type Quaternion = { x: number; y: number; z: number; w: number }
type Color = { r: number; g: number; b: number; a: number }

// scene.ts (ECS Components)
type TransformComponent = {
  position: Vector3
  rotation: Quaternion
  scale: Vector3
}

type MeshComponent = {
  geometry: GeometryRef
  material: MaterialRef
}

type Entity = {
  id: string  // UUID
  components: Component[]
}

// ui.ts
type UILayoutConfig = {
  type: 'flex' | 'grid' | 'absolute'
  children: UIElement[]
}

// index.ts (Root)
type IGameConfig = {
  version: string
  scene: {
    entities: Entity[]
    environment?: EnvironmentConfig
  }
  ui?: UILayoutConfig
}
```

---

### Layer 2: Build (scripts/)

```typescript
// export.ts
type ExportScript = {
  input: ZodSchema<IGameConfig>
  output: JSONSchema7
}

// Transformation Pipeline
const pipeline = {
  read: () => GameConfigSchema,  // Zod schema
  transform: (schema) => zodToJsonSchema(schema, {
    name: 'GameConfig',
    $schema: 'http://json-schema.org/draft-07/schema#'
  }),
  validate: (json) => ajv.compile(json),
  write: (json) => fs.writeFileSync('dist/game-schema.json', JSON.stringify(json))
}
```

---

### Layer 3: Distribution (dist/)

```typescript
// index.d.ts → npm package (TypeScript frontend)
export type IGameConfig = { /* ... */ }

// game-schema.json → Rust backend (typify macro)
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": { /* ... */ }
}
```

---

## Data Flow

```
AI Agent
  ↓ (generates JSON)
JSON Config
  ↓
  ├─→ TypeScript Path: Zod.parse(json) → IGameConfig
  │                     ↓
  │                   React App (type-safe)
  │
  └─→ Rust Path: serde_json::from_str(json)
                  ↓
                typify!(...) → GameConfig struct
                  ↓
                Game Engine (type-safe)
```

---

## User Role Mapping

| Role | Interface | Artifact | Purpose |
|------|-----------|----------|---------|
| **AI Agent** | JSON | Raw config string | Generate game scenes |
| **Frontend Dev** | TypeScript | `npm i protocol` | Consume types in React |
| **Engine Dev** | Rust | `dist/game-schema.json` | Parse config in Rust |

---

## Layer Responsibilities

### Layer 1: src/ (Definition Layer)

**Responsibility:**
- Define canonical types using Zod
- Single source of truth for schema

**Files:**
- `src/primitives.ts`: Vector3, Quaternion, Color
- `src/scene.ts`: Entity, Component types
- `src/ui.ts`: UI layout types
- `src/index.ts`: Root config (IGameConfig)

**Constraints:**
- Use Zod for all definitions
- No business logic
- Types must be serializable (JSON-compatible)

---

### Layer 2: scripts/ (Build Layer)

**Responsibility:**
- Transform Zod → JSON Schema
- Validate output schema

**Files:**
- `scripts/export.ts`: Conversion script

**Process:**
```
1. Import GameConfigSchema (Zod)
2. Convert to JSON Schema via zodToJsonSchema()
3. Validate with ajv
4. Write to dist/game-schema.json
```

**Constraints:**
- Output must be JSON Schema Draft 7+
- Must pass ajv validation
- Preserve all Zod constraints (enums, discriminators)

---

### Layer 3: dist/ (Distribution Layer)

**Responsibility:**
- Distribute types to consumers

**Artifacts:**

1. **index.d.ts** (npm package)
   - TypeScript type definitions
   - Published to npm
   - Consumed by React apps

2. **game-schema.json** (Rust backend)
   - JSON Schema specification
   - Consumed by typify macro
   - Generates Rust structs at compile time

**Constraints:**
- `index.d.ts` must match Zod types exactly
- `game-schema.json` must be typify-compatible

---

## Build Pipeline

```bash
# Step 1: TypeScript Build
pnpm build:types         # tsc → dist/index.d.ts
pnpm build:schema        # ts-node scripts/export.ts → dist/game-schema.json

# Step 2: Validation
pnpm validate:schema     # ajv validate dist/game-schema.json

# Step 3: Publish
pnpm publish            # npm publish (TypeScript types)
                        # Rust consumes dist/game-schema.json directly
```

---

## Integration Patterns

### TypeScript (Frontend)

```typescript
import { IGameConfig } from 'protocol'
import { GameConfigSchema } from 'protocol/zod'

// Runtime validation
const result = GameConfigSchema.safeParse(json)
if (!result.success) {
  console.error(result.error)
}

// Type-safe access
const config: IGameConfig = result.data
config.scene.entities.forEach(e => { /* ... */ })
```

---

### Rust (Backend)

```rust
// Cargo.toml
[dependencies]
typify = "0.1.0"
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"

// src/lib.rs
typify::import! {
    schema = "../dist/game-schema.json"
}

// Auto-generated GameConfig struct available
fn load_config(json: &str) -> Result<GameConfig, serde_json::Error> {
    serde_json::from_str(json)
}
```

---

## Cross-Platform Type Safety

```
AI generates JSON
  ↓
  ├─→ TypeScript: Zod validates → IGameConfig (compile-time + runtime)
  │
  └─→ Rust: serde_json + typify → GameConfig (compile-time only)
                                    ↓
                          Both sides guaranteed type-compatible
```

**Guarantee:**
- If JSON passes Zod validation, Rust deserialization succeeds
- If JSON fails Zod validation, AI can see detailed error messages

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────┐
│ Layer 1: Definition (src/)                             │
│                                                         │
│  primitives.ts  scene.ts  ui.ts  index.ts             │
│       ↓            ↓       ↓        ↓                  │
│     Zod Schema (GameConfigSchema)                      │
└─────────────────────┬───────────────────────────────────┘
                      │
┌─────────────────────▼───────────────────────────────────┐
│ Layer 2: Build (scripts/)                              │
│                                                         │
│  export.ts:                                            │
│    Zod → JSON Schema (zodToJsonSchema)                 │
│    Validate (ajv)                                      │
│    Write (dist/game-schema.json)                       │
└─────────────────────┬───────────────────────────────────┘
                      │
         ┌────────────┴──────────────┐
         │                           │
┌────────▼──────────┐   ┌────────────▼────────────┐
│ Layer 3a: npm     │   │ Layer 3b: Rust          │
│                   │   │                         │
│ index.d.ts        │   │ game-schema.json        │
│   ↓               │   │   ↓                     │
│ React App         │   │ typify! macro           │
│ (TypeScript)      │   │   ↓                     │
│                   │   │ GameConfig struct       │
│                   │   │   ↓                     │
│                   │   │ Game Engine (Rust)      │
└───────────────────┘   └─────────────────────────┘
```

---

## Workflow Example: AI Generates Config

```
1. AI generates JSON:
   {
     "version": "1.0.0",
     "scene": {
       "entities": [
         {
           "id": "uuid-123",
           "components": [
             { "type": "Transform", "position": { "x": 0, "y": 0, "z": 0 } }
           ]
         }
       ]
     }
   }

2. TypeScript validation:
   const result = GameConfigSchema.safeParse(json)
   // → Pass: result.data: IGameConfig

3. Rust deserialization:
   let config: GameConfig = serde_json::from_str(json)?;
   // → Pass: config.scene.entities[0].components[0].position.x == 0.0
```

---

## Negative Constraints

🚫 **DO NOT** define types outside src/ (no scattered definitions)
🚫 **DO NOT** manually edit dist/ files (always generated)
🚫 **DO NOT** use `any` in TypeScript types
🚫 **DO NOT** skip validation in export.ts (must use ajv)
🚫 **DO NOT** create typify-incompatible JSON Schema (test with Rust build)

---

## Expansion Protocol

When adding new component types:

1. Define in `src/scene.ts`:
   ```typescript
   const NewComponentSchema = z.object({ /* ... */ })
   ```

2. Add to discriminated union:
   ```typescript
   const ComponentSchema = z.discriminatedUnion('type', [
     TransformComponentSchema,
     MeshComponentSchema,
     NewComponentSchema  // ← Add here
   ])
   ```

3. Rebuild:
   ```bash
   pnpm build:schema
   pnpm validate:schema
   ```

4. Verify Rust:
   ```bash
   cd rust-project
   cargo check  # typify should see new variant
   ```

---

## Dependencies

### TypeScript
- `zod`: Schema definition
- `zod-to-json-schema`: Conversion
- `ajv`: Validation
- `typescript`: Compilation

### Rust
- `typify`: Schema → Rust types
- `serde`: Serialization
- `serde_json`: JSON parsing

---

**Status:** Draft
**Last Updated:** 2026-01-22
