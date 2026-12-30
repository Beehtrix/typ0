#!/usr/bin/env node
// Starts the native program. It is in a package of its own, and npm installs the one for this computer.
const { platform, arch, argv, env, execPath } = process
let target = `${platform}-${arch}`
if (platform === 'linux') {
  // Not every installer knows the libc field, and then both programs are here. The right one has the loader that Node.js itself has.
  const fs = require('fs')
  const head = Buffer.alloc(4096)
  fs.readSync(fs.openSync(execPath), head)
  if (head.includes('/ld-musl-')) target += '-musl'
}
const name = `%NAME%-${target}`
let program
try {
  program = require.resolve(`${name}/bin/%NAME%${platform === 'win32' ? '.exe' : ''}`)
} catch {
  const known = name in require('../package.json').optionalDependencies
  const why = known ? `the package ${name} is missing, install again with optional dependencies` : `no program for ${target}`
  console.error(`%NAME%: ${why}. See %SITE%/install.md`)
  process.exit(1)
}
const args = argv.slice(2)
env._ = program // as a shell would say it: `%NAME% upgrade` sees there that npm put the program into its place
// Not on Windows and not before Node.js 22.15.
if (process.execve) process.execve(program, [program, ...args], env)

const child = require('child_process').spawn(program, args, { stdio: 'inherit' })
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  // On Windows kill() is no signal but the end, and Ctrl+C reaches the program anyway.
  process.on(signal, () => platform === 'win32' || child.kill(signal))
}
child.on('error', (error) => {
  console.error(`%NAME%: ${error.message}`)
  process.exit(1)
})
child.on('exit', (code, signal) => {
  if (!signal) process.exit(code)
  process.removeAllListeners(signal)
  process.kill(process.pid, signal)
})
