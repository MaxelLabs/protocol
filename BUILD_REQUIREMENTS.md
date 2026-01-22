---
id: build-requirements-section-5
type: specification
status: draft
created: 2026-01-22
---

# Build Requirements Extraction (Section 5)

## 1. export.ts Script Functionality

### 1.1 Core Purpose
The `export.ts` script serves as a schema exporter that converts **Zod type definitions** to **JSON Schema** format for cross-platform compatibility.

### 1.2 Responsibilities
- Parse TypeScript/Zod schema definitions
- Transform Zod validators into JSON Schema specification
- Generate type-safe schema documentation
- Support for complex type hierarchies (nested objects, unions, discriminated unions)
- Preserve schema metadata and validation rules

### 1.3 Input Requirements
```typescript
// Input: Zod schema definitions
const GameConfigSchema = z.object({
  version: z.string().describe('Game version'),
  entities: z.array(z.object({
    id: z.string().uuid(),
    type: z.enum(['PLAYER', 'NPC', 'OBJECT']),
    transform: z.object({
      position: z.object({
        x: z.number(),
        y: z.number(),
        z: z.number()
      }),
      rotation: z.object({
        x: z.number(),
        y: z.number(),
        z: z.number(),
        w: z.number()
      })
    })
  })).describe('Game entities')
});
```

### 1.4 Transformation Rules
- Zod `z.object()` → JSON Schema `type: "object"` with `properties`
- Zod `z.array()` → JSON Schema `type: "array"` with `items`
- Zod `z.enum()` → JSON Schema `enum` array
- Zod `z.string()` → JSON Schema `type: "string"`
- Zod `z.number()` → JSON Schema `type: "number"`
- Zod `z.boolean()` → JSON Schema `type: "boolean"`
- Zod `.describe()` → JSON Schema `description` field
- Zod `.optional()` → Remove from `required` array
- Zod `.default()` → JSON Schema `default` field

---

## 2. Product Artifact Requirements

### 2.1 Output File: `dist/game-schema.json`

#### 2.1.1 File Location
```
project-root/
├── dist/
│   └── game-schema.json    # Generated JSON Schema
└── scripts/
    └── export.ts           # Schema export tool
```

#### 2.1.2 Schema Structure
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "$id": "https://maxellabs.example.com/schemas/game-config/v1",
  "title": "Game Configuration Schema",
  "description": "Complete game configuration specification",
  "type": "object",
  "properties": {
    "version": {
      "type": "string",
      "description": "Game version"
    },
    "entities": {
      "type": "array",
      "description": "Game entities",
      "items": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string",
            "format": "uuid"
          },
          "type": {
            "enum": ["PLAYER", "NPC", "OBJECT"],
            "type": "string"
          }
        },
        "required": ["id", "type"]
      }
    }
  },
  "required": ["version", "entities"]
}
```

#### 2.1.3 Generation Rules
1. Must be valid JSON Schema Draft 7 or later
2. Include `$schema` field for schema validation
3. Include `$id` field for schema identification
4. Include `title` and `description` for documentation
5. Preserve all Zod-level constraints and validations
6. Support recursive/self-referential schemas
7. Output must be minified for production

#### 2.1.4 Validation
- Generated schema passes JSON Schema validation
- All referenced types resolve correctly
- No circular dependency issues
- All enums/discriminated unions preserve semantics

---

## 3. Rust Integration Requirements (typify Macro Compatibility)

### 3.1 typify Macro Overview
The `typify` macro (Rust crate: `typify-crate`) generates Rust types from JSON Schema at compile time.

### 3.2 Schema Requirements for typify Compatibility

#### 3.2.1 Type Naming Conventions
```rust
// Generated Rust type should follow naming:
// - PascalCase for struct/enum names
// - UPPERCASE for enum variants
// - snake_case for field names

#[derive(serde::Serialize, serde::Deserialize)]
pub struct GameConfig {
    pub version: String,
    pub entities: Vec<GameEntity>,
}

#[derive(serde::Serialize, serde::Deserialize)]
pub struct GameEntity {
    pub id: String,
    #[serde(rename = "type")]
    pub entity_type: EntityType,
    pub transform: Transform,
}

