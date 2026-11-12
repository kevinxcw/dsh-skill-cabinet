import { copyFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
await mkdir(join(root, 'lib'), { recursive: true })
await copyFile(join(root, 'src', 'client.js'), join(root, 'lib', 'client.js'))
