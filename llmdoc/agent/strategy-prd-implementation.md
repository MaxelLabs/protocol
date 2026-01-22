---
id: strategy-prd-implementation
type: strategy
tags: [schema, zod, rust-interop, json-schema]
created: 2026-01-22
complexity: Level-3
---

# Strategy: PRD Full Implementation

## 1. Analysis

**Context:**
- Empty codebase (no tsconfig, no src/)
- package.json exists (pnpm@10.10.0)
- Constitution validated: Right-hand Y-up, Discriminated Unions, Hemingway Style
- Gap: 86% unimplemented

**Constitution:**
- Ref: `constitution.md` (coordinate system, schema rules, Rust interop)
- Ref: `style-hemingway.md` (naming, structure, documentation)

**Style Protocol:**
Strict adherence to `llmdoc/reference/style-hemingway.md`:
- Iceberg Principle (show 10%, hide 90%)
- `.describe()` replaces comments
- Type-First (define types before logic)
- Flat Over Deep (max 3 levels)
- No meta-talk, no "what" comments

**Negative Constraints:**
- NO `Manager`, `Factory`, `Handler` suffixes
- NO numeric enums (string only for Rust typify)
- NO circular `$ref` in JSON Schema
- NO `any` type in Zod schemas
- NO `new` in loops (memory efficiency)
- NO introduction/conclusion sections in docs

---

## 2. Assessment

<Assessment>
**Complexity:** Level 3 (Schema Design + Rust Interop + Type System)
**Risk:** High (typify validation failure, coordinate system bugs)
**Dependencies:** Zod, zod-to-json-schema, TypeScript
</Assessment>

---

## 3. Math/Algo Specification

<MathSpec>
**Coordinate System (Right-Hand Y-Up):**
```
X × Y = Z
Camera.forward = -Z
Rotation.order = YXZ
```

**Discriminated Union Pattern:**
```typescript
type Component<T, D> = { type: T } & D

ComponentUnion = Discriminate(Component[], 'type')
```

**Schema Hierarchy:**
```
Primitives (Vector3, Quaternion, Color)
  ↓
Components (Transform, Mesh, Material)
  ↓
Entities (Player, NPC, Object)
  ↓
Scene (entities[], camera, lights[])
  ↓
GameConfig (scene, ui, meta)
```

**Type Inference Chain:**
```
ZodSchema → z.infer<typeof Schema> → TypeScript Type → JSON Schema → Rust Struct
```
</MathSpec>

---

## 4. The Plan

<ExecutionPlan>

**Block 1: Infrastructure Setup**
1. Create `tsconfig.json` (strict mode, ES2022, moduleResolution: bundler)
2. Update `package.json`:
   - Add dependencies: `zod`, `zod-to-json-schema`, `typescript`
   - Add scripts: `build`, `schema:export`, `type-check`
3. Run `pnpm install`
4. Verify: `tsc --noEmit`

**Block 2: Primitive Schemas (src/primitives.ts)**
1. Define base types:
   - `Vector3Schema` (x, y, z as f64)
   - `QuaternionSchema` (x, y, z, w as f64)
   - `ColorSchema` (r, g, b, a as u8)
   - `UuidSchema` (z.string().uuid())
2. Add `.describe()` to each field
3. Export inferred types:
   ```typescript
   export type Vector3 = z.infer<typeof Vector3Schema>
   ```

**Block 3: Component Schemas (src/components.ts)**
1. Create component base:
   ```typescript
   const ComponentSchema = z.discriminatedUnion('type', [
     TransformComponentSchema,
     MeshComponentSchema,
     MaterialComponentSchema,
   ])
   ```
2. Each component:
   - `type` field (literal string)
   - Typed `data` field
3. Export: `type Component = z.infer<typeof ComponentSchema>`

**Block 4: Entity Schema (src/entities.ts)**
1. Define entity types (enum):
   ```typescript
   z.enum(['PLAYER', 'NPC', 'CAMERA', 'LIGHT', 'OBJECT'])
   ```
2. Entity structure:
   ```typescript
   const EntitySchema = z.object({
     id: UuidSchema,
     type: EntityTypeSchema,
     components: z.array(ComponentSchema),
   })
   ```

**Block 5: Scene Schema (src/scene.ts)**
1. Scene structure:
   ```typescript
   const SceneSchema = z.object({
     entities: z.array(EntitySchema),
     activeCamera: UuidSchema.optional(),
   })
   ```

**Block 6: UI Schema (src/ui.ts)**
1. UI element types (discriminated union):
   ```typescript
   z.discriminatedUnion('type', [
     ButtonSchema,
     PanelSchema,
     TextSchema,
   ])
   ```

**Block 7: Root Config (src/index.ts)**
1. Game config root:
   ```typescript
   export const GameConfigSchema = z.object({
     version: z.string().regex(/^\d+\.\d+\.\d+$/),
     scene: SceneSchema,
     ui: z.array(UIElementSchema),
   })
   ```
2. Export all types and schemas

