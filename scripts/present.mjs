#!/usr/bin/env node

import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { accessSync, constants, readFileSync, realpathSync } from 'node:fs'
import { resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { parseArgs } from 'node:util'

const deck = realpathSync('.')
const chrome = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
let server

function lsof(args) {
  try {
    return execFileSync('/usr/sbin/lsof', args, { encoding: 'utf8', timeout: 3000 })
  }
  catch (error) {
    if (error.status === 1 && !error.stderr)
      return ''
    throw error
  }
}

function ownsListeningServer(port) {
  const listeners = lsof(['-nP', '-iTCP:' + port, '-sTCP:LISTEN', '-Fp'])
  const pids = [...listeners.matchAll(/^p(\d+)$/gm)].map(match => match[1])
  if (pids.length === 0)
    return false
  const directories = lsof(['-a', '-p', pids.join(','), '-d', 'cwd', '-Fn'])
  return directories.split('\n').includes('n' + deck)
}

async function serverStatus(base, markdown) {
  let response
  try {
    response = await fetch(new URL('slides.md?raw', base), {
      signal: AbortSignal.timeout(2500),
      redirect: 'manual',
    })
  }
  catch (error) {
    if (error.cause?.code === 'ECONNREFUSED')
      return 'offline'
    throw error
  }

  if (!response.ok || await response.text() !== markdown || !ownsListeningServer(base.port || '80'))
    return 'other'

  const config = await fetch(new URL('@slidev/configs', base), {
    signal: AbortSignal.timeout(2500),
    redirect: 'manual',
  })
  return config.ok && config.headers.get('content-type')?.includes('javascript') ? 'deck' : 'other'
}

async function waitForServer(base, markdown) {
  const deadline = Date.now() + 20000
  while (Date.now() < deadline) {
    if (server.exitCode !== null || server.signalCode)
      throw new Error('Slidevが起動前に終了しました。')
    const status = await serverStatus(base, markdown)
    if (status === 'deck')
      return
    if (status === 'other')
      throw new Error((base.port || '80') + '番ポートは別のサーバーが使用しています。')
    await delay(150)
  }
  throw new Error('Slidevの起動を待ちましたが、準備ができませんでした。')
}

async function openWindow(url) {
  const window = spawn(chrome, ['--new-window', url.href], {
    stdio: 'ignore',
    detached: true,
  })
  const handedOff = once(window, 'exit').then(([code]) => {
    if (code !== 0)
      throw new Error('Chromeがウィンドウを開けませんでした。')
  })
  // 起動済みのChromeへの引き渡しはすぐに終了する。新規起動では次の要求まで少し待つ。
  await Promise.race([handedOff, delay(1200)])
  window.unref()
}

function stopServer() {
  if (server && server.exitCode === null && !server.signalCode)
    server.kill()
}

async function main() {
  const { values } = parseArgs({ options: { port: { type: 'string', default: '3030' } } })
  const port = Number(values.port)
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error('ポート番号は1から65535までの整数を指定してください。')
  const base = new URL('http://localhost:' + port + '/')
  const markdown = readFileSync(resolve(deck, 'slides.md'), 'utf8')
  accessSync(chrome, constants.X_OK)
  const status = await serverStatus(base, markdown)
  if (status === 'other')
    throw new Error(port + '番ポートは別のサーバーが使用しています。')

  let serverClosed
  if (status === 'offline') {
    const cli = resolve(deck, 'node_modules/.bin/slidev')
    server = spawn(process.execPath, [cli, '--port', String(port)], { cwd: deck, stdio: 'inherit' })
    serverClosed = new Promise(resolve => server.once('close', resolve))
    process.once('SIGINT', stopServer)
    process.once('SIGTERM', stopServer)
    await once(server, 'spawn')
    await waitForServer(base, markdown)
  }

  await openWindow(base)
  await openWindow(new URL('presenter/', base))

  if (serverClosed)
    process.exitCode = await serverClosed ?? 0
}

try {
  await main()
}
catch (error) {
  console.error('Slidevの発表画面を開けませんでした。' + error.message)
  process.exitCode = 1
}
finally {
  stopServer()
}