#[derive(serde::Serialize, serde::Deserialize)]
pub enum EntityType {
    #[serde(rename = "PLAYER")]
    Player,
    #[serde(rename = "NPC")]
    Npc,
    #[serde(rename = "OBJECT")]
    Object,
}
```

#### 3.2.2 Schema Constraints for typify
1. **Property Naming**: All property names must be JSON-compatible
2. **Type Definitions**: Use explicit `type` field (avoid ambiguity)
3. **Enum Support**: Discriminated unions must use `discriminator` field
4. **Array Constraints**: Define `items` schema clearly
5. **Reference Resolution**: Use `$ref` for type reuse
6. **Pattern Support**: Support `pattern` for string validation
7. **Integer Bounds**: Define `minimum`/`maximum` for number validation

#### 3.2.3 Incompatibilities to Avoid
```json
{
  // AVOID: anyOf without discriminator
  "anyOf": [
    { "type": "object", "properties": {...} },
    { "type": "object", "properties": {...} }
  ]
}

// INSTEAD: Use discriminator
{
  "oneOf": [
    { "$ref": "#/definitions/TypeA" },
    { "$ref": "#/definitions/TypeB" }
  ],
  "discriminator": {
    "propertyName": "type",
    "mapping": {
      "A": "#/definitions/TypeA",
      "B": "#/definitions/TypeB"
    }
  }
}
```

### 3.3 typify Macro Integration Pattern
```rust
// In Cargo.toml
[dependencies]
typify = "0.1.0"
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"

// In src/lib.rs
typify::import! {
    schema = "../dist/game-schema.json",
    credentials = None,
}

// Generated types become available automatically
```

### 3.4 Build Pipeline Integration
1. **Pre-compilation**: Run `export.ts` to generate `dist/game-schema.json`
2. **Schema Validation**: Validate JSON Schema against Draft 7 spec
3. **Type Generation**: typify macro processes schema during Rust compilation
4. **Type Safety**: Generated Rust code enforces schema constraints at compile time

---

## 4. Build Process Flow

### 4.1 TypeScript Build Phase
```bash
# Step 1: Export Zod schemas to JSON Schema
npx ts-node scripts/export.ts

# Output: dist/game-schema.json
# Artifact: Minified JSON Schema (validated)
```

### 4.2 Rust Compilation Phase
```bash
# Step 2: Rust build (includes typify macro expansion)
cargo build --release

# typify expands with Rust types from dist/game-schema.json
# Output: Compiled binary with generated types
```

### 4.3 Integration Testing
```bash
# Verify schema round-trip
# 1. Generate JSON Schema from Zod
# 2. Generate Rust types from JSON Schema
# 3. Verify serialization/deserialization compatibility
```

---

## 5. Success Criteria

| Criterion | Requirement | Validation |
|-----------|-------------|-----------|
| **Schema Generation** | `export.ts` produces valid JSON Schema Draft 7 | Schema passes ajv validation |
| **File Output** | `dist/game-schema.json` exists and is minified | File size < 50KB, valid JSON |
| **Type Preservation** | Zod → JSON Schema → Rust maintains type safety | No runtime serialization errors |
| **Enum Handling** | String enums preserve discriminator semantics | typify generates correct enum variants |
| **Nested Objects** | Complex hierarchies resolve correctly | All `$ref` resolve without cycles |
| **Documentation** | Schema includes descriptions and titles | All fields documented |
| **Cross-platform** | Schema is platform-agnostic | Works with typify, jsonschema validators |

---

## 6. Dependencies & Tools

### 6.1 TypeScript Side
- `zod`: Schema definition
- `zod-to-json-schema`: Conversion utility
- `typescript`: Type checking
- `ts-node`: Script execution

### 6.2 Rust Side
- `typify`: Schema → Rust type generation (compile-time)
- `serde`: Serialization framework
- `serde_json`: JSON handling

### 6.3 Validation Tools
- `ajv`: JSON Schema validation
- `json-schema`: Schema standards compliance

---

## 7. Implementation Notes

### 7.1 Zod-to-JSON-Schema Conversion
Use the community package `zod-to-json-schema` for reliable conversion:

```typescript
import { zodToJsonSchema } from 'zod-to-json-schema';

const jsonSchema = zodToJsonSchema(GameConfigSchema, {
  name: 'GameConfig',
  $schema: 'http://json-schema.org/draft-07/schema#'
});

fs.writeFileSync('dist/game-schema.json', JSON.stringify(jsonSchema));
```

### 7.2 Schema Validation Before Output
```typescript
import Ajv from 'ajv';

const ajv = new Ajv();
const validate = ajv.compile(jsonSchema);

if (!validate({})) {
  console.error('Schema validation failed:', validate.errors);
}
```

### 7.3 Rust Build Integration
Add to `build.rs`:
```rust
fn main() {
    // Ensure schema is generated before Rust compilation
    println!("cargo:rerun-if-changed=../dist/game-schema.json");
}
```

---

**Last Updated**: 2026-01-22
**Version**: 1.0.0
**Status**: Draft - Awaiting PRD Confirmation
