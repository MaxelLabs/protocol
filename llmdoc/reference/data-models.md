---
id: data-models
type: reference
related_ids: [constitution, tech-stack, shared-utilities]
version: 1.0.0
status: canonical
created: 2026-01-22
---

# Data Models

## Type Hierarchy

```
GameConfigSchema (Root)
├── meta: MetadataSchema
├── scene: SceneSchema
│   └── entities[]: EntitySchema
│       └── components[]: ComponentSchema (discriminator: 'type')
│           ├── TransformComponent
│           ├── VisualComponent
│           └── ScriptComponent
└── ui: UILayoutSchema
    └── elements[]: UIElementSchema
        ├── id?: string
        ├── slot: UISlotSchema (10 values)
        └── content: NexusComponentSchema (discriminator: 'component')
            ├── Basic (5): Icon, Button, IconButton, Badge, Progress
            ├── Input (5): Slider, Switch, Checkbox, Toggle, ToggleGroup
            └── Composite (7): Tabs, Dialog, Confirm, Drawer, Popover, Tooltip, Avatar
```

---

## 1. Primitives (`src/primitives.ts`)

### Vector3Schema

**Definition:**
```typescript
const Vector3Schema = z.union([
  z.tuple([z.number(), z.number(), z.number()]),
  z.object({ x: z.number(), y: z.number(), z: z.number() })
]).transform((val) =>
  Array.isArray(val) ? { x: val[0], y: val[1], z: val[2] } : val
);

type Vector3 = z.infer<typeof Vector3Schema>;
// Result: { x: number, y: number, z: number }
```

**Accepted Inputs:**
| Format | Example | Output |
|--------|---------|--------|
| Tuple | `[1, 2, 3]` | `{x: 1, y: 2, z: 3}` |
| Object | `{x: 1, y: 2, z: 3}` | `{x: 1, y: 2, z: 3}` |

**Coordinate System:** Right-hand Y-up (see `constitution.md`)

**Constraints:**
- All components must be finite numbers
- No NaN or Infinity values
- Always normalizes to object format in output

---

### ColorSchema

**Definition:**
```typescript
const ColorSchema = z.string().regex(/^(#[0-9A-Fa-f]{6}|nexus\..+)$/);

type Color = z.infer<typeof ColorSchema>;
// Examples: "#FF5733", "nexus.primary"
```

**Accepted Formats:**

| Type | Pattern | Example |
|------|---------|---------|
| Hex Color | `#RRGGBB` | `#FF5733` |
| Nexus Token | `nexus.<token>` | `nexus.primary`, `nexus.accent` |

**Rust Mapping:**
```rust
pub enum Color {
  Hex(String),      // "#FF5733"
  NexusToken(String) // "nexus.primary"
}
```

---

## 2. Scene Graph (`src/scene.ts`)

### ComponentSchema (Discriminated Union)

**Structure:**
```typescript
const ComponentSchema = z.discriminatedUnion('type', [
  TransformComponent,
  VisualComponent,
  ScriptComponent
]);
```

#### TransformComponent

**Definition:**
```typescript
const TransformComponent = z.object({
  type: z.literal('Transform'),
  data: z.object({
    position: Vector3Schema,
    rotation: Vector3Schema.optional(),  // Euler angles (degrees)
    scale: Vector3Schema.optional()       // Default: {1, 1, 1}
  })
});
```

**Field Summary:**

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `type` | `'Transform'` | ✅ | - | Discriminator |
| `data.position` | `Vector3` | ✅ | - | World position |
| `data.rotation` | `Vector3?` | ❌ | `{0,0,0}` | Euler YXZ (degrees) |
| `data.scale` | `Vector3?` | ❌ | `{1,1,1}` | Uniform/non-uniform scale |

**Example:**
```json
{
  "type": "Transform",
  "data": {
    "position": [0, 1.5, 0],
    "rotation": { "x": 0, "y": 45, "z": 0 },
    "scale": [1, 1, 1]
  }
}
```

---

#### VisualComponent

