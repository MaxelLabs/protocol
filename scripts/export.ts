import { writeFileSync, mkdirSync, existsSync } from 'fs'
import { zodToJsonSchema } from 'zod-to-json-schema'
import { GameConfigSchema } from '../src/index.js'

const jsonSchema = zodToJsonSchema(GameConfigSchema, {
  name: 'GameConfig',
  $refStrategy: 'none',
})

// Add metadata
const schema = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  $id: 'https://maxellabs.com/schemas/game-config/v1',
  title: 'Game Config Schema',
  description: 'Infinite Games Protocol - Cross-language type contract',
  ...jsonSchema,
}

// Ensure dist exists
const distDir = './dist'
if (!existsSync(distDir)) mkdirSync(distDir)

// Write schema
writeFileSync(`${distDir}/game-schema.json`, JSON.stringify(schema, null, 2))

console.log('✅ Schema exported to dist/game-schema.json')