**Block 8: Schema Export (scripts/export.ts)**
1. Convert Zod → JSON Schema:
   ```typescript
   import { zodToJsonSchema } from 'zod-to-json-schema'

   const jsonSchema = zodToJsonSchema(GameConfigSchema, {
     $schemaUrl: 'http://json-schema.org/draft-07/schema#',
     $refStrategy: 'none',
   })
   ```
2. Add metadata:
   - `$id: "https://maxellabs.com/schemas/game-config/v1"`
   - `title`, `description`
3. Write to `dist/game-schema.json` (minified)

**Block 9: Validation**
1. Type check: `pnpm type-check`
2. Build: `pnpm build`
3. Schema export: `pnpm schema:export`
4. Verify:
   - `dist/game-schema.json` exists
   - Size < 50KB
   - No circular `$ref`
   - All discriminators present

</ExecutionPlan>

---

## 5. File Specifications

### tsconfig.json
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ES2022",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "declaration": true,
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### package.json (additions)
```json
{
  "type": "module",
  "scripts": {
    "build": "tsc",
    "schema:export": "tsx scripts/export.ts",
    "type-check": "tsc --noEmit"
  },
  "dependencies": {
    "zod": "^3.22.4"
  },
  "devDependencies": {
    "typescript": "^5.3.3",
    "zod-to-json-schema": "^3.22.3",
    "tsx": "^4.7.0"
  }
}
```

### src/primitives.ts (pseudo-structure)
```typescript
// Type-First: Define base types
export const Vector3Schema = z.object({
  x: z.number().finite().describe('X coordinate (right+)'),
  y: z.number().finite().describe('Y coordinate (up+)'),
  z: z.number().finite().describe('Z coordinate (forward+)'),
})

export type Vector3 = z.infer<typeof Vector3Schema>

// Repeat for: Quaternion, Color, Uuid
```

### src/components.ts (pseudo-structure)
```typescript
// Component union with discriminator
const TransformComponentSchema = z.object({
  type: z.literal('TRANSFORM'),
  position: Vector3Schema,
  rotation: QuaternionSchema,
  scale: Vector3Schema,
})

export const ComponentSchema = z.discriminatedUnion('type', [
  TransformComponentSchema,
  MeshComponentSchema,
  MaterialComponentSchema,
])

export type Component = z.infer<typeof ComponentSchema>
```

### scripts/export.ts (pseudo-structure)
```typescript
import { writeFileSync } from 'fs'
import { zodToJsonSchema } from 'zod-to-json-schema'
import { GameConfigSchema } from '../src/index.js'

const jsonSchema = zodToJsonSchema(GameConfigSchema, {
  $schemaUrl: 'http://json-schema.org/draft-07/schema#',
  $refStrategy: 'none',
})

jsonSchema.$id = 'https://maxellabs.com/schemas/game-config/v1'
jsonSchema.title = 'Game Config Schema'

writeFileSync('dist/game-schema.json', JSON.stringify(jsonSchema, null, 2))
```

---

## 6. Acceptance Criteria

**Phase Completion Checklist:**

- [ ] Infrastructure
  - [ ] `tsconfig.json` exists and valid
  - [ ] `package.json` has all dependencies
  - [ ] `pnpm install` succeeds
  - [ ] `tsc --noEmit` passes

- [ ] Schemas
  - [ ] `src/primitives.ts` exports Vector3, Quaternion, Color, Uuid
  - [ ] `src/components.ts` uses discriminated unions
  - [ ] `src/entities.ts` uses string enums
  - [ ] `src/scene.ts` aggregates entities
  - [ ] `src/ui.ts` uses discriminated unions
  - [ ] `src/index.ts` exports GameConfigSchema

- [ ] Export
  - [ ] `scripts/export.ts` generates JSON Schema
  - [ ] `dist/game-schema.json` exists
  - [ ] Schema size < 50KB
  - [ ] No circular `$ref`
  - [ ] All discriminators present

- [ ] Style Compliance
  - [ ] No `Manager/Factory` names
  - [ ] All fields use `.describe()`
  - [ ] Type-First pattern (types before logic)
  - [ ] Flat structure (max 3 levels)
  - [ ] No meta-talk in descriptions

- [ ] Constitution Compliance
  - [ ] Right-hand Y-up coordinate system
  - [ ] String enums only (no numeric)
  - [ ] Discriminated unions for components/UI
  - [ ] `type` field in all unions
  - [ ] No `any` types

**Final Validation:**
```bash
pnpm type-check      # Must pass
pnpm build           # Must succeed
pnpm schema:export   # Must generate valid JSON Schema
```

---

## 7. Rollback Plan

**If typify fails:**
1. Verify discriminator structure
2. Check for circular `$ref`
3. Validate JSON Schema with ajv CLI

**If type errors:**
1. Check `tsconfig.json` strict flags
2. Verify import paths use `.js` extension (ES modules)
3. Ensure all `z.infer` types are exported

---

## Notes

- Worker MUST read this strategy before implementation
- Each file MUST be validated with `tsc` before moving to next
- Schema export MUST happen last (depends on all schemas)
- No code comments allowed (use `.describe()` only)