**Definition:**
```typescript
const VisualComponent = z.object({
  type: z.literal('Visual'),
  data: z.object({
    type: z.enum(['Mesh', 'Sprite', 'Text']),
    asset: z.string(),              // Asset ID or path
    color: ColorSchema.optional(),  // Tint/material color
    bloom: z.boolean().optional()   // Post-process flag
  })
});
```

**Field Summary:**

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `type` | `'Visual'` | ✅ | - | Discriminator |
| `data.type` | `'Mesh' \| 'Sprite' \| 'Text'` | ✅ | - | Visual variant |
| `data.asset` | `string` | ✅ | - | Asset reference |
| `data.color` | `Color?` | ❌ | - | Tint overlay |
| `data.bloom` | `boolean?` | ❌ | `false` | Enable bloom effect |

**Visual Type Constraints:**

| `data.type` | Expected Asset Format |
|-------------|----------------------|
| `Mesh` | GLTF/GLB file path |
| `Sprite` | PNG/WEBP image path |
| `Text` | Font family name |

**Example:**
```json
{
  "type": "Visual",
  "data": {
    "type": "Mesh",
    "asset": "assets/models/player.glb",
    "color": "#FF5733",
    "bloom": true
  }
}
```

---

#### ScriptComponent

**Definition:**
```typescript
const ScriptComponent = z.object({
  type: z.literal('Script'),
  data: z.object({
    name: z.string(),                      // Script class name
    properties: z.record(z.unknown())      // Key-value props
  })
});
```

**Field Summary:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `type` | `'Script'` | ✅ | Discriminator |
| `data.name` | `string` | ✅ | Script identifier |
| `data.properties` | `Record<string, unknown>` | ✅ | Runtime config |

**Example:**
```json
{
  "type": "Script",
  "data": {
    "name": "PlayerController",
    "properties": {
      "speed": 5.0,
      "jumpForce": 10.0,
      "canDoubleJump": true
    }
  }
}
```

**Constraint:**
- `properties` accepts arbitrary JSON-serializable data
- Runtime validation is script-specific

---

### EntitySchema

**Definition:**
```typescript
const EntitySchema = z.object({
  id: z.string().uuid(),
  name: z.string().optional(),
  components: z.array(ComponentSchema)
});
```

**Field Summary:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | `string (UUID)` | ✅ | Unique entity identifier |
| `name` | `string?` | ❌ | Human-readable label |
| `components` | `Component[]` | ✅ | Component array (order-independent) |

**Component Constraints:**
- Each `type` discriminator must be unique per entity
- Transform component is typically required for spatial entities
- Minimum 0 components (empty entity valid)

**Example:**
```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "name": "Player",
  "components": [
    {
      "type": "Transform",
      "data": { "position": [0, 0, 0] }
    },
    {
      "type": "Visual",
      "data": { "type": "Mesh", "asset": "player.glb" }
    },
    {
      "type": "Script",
      "data": { "name": "PlayerController", "properties": {} }
    }
  ]
}
```

---

## 3. UI Layout (`src/ui.ts`)

### UISlotSchema

**Definition:**
```typescript
const UISlotSchema = z.enum([
  'TOP_LEFT', 'TOP_CENTER', 'TOP_RIGHT',
  'MIDDLE_LEFT', 'CENTER', 'MIDDLE_RIGHT',
  'BOTTOM_LEFT', 'BOTTOM_CENTER', 'BOTTOM_RIGHT',
  'OVERLAY'
]);
```

**Visual Layout:**
```
┌────────────┬────────────┬─────────────┐
│ TOP_LEFT   │ TOP_CENTER │ TOP_RIGHT   │
├────────────┼────────────┼─────────────┤
│ MIDDLE_LEFT│ CENTER     │ MIDDLE_RIGHT│
├────────────┼────────────┼─────────────┤
│ BOTTOM_LEFT│BOTTOM_CENTER│BOTTOM_RIGHT│
└────────────┴────────────┴─────────────┘
         ┌─────────────────┐
         │     OVERLAY     │  ← Full-screen layer
         └─────────────────┘
```

**Constraint:**
- Each slot can contain multiple UI elements
- Elements stack in insertion order
- `OVERLAY` floats above all grid slots

---

### NexusComponentSchema (Discriminated Union)

