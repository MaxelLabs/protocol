---
id: constitution
type: reference
tags: [coordinate-system, schema-rules, rust-interop]
created: 2026-01-22
---

# Constitution

## Coordinate System

**Right-Hand System (Y-Up)**

```typescript
interface Vector3 {
  x: number;  // Right+
  y: number;  // Up+
  z: number;  // Forward+ (out of screen)
}

interface Quaternion {
  x: number;
  y: number;
  z: number;
  w: number;  // Real component
}
```

**Rules:**
- Cross product: `X × Y = Z`
- Rotation order: YXZ (Yaw → Pitch → Roll)
- Camera forward: `-Z` axis

---

## Numeric Precision

**Float Type Requirements:**

```typescript
type Float = number;  // f64 (Rust) / number (TS)
```

**Constraints:**
- Use `f64` for transforms (precision critical)
- Use `f32` for GPU buffers (performance critical)
- No mixed precision in single entity

**Validation:**
```typescript
z.number().finite()  // Reject NaN, Infinity
```

---

## Schema Definition Rules

### Discriminated Union Pattern

**REQUIRED for ECS Components:**

```typescript
// Correct: Type-tagged union
const ComponentSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('TRANSFORM'),
    position: Vector3Schema,
    rotation: QuaternionSchema,
  }),
  z.object({
    type: z.literal('MESH'),
    vertexBuffer: z.string().uuid(),
  }),
]);
```

**Reject:**
```typescript
// INVALID: No discriminator
z.union([TypeA, TypeB])

// INVALID: Loose enum
z.object({ type: z.string() })
```

### Type-First Hierarchy

**Declaration Order:**

1. Primitive types (`Vector3`, `Quaternion`)
2. Component types (tagged unions)
3. Entity types (component aggregates)
4. System types (entity queries)

**Example:**
```typescript
// 1. Primitives
const Vector3Schema = z.object({ x: z.number(), y: z.number(), z: z.number() });

// 2. Components
const TransformComponent = z.object({
  type: z.literal('TRANSFORM'),
  position: Vector3Schema,
});

// 3. Entities
const EntitySchema = z.object({
  id: z.string().uuid(),
  components: z.array(ComponentSchema),
});
```

---

## Rust Interop (typify Requirements)

### Field Naming

**TypeScript → Rust Mapping:**

| TS Field | Rust Field | Serde Attribute |
|----------|------------|-----------------|
| `position` | `position` | `#[serde(rename = "position")]` |
| `type` | `entity_type` | `#[serde(rename = "type")]` (keyword conflict) |
| `vertexBuffer` | `vertex_buffer` | Auto snake_case |

### Enum Constraints

**String Enums Only:**
```typescript
// Correct
z.enum(['PLAYER', 'NPC', 'OBJECT'])

// INVALID
z.enum([0, 1, 2])  // Numeric enums break typify
```

**Discriminator Must Be Top-Level:**
```json
{
  "discriminator": {
    "propertyName": "type",
    "mapping": {
      "TRANSFORM": "#/definitions/TransformComponent"
    }
  }
}
```

### Schema Output Requirements

**MUST Include:**
- `$schema: "http://json-schema.org/draft-07/schema#"`
- `$id: "https://maxellabs.com/schemas/game-config/v1"`
- `title` and `description` fields
- Explicit `type` in all objects
- No `anyOf` without discriminator

**MUST Avoid:**
- Circular `$ref` (typify limitation)
- `additionalProperties: true` (breaks type safety)
- `allOf` for composition (use explicit fields)

---

## Validation Pipeline

**Pre-Export Checks:**

```typescript
// 1. Validate Zod schema
GameConfigSchema.parse(testData);

// 2. Convert to JSON Schema
const jsonSchema = zodToJsonSchema(GameConfigSchema);

// 3. Validate JSON Schema (ajv)
const ajv = new Ajv();
ajv.compile(jsonSchema);
```

**Rust Compile-Time Check:**
```rust
typify::import! {
    schema = "../dist/game-schema.json",
}

// If schema invalid, build fails
```

---

## Negative Constraints

**DO NOT:**
- Use `any` type in Zod schemas
- Omit `type` in component unions
- Use numeric enums (string only)
- Create circular references in schemas
- Mix `f32` and `f64` in single entity
- Use relative coordinates (always world-space unless tagged)

---

## File Artifacts

**Generated:**
- `dist/game-schema.json`: JSON Schema (minified, validated)

**Source of Truth:**
- `src/schemas/`: Zod definitions (TypeScript)

**Validation:**
- Schema size < 50KB
- Passes ajv Draft 7 validation
- typify compiles without errors
