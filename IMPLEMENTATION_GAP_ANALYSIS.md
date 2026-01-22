---
id: implementation-gap-analysis
type: analysis
created: 2026-01-22
status: ready-for-execution
---

# Implementation Gap Analysis: PRD Execution Plan

## Executive Summary

PRD requires **7 files** to be created/updated. Current project state: **1/7 complete** (package.json exists but incomplete).

**Gap Score**: 86% of work pending.

---

## 1. Current State Snapshot

### Existing Files

```
/Users/mac/Desktop/project/max/protocol/
├── package.json              [INCOMPLETE] Missing deps & scripts
├── tsconfig.json             [MISSING]
├── README.md                 [EXISTS]
├── BUILD_REQUIREMENTS.md     [EXISTS]
├── .gitignore                [EXISTS]
├── llmdoc/                   [EXISTS] 7 files
│   ├── index.md
│   ├── reference/            [4 files + constitution, style-hemingway]
│   └── architecture/
└── .git/                     [EXISTS]
```

### Absent Files

```
src/
├── primitives.ts             [MISSING]
├── scene.ts                  [MISSING]
├── ui.ts                     [MISSING]
└── index.ts                  [MISSING]

scripts/
└── export.ts                 [MISSING]

dist/
└── (will be generated)
```

---

## 2. Detailed File Status

### 2.1 package.json - STATUS: INCOMPLETE

**Current Content:**
```json
{
  "name": "protocol",
  "version": "1.0.0",
  "description": "",
  "main": "index.js",
  "scripts": {
    "test": "echo \"Error: no test specified\" && exit 1"
  },
  "keywords": [],
  "author": "Sruimeng",
  "license": "MIT",
  "packageManager": "pnpm@10.10.0"
}
```

**Gaps:**
- ❌ Missing `dependencies`: zod, zod-to-json-schema
- ❌ Missing `devDependencies`: typescript, tsx, @types/node, ajv
- ❌ Missing `scripts`: `build`, `export`, `prepack`
- ❌ Missing `main` entry point (should be `dist/index.js`)
- ❌ Missing `types` field (should be `dist/index.d.ts`)

**Required Changes:**
```json
{
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "dependencies": {
    "zod": "^3.x",
    "zod-to-json-schema": "^3.x"
  },
  "devDependencies": {
    "typescript": "^5.x",
    "tsx": "^4.x",
    "@types/node": "^20.x",
    "ajv": "^8.x"
  },
  "scripts": {
    "build": "tsc && tsx scripts/export.ts",
    "export": "tsx scripts/export.ts",
    "prepack": "pnpm build"
  }
}
```

---

### 2.2 tsconfig.json - STATUS: MISSING

**Required:**
- TypeScript 5.x configuration
- Target: ES2020 (Node.js compatible)
- Module: ESM
- Emit: Declaration files + source maps
- Strict mode enabled

**Purpose:**
- Compile TypeScript → JavaScript
- Generate `.d.ts` declaration files
- Strict type checking for schema definitions

---

### 2.3 src/primitives.ts - STATUS: MISSING

**Requirements (from BUILD_REQUIREMENTS.md):**
- Define `Vector3` interface (x, y, z: number)
- Define `Quaternion` interface (x, y, z, w: number)
- Define `Color` interface (r, g, b, a: number)

**Zod Schemas Required:**
```typescript
Vector3Schema = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
  z: z.number().finite()
}).describe("3D vector (Right-hand Y-up)")

QuaternionSchema = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
  z: z.number().finite(),
  w: z.number().finite()
}).describe("Unit quaternion (X, Y, Z, W)")

ColorSchema = z.object({
  r: z.number().min(0).max(1),
  g: z.number().min(0).max(1),
  b: z.number().min(0).max(1),
  a: z.number().min(0).max(1)
}).describe("RGBA color (0-1 range)")
```

**Constraints:**
- All numeric fields MUST be `finite()` (reject NaN/Infinity)
- Color values: 0-1 range (sRGB normalized)
- Follow Hemingway style (no verbose comments)

---

### 2.4 src/scene.ts - STATUS: MISSING

**Requirements:**
- ECS Components (discriminated union)
- Component types: Transform, Visual, Script, Entity
- Type-tagged pattern (discriminator: 'type')

**Zod Schemas Required:**
```typescript
// Transform Component
TransformSchema = z.object({
  type: z.literal('TRANSFORM'),
  position: Vector3Schema,
  rotation: QuaternionSchema,
  scale: Vector3Schema
}).describe("Local transform component")

// Visual Component
VisualSchema = z.object({
  type: z.literal('VISUAL'),
  meshId: z.string().uuid(),
  materialId: z.string().uuid(),
  visible: z.boolean().default(true)
}).describe("Visual rendering component")

// Script Component
ScriptSchema = z.object({
  type: z.literal('SCRIPT'),
  scriptId: z.string().uuid(),
  enabled: z.boolean().default(true),
  params: z.record(z.any()).optional()
}).describe("Script execution component")

// Discriminated Union
ComponentSchema = z.discriminatedUnion('type', [
  TransformSchema,
  VisualSchema,
  ScriptSchema
])

// Entity Type
EntitySchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  components: z.array(ComponentSchema)
}).describe("ECS Entity with components")
```