**Structure:**
```typescript
const NexusComponentSchema = z.discriminatedUnion('component', [
  // Basic (5)
  IconComponentSchema,
  ButtonComponentSchema,
  IconButtonComponentSchema,
  BadgeComponentSchema,
  ProgressComponentSchema,
  // Input (5)
  SliderComponentSchema,
  SwitchComponentSchema,
  CheckboxComponentSchema,
  ToggleComponentSchema,
  ToggleGroupComponentSchema,
  // Composite (7)
  TabsComponentSchema,
  DialogComponentSchema,
  ConfirmComponentSchema,
  DrawerComponentSchema,
  PopoverComponentSchema,
  TooltipComponentSchema,
  AvatarComponentSchema,
]);
```

**Discriminator:** `component` field (NOT `type`)

---

#### Basic Components

**IconComponent:**
```typescript
z.object({
  component: z.literal('Icon'),
  props: z.object({
    icon: z.string(),        // UnoCSS icon class
    className: z.string().optional()
  })
})
```

**ButtonComponent:**
```typescript
z.object({
  component: z.literal('Button'),
  props: z.object({
    text: z.string(),
    variant: z.enum(['solid', 'hollow', 'plain']).default('solid'),
    size: z.enum(['small', 'middle', 'large']).default('large'),
    disabled: z.boolean().default(false),
    action: z.string()       // Event name
  })
})
```

**IconButtonComponent:**
```typescript
z.object({
  component: z.literal('IconButton'),
  props: z.object({
    icon: z.string(),
    text: z.string().optional(),
    variant: z.enum(['solid', 'hollow', 'plain']).default('solid'),
    size: z.enum(['small', 'middle', 'large']).default('large'),
    disabled: z.boolean().default(false),
    action: z.string()
  })
})
```

**BadgeComponent:**
```typescript
z.object({
  component: z.literal('Badge'),
  props: z.object({
    textBind: z.string()     // Template binding: "Score: {score}"
  })
})
```

**ProgressComponent:**
```typescript
z.object({
  component: z.literal('Progress'),
  props: z.object({
    valueBind: z.string(),   // Game variable binding
    indicator: z.string().optional()
  })
})
```

---

#### Input Components

**SliderComponent:**
```typescript
z.object({
  component: z.literal('Slider'),
  props: z.object({
    valueBind: z.string(),
    min: z.number().default(0),
    max: z.number().default(100),
    step: z.number().default(1),
    showValue: z.boolean().default(false),
    disabled: z.boolean().default(false),
    onChange: z.string().optional()
  })
})
```

**SwitchComponent:**
```typescript
z.object({
  component: z.literal('Switch'),
  props: z.object({
    checkedBind: z.string(),
    disabled: z.boolean().default(false),
    onChange: z.string().optional()
  })
})
```

**CheckboxComponent:**
```typescript
z.object({
  component: z.literal('Checkbox'),
  props: z.object({
    checkedBind: z.string(),
    label: z.string().optional(),
    disabled: z.boolean().default(false),
    onChange: z.string().optional()
  })
})
```

**ToggleComponent:**
```typescript
z.object({
  component: z.literal('Toggle'),
  props: z.object({
    pressedBind: z.string(),
    variant: z.enum(['button', 'navigation', 'icon']).default('button'),
    text: z.string().optional(),
    icon: z.string().optional(),
    disabled: z.boolean().default(false),
    onChange: z.string().optional()
  })
})
```

**ToggleGroupComponent:**
```typescript
z.object({
  component: z.literal('ToggleGroup'),
  props: z.object({
    valueBind: z.string(),
    type: z.enum(['single', 'multiple']).default('single'),
    items: z.array(z.object({
      value: z.string(),
      label: z.string().optional(),
      icon: z.string().optional(),
      variant: z.enum(['button', 'navigation', 'icon']).default('icon')
    })),
    disabled: z.boolean().default(false),
    onChange: z.string().optional()
  })
})
```

---

#### Composite Components

**TabsComponent:**
```typescript
z.object({
  component: z.literal('Tabs'),
  props: z.object({
    valueBind: z.string(),
    tabs: z.array(z.object({
      value: z.string(),
      label: z.string(),
      content: z.string()
    })),
    onChange: z.string().optional()
  })
})
```

