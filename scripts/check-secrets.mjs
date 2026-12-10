import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' })
const patterns = [
  /sb_secret_[A-Za-z0-9_-]{12,}/,
  /gh[pousr]_[A-Za-z0-9]{20,}/,
  /github_pat_[A-Za-z0-9_]{20,}/,
  /eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/,
  /postgres(?:ql)?:\/\/[^\s]+:[^\s]+@/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
]
const paths = git('ls-files', '-z').split('\0').filter(Boolean)
let failures = 0
for (const path of paths) {
  if ((/(^|\/)\.env(?:\.|$)/.test(path) && !path.endsWith('.env.example')) ||
      path === '.npmrc' || path.startsWith('node_modules/')) {
    console.log('Archivo sensible versionado detectado')
    failures++
  }
  const content = readFileSync(path, 'utf8')
  if (patterns.some((pattern) => pattern.test(content))) {
    console.log('Posible credencial detectada en archivo versionado')
    failures++
  }
}
const history = git('log', '-p', '--all', '--format=')
if (patterns.some((pattern) => pattern.test(history))) {
  console.log('Posible credencial detectada en historial')
  failures++
}
console.log(failures ? 'INF-24 FALLIDO revisión requerida' : 'INF-24 APROBADO escaneo de archivos e historial')
process.exitCode = failures ? 1 : 0