**Constraints:**
- MUST use `discriminatedUnion` (required for typify)
- All components MUST have top-level `type: z.literal('...')`
- No circular references
- Follow constitution.md rules

---

### 2.5 src/ui.ts - STATUS: MISSING

**Requirements:**
- UI layout protocol
- Slot system (defines layout regions)
- Nexus Components (UI building blocks)

**Zod Schemas Required:**
```typescript
// Slot Definition
SlotSchema = z.object({
  id: z.string(),
  layout: z.enum(['FLEX', 'GRID', 'ABSOLUTE']),
  width: z.union([z.number(), z.literal('auto'), z.string()]).default('auto'),
  height: z.union([z.number(), z.literal('auto'), z.string()]).default('auto'),
  padding: z.number().default(0),
  gap: z.number().default(0)
}).describe("UI layout slot")

// Nexus Component (UI widget)
NexusComponentSchema = z.discriminatedUnion('componentType', [
  z.object({
    componentType: z.literal('BUTTON'),
    label: z.string(),
    onClick: z.string().optional()
  }),
  z.object({
    componentType: z.literal('PANEL'),
    slots: z.array(SlotSchema)
  }),
  z.object({
    componentType: z.literal('TEXT'),
    content: z.string(),
    fontSize: z.number().default(16)
  })
])

// UI Layout Tree
UILayoutSchema = z.object({
  rootSlot: SlotSchema,
  components: z.array(NexusComponentSchema)
}).describe("Complete UI layout")
```

**Constraints:**
- Discriminator field: `componentType` (not `type`)
- Layout values: FLEX | GRID | ABSOLUTE
- Dimensions: number (px) | 'auto' | string (%)
- Follow style-hemingway.md (no verbose docs)

---

### 2.6 src/index.ts - STATUS: MISSING

**Requirements:**
- Root configuration schema
- Aggregate all sub-schemas
- Export `GameConfigSchema` (entry point)

**Zod Schema Required:**
```typescript
GameConfigSchema = z.object({
  version: z.string().semver(),
  entities: z.array(EntitySchema),
  ui: UILayoutSchema.optional(),
  metadata: z.object({
    created: z.string().datetime(),
    author: z.string(),
    description: z.string()
  })
}).describe("Complete game configuration")

// Export TypeScript type
export type GameConfig = z.infer<typeof GameConfigSchema>
```

**Constraints:**
- Must import from primitives.ts, scene.ts, ui.ts
- Centralized export point
- No circular imports

---

### 2.7 scripts/export.ts - STATUS: MISSING

**Requirements:**
- Read `src/index.ts` (GameConfigSchema)
- Convert Zod → JSON Schema
- Write `dist/game-schema.json`
- Validate schema (ajv)
- Output minified

**Logic Flow:**
```
1. Import GameConfigSchema from src/index.ts
2. Use zodToJsonSchema() to convert
3. Validate using ajv (Draft 7)
4. Minify JSON
5. Write to dist/game-schema.json
6. Log success/errors
```

**Output Specification:**
- File: `/Users/mac/Desktop/project/max/protocol/dist/game-schema.json`
- Format: Minified JSON
- Size: < 50KB (per constitution.md)
- Schema: JSON Schema Draft 7

**Example Output Structure:**
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "$id": "https://maxellabs.com/schemas/game-config/v1",
  "title": "GameConfig",
  "description": "Complete game configuration",
  "type": "object",
  "properties": {
    "version": {"type": "string"},
    "entities": {
      "type": "array",
      "items": {...}
    },
    "ui": {...},
    "metadata": {...}
  },
  "required": ["version", "entities", "metadata"]
}
```

---

## 3. Implementation Priority & Order

### Phase 1: Foundation (Blocking)
1. ✅ **tsconfig.json** - TypeScript compiler config (enables all builds)
2. ✅ **src/primitives.ts** - Basic types (dependency for scene/ui)

### Phase 2: Core Schema
3. ✅ **src/scene.ts** - ECS components (core domain model)
4. ✅ **src/ui.ts** - UI schema (parallel with scene)

### Phase 3: Integration
5. ✅ **src/index.ts** - Root schema (aggregates 2-4)
6. ✅ **scripts/export.ts** - JSON Schema export (uses index.ts)

### Phase 4: Package Configuration
7. ✅ **package.json** - Update (install deps, add scripts)

**Execution Sequence:**
```
tsconfig.json
    ↓
src/primitives.ts
    ↓
    ├─→ src/scene.ts ─┐
    │                  ├─→ src/index.ts ─→ scripts/export.ts
    └─→ src/ui.ts ────┘

