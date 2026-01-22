---
id: tech-stack
type: reference
related_ids: [build-pipeline, rust-integration]
version: 1.0.0
status: canonical
---

# Tech Stack

## Core Dependencies

| Package | Version | Role |
|---------|---------|------|
| `zod` | ^3.x | Schema validation & type inference |
| `zod-to-json-schema` | ^3.x | JSON Schema export |
| `typescript` | ^5.x | Type system & declaration generation |
| `pnpm` | 10.10.0 | Package management |

## Runtime Environment

```
Node.js (version TBD)
Platform: darwin (macOS)
```

## Build Pipeline

```
[1] TypeScript Compilation
    tsc --emitDeclarationOnly
    → Output: dist/index.d.ts

[2] JSON Schema Export
    tsx scripts/export.ts
    → Output: dist/game-schema.json

[3] Rust Codegen (Downstream)
    typify::import_types!(schema = "../dist/game-schema.json")
    → Output: Rust structs with serde traits
```

## Type Flow

```
Zod Schema → TypeScript Types → JSON Schema → Rust Types
(source)      (inferred)         (exported)    (generated)
```

## Integration Points

### TypeScript Layer
- **Input**: `src/index.ts` (Zod schema definitions)
- **Output**:
  - `dist/index.d.ts` (TypeScript declarations)
  - `dist/game-schema.json` (JSON Schema)

### Rust Layer
- **Input**: `dist/game-schema.json`
- **Tool**: `typify` macro (compile-time)
- **Output**: Rust structs with `serde::Serialize + Deserialize`

## Constraints

**DO NOT**:
- Add runtime validation in Rust layer (Zod handles this in TS)
- Manually sync types between TS/Rust (use codegen)
- Commit `dist/` to version control (build artifact)

**MUST**:
- Run `pnpm build` before Rust compilation
- Keep Zod schemas as single source of truth
- Validate JSON Schema compatibility with typify

## Build Script Hooks

```json
{
  "build": "tsc && tsx scripts/export.ts",
  "prepack": "pnpm build"
}
```

## Missing Dependencies

**Current Status**: `package.json` exists but dependencies not installed.

**Required Action**:
```bash
pnpm add zod zod-to-json-schema
pnpm add -D typescript tsx @types/node
```

## Version Pinning Strategy

- **Zod**: Pin to `^3.x` (breaking changes in v4 likely)
- **TypeScript**: Pin to `^5.x` (stable type inference)
- **typify**: Follow upstream semver (Rust crate)

## Related Documents

- `llmdoc/guides/build-pipeline.md` (planned)
- `llmdoc/architecture/rust-integration.md` (planned)