**DialogComponent:**
```typescript
z.object({
  component: z.literal('Dialog'),
  props: z.object({
    title: z.string().optional(),
    content: z.string(),
    openBind: z.string(),
    modal: z.boolean().default(true),
    onClose: z.string().optional()
  })
})
```

**ConfirmComponent:**
```typescript
z.object({
  component: z.literal('Confirm'),
  props: z.object({
    title: z.string(),
    description: z.string().optional(),
    cancelText: z.string().default('Cancel'),
    confirmText: z.string().default('Confirm'),
    openBind: z.string(),
    onCancel: z.string().optional(),
    onConfirm: z.string().optional()
  })
})
```

**DrawerComponent:**
```typescript
z.object({
  component: z.literal('Drawer'),
  props: z.object({
    title: z.string().optional(),
    content: z.string(),
    openBind: z.string(),
    onClose: z.string().optional()
  })
})
```

**PopoverComponent:**
```typescript
z.object({
  component: z.literal('Popover'),
  props: z.object({
    trigger: z.string(),
    content: z.string(),
    side: z.enum(['top', 'right', 'bottom', 'left']).default('top'),
    openBind: z.string().optional()
  })
})
```

**TooltipComponent:**
```typescript
z.object({
  component: z.literal('Tooltip'),
  props: z.object({
    trigger: z.string(),
    content: z.string(),
    side: z.enum(['top', 'right', 'bottom', 'left']).default('top')
  })
})
```

**AvatarComponent:**
```typescript
z.object({
  component: z.literal('Avatar'),
  props: z.object({
    srcBind: z.string().optional(),
    fallback: z.string().optional(),
    className: z.string().optional()
  })
})
```

---

### UIElementSchema

**Definition:**
```typescript
const UIElementSchema = z.object({
  id: z.string().optional(),
  slot: UISlotSchema,
  content: NexusComponentSchema
});
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | `string?` | ❌ | Element ref identifier |
| `slot` | `UISlot` | ✅ | Screen position |
| `content` | `NexusComponent` | ✅ | Component definition |

---

### UILayoutSchema

**Definition:**
```typescript
const UILayoutSchema = z.object({
  elements: z.array(UIElementSchema)
});
```

**Example:**
```json
{
  "elements": [
    {
      "id": "score-badge",
      "slot": "TOP_RIGHT",
      "content": {
        "component": "Badge",
        "props": { "textBind": "Score: {player.score}" }
      }
    },
    {
      "slot": "BOTTOM_CENTER",
      "content": {
        "component": "Progress",
        "props": { "valueBind": "player.hp" }
      }
    }
  ]
}
```

---

## 4. Root Schema (`src/index.ts`)

### GameConfigSchema

**Definition:**
```typescript
const GameConfigSchema = z.object({
  meta: z.object({
    version: z.string(),
    created: z.string().datetime()
  }),
  scene: z.object({
    entities: z.array(EntitySchema)
  }),
  ui: UILayoutSchema
});
```

**Field Summary:**

| Field | Type | Description |
|-------|------|-------------|
| `meta.version` | `string` | Schema version (semver) |
| `meta.created` | `string (ISO8601)` | Creation timestamp |
| `scene.entities` | `Entity[]` | Entity list |
| `ui` | `UILayout` | UI configuration |

**Complete Example:**
```json
{
  "meta": {
    "version": "1.0.0",
    "created": "2026-01-22T10:00:00Z"
  },
  "scene": {
    "entities": [
      {
        "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        "name": "Player",
        "components": [
          {
            "type": "Transform",
            "data": { "position": [0, 0, 0] }
          }
        ]
      }
    ]
  },
  "ui": {
    "elements": [
      {
        "slot": "TOP_RIGHT",
        "content": {
          "component": "Badge",
          "props": { "textBind": "Online" }
        }
      }
    ]
  }
}
```

---

## Dependency Graph

```
GameConfigSchema
├─ depends on → EntitySchema
│  └─ depends on → ComponentSchema (discriminator: 'type')
│     ├─ depends on → TransformComponent → Vector3Schema
│     ├─ depends on → VisualComponent → ColorSchema
│     └─ depends on → ScriptComponent
└─ depends on → UILayoutSchema
   └─ depends on → UIElementSchema
      ├─ depends on → UISlotSchema (10 enum values)
      └─ depends on → NexusComponentSchema (discriminator: 'component')
         └─ 17 component types with props