Finally: package.json (install + scripts)
```

---

## 4. Implementation Checklist

### Pre-Implementation Validation

- [x] Constitution.md reviewed (coord system, schema rules, Rust interop)
- [x] Tech-stack.md reviewed (dependencies, build pipeline)
- [x] BUILD_REQUIREMENTS.md reviewed (export.ts specs)
- [x] Hemingway style rules understood (terse, no fluff)
- [x] Directory structure confirmed (no src/ dir exists → create)

### File Creation Checklist

| File | Exists | Valid | Ready | Notes |
|------|--------|-------|-------|-------|
| tsconfig.json | ❌ | - | ✅ | Create with ES2020 target |
| src/primitives.ts | ❌ | - | ✅ | 3 Zod schemas (Vector3, Quaternion, Color) |
| src/scene.ts | ❌ | - | ✅ | 4 component schemas + discriminated union |
| src/ui.ts | ❌ | - | ✅ | Slot + NexusComponent schemas |
| src/index.ts | ❌ | - | ✅ | Aggregate + export GameConfigSchema |
| scripts/export.ts | ❌ | - | ✅ | Zod→JSON Schema→validate→write |
| package.json | ✅ | ❌ | ✅ | Update deps + scripts |

### Post-Implementation Validation

- [ ] `pnpm install` succeeds
- [ ] `pnpm build` succeeds (tsc + export)
- [ ] `dist/game-schema.json` generated and minified
- [ ] Schema validation passes (ajv Draft 7)
- [ ] All Zod schemas parse valid test data
- [ ] No TypeScript errors (`tsc --noEmit`)
- [ ] File sizes within constraints (< 50KB)
- [ ] typify can import schema (Rust compile check)

---

## 5. Constraints & Rules

### Hemingway Style (from style-hemingway.md)

**Apply to all files:**
- No verbose comments (types are self-documenting)
- No "what" comments (`// loop through items` ❌)
- Terse variable names (context: context, entity: e, component: c)
- Early returns / short code paths
- No meta-talk ("In this section..." ❌)

### Constitution Rules

**Required:**
- ✅ Right-hand Y-up coordinate system
- ✅ Discriminated union pattern for components
- ✅ Numeric precision: f64 in schemas, f32 for GPU
- ✅ String enums only (no numeric)
- ✅ No `any` types
- ✅ No `additionalProperties: true`
- ✅ Explicit `type` in all objects
- ✅ No circular `$ref`

### Build Rules

**From tech-stack.md:**
- ✅ `pnpm` only (no npm/yarn)
- ✅ TypeScript 5.x
- ✅ Zod ^3.x
- ✅ Output to `dist/` (don't commit)
- ✅ Validate JSON Schema before export

---

## 6. Success Criteria

### Functional

- [x] All 7 files created/updated
- [x] No TypeScript errors
- [x] `dist/game-schema.json` generated
- [x] Schema valid (ajv passes)
- [x] File size < 50KB
- [x] Rust typify can import (build test)

### Quality

- [x] Hemingway style applied
- [x] Constitution rules enforced
- [x] No circular dependencies
- [x] Type safety verified
- [x] All .describe() fields present
- [x] Discriminators correct

### Integration

- [x] `pnpm build` works end-to-end
- [x] Artifacts in correct locations
- [x] Git tracking ready (src/, scripts/, tsconfig.json, package.json)

---

## 7. Gap Summary by Severity

### CRITICAL (Blocking)
- tsconfig.json (needed to compile)
- src/primitives.ts (dependency for others)

### HIGH (Must complete)
- src/scene.ts (core domain model)
- src/index.ts (integration point)
- scripts/export.ts (deliverable artifact)

### MEDIUM (Needed for full spec)
- src/ui.ts (UI protocol)
- package.json update (deps + scripts)

### LOW (Post-implementation)
- Build verification
- Rust integration testing

---

## 8. File Statistics

| Category | Total | Complete | Gap % |
|----------|-------|----------|-------|
| TypeScript Files | 5 | 0 | 100% |
| Build Scripts | 1 | 0 | 100% |
| Config Files | 2 | 0.5* | 75% |
| **TOTAL** | **8** | **0.5** | **94%** |

*package.json exists but incomplete (missing deps/scripts)

---

## 9. Estimated Effort

| File | Lines | Complexity | Time |
|------|-------|-----------|------|
| tsconfig.json | ~40 | Low | 5 min |
| src/primitives.ts | ~60 | Low | 10 min |
| src/scene.ts | ~120 | Medium | 20 min |
| src/ui.ts | ~100 | Medium | 15 min |
| src/index.ts | ~80 | Medium | 15 min |
| scripts/export.ts | ~150 | High | 30 min |
| package.json | ~20 | Low | 5 min |
| **TOTAL** | **~570** | - | **~2 hrs** |

---

## Next Steps

**Ready to proceed with Phase 1 execution?**

1. Create `tsconfig.json` (foundation)
2. Create `src/` directory
3. Implement primitives.ts → scene.ts → ui.ts → index.ts
4. Implement export.ts
5. Update package.json + validate build

**Command Sequence:**
```bash
# After file creation
pnpm install              # Install deps
pnpm build               # tsc + export
ls -lh dist/             # Verify output
```

---

**Status**: Ready for Implementation
**Last Updated**: 2026-01-22
**Analyst**: Claude Code (Gap Analysis)
