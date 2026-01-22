---
id: shared-utilities
type: reference
status: planned
related_ids: []
---

# Shared Utilities

**Status:** Planning phase. No implementations exist.

**Purpose:** Prevent duplicate utility code across codebase.

---

## Schema Tools

### validateGameConfig

```typescript
type validateGameConfig = (json: unknown) => Result<GameConfig, ZodError>
```

**Constraint:**
- Use Zod runtime validation
- Return Result type (no throws)

**Status:** Planned

---

### mergeSchemas

```typescript
type mergeSchemas = <T, U>(base: Schema<T>, override: Schema<U>) => Schema<T & U>
```

**Constraint:**
- Deep merge, not shallow
- Override wins on conflicts

**Status:** Planned

---

## Type Guards

### isTransformComponent

```typescript
type isTransformComponent = (c: Component) => c is TransformComponent
```

**Purpose:** Type narrowing for Transform components.

**Status:** Planned

---

### isVisualComponent

```typescript
type isVisualComponent = (c: Component) => c is VisualComponent
```

**Purpose:** Type narrowing for Visual components (Mesh/Sprite/Text).

**Status:** Planned

---

### isScriptComponent

```typescript
type isScriptComponent = (c: Component) => c is ScriptComponent
```

**Purpose:** Type narrowing for Script components.

**Status:** Planned

---

## Conversion Tools

### vector3ToArray

```typescript
type vector3ToArray = (v: Vector3) => [number, number, number]
```

**Transform:**
```
{x, y, z} → [x, y, z]
```

**Status:** Planned

---

### arrayToVector3

```typescript
type arrayToVector3 = (a: [number, number, number]) => Vector3
```

**Transform:**
```
[x, y, z] → {x, y, z}
```

**Status:** Planned

---

## Negative Constraints

🚫 **DO NOT** implement utils before checking this registry
🚫 **DO NOT** use `any` types in utility signatures
🚫 **DO NOT** throw errors (use Result types)
🚫 **DO NOT** write verbose JSDoc (types are documentation)

---

## Update Protocol

When implementing:
1. Change `status: planned` → `status: implemented`
2. Add file path to implementation
3. Add usage examples (pseudocode only)
4. Update `related_ids` with dependent modules