```

**Shared Dependencies:**
- `Vector3Schema` (Transform only)
- `ColorSchema` (Visual + Progress components)

**No Circular Dependencies:** Schema graph is a DAG (Directed Acyclic Graph)

---

## Rust Type Mapping

### Generated Structs

```rust
#[derive(serde::Serialize, serde::Deserialize)]
pub struct GameConfig {
    pub meta: Metadata,
    pub scene: Scene,
    pub ui: UiLayout,
}

#[derive(serde::Serialize, serde::Deserialize)]
pub struct Entity {
    pub id: String,  // UUID validation in TS layer
    pub name: Option<String>,
    pub components: Vec<Component>,
}

#[derive(serde::Serialize, serde::Deserialize)]
#[serde(tag = "type")]
pub enum Component {
    #[serde(rename = "Transform")]
    Transform { data: TransformData },
    #[serde(rename = "Visual")]
    Visual { data: VisualData },
    #[serde(rename = "Script")]
    Script { data: ScriptData },
}

#[derive(serde::Serialize, serde::Deserialize)]
pub struct Vector3 {
    pub x: f64,
    pub y: f64,
    pub z: f64,
}
```

**Naming Conventions:**
- TypeScript `camelCase` → Rust `snake_case` (serde auto-converts)
- `type` field → `#[serde(tag = "type")]` for enums
- Optional fields → `Option<T>`

---

## Validation Rules

### Type Constraints

| Schema | Validation | Error Message |
|--------|------------|---------------|
| `Vector3Schema` | `z.number().finite()` | "Position must be finite number" |
| `ColorSchema` | `/^(#[0-9A-Fa-f]{6}\|nexus\\..+)$/` | "Invalid color format" |
| `EntitySchema.id` | `z.string().uuid()` | "Entity ID must be UUID" |
| `SliderComponent.min/max` | `z.number()` | "Slider bounds must be numbers" |

### Discriminator Rules

**Component Types (Scene):**
- `type` field MUST be one of: `'Transform'`, `'Visual'`, `'Script'`
- Each entity can have max 1 component per type

**UI Components:**
- `component` field MUST be one of the 17 defined component types
- Multiple components can share the same slot

**Enforcement:**
- Zod validates at TypeScript runtime
- JSON Schema validates in export pipeline
- Rust typify enforces at compile-time

---

## Export Pipeline

```
[1] Zod Schema (src/)
    ↓ zodToJsonSchema()
[2] JSON Schema (dist/game-schema.json)
    ↓ ajv.compile()
[3] Validation Check
    ↓ typify::import!
[4] Rust Types (Cargo build)
```

**Validation Checkpoints:**
1. Zod runtime validation (TS)
2. JSON Schema Draft 7 compliance
3. typify macro compilation (Rust)

**Artifacts:**
- `dist/game-schema.json` (minified)
- `dist/index.d.ts` (TypeScript declarations)

---

## Negative Constraints

**DO NOT:**
- Use numeric enums (string only)
- Omit `type` discriminator in unions
- Create circular `$ref` in JSON Schema
- Mix coordinate systems (always right-hand Y-up)
- Use `additionalProperties: true` (breaks type safety)
- Add runtime validation in Rust (Zod handles this)

**MUST:**
- Keep Vector3 format normalized to object
- Validate all finite numbers (no NaN/Infinity)
- Use UUID for entity IDs
- Follow discriminated union pattern for components
- Include explicit `type` field in all schemas

---

## Related Documents

- `llmdoc/reference/constitution.md` - Coordinate system, Rust interop rules
- `llmdoc/reference/tech-stack.md` - Build pipeline, toolchain
- `llmdoc/reference/shared-utilities.md` - Type guards, conversion tools
- `BUILD_REQUIREMENTS.md` - Section 5 (export.ts specification)

---

**Version:** 1.0.0
**Status:** Canonical
**Last Updated:** 2026-01-22
