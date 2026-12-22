import { createServer } from 'vite'
import { fileURLToPath } from 'node:url'

/**
 * 场景包自检：
 * 1. 加载注册表，检查每个包的结构完整性
 * 2. 校验剧场路由能解析到定义（内置航天场景必须仍返回原对象）
 * 3. 输出场景清单与总时长
 *
 * 只做静态校验，不监听端口、不启动业务服务。
 */

const root = fileURLToPath(new URL('../', import.meta.url))

function seconds(ms) {
  return `${(ms / 1000).toFixed(1)}s`
}

function totalDuration(pack) {
  return pack.steps.reduce((sum, step) => sum + step.durationMs, 0)
}

let server
const errors = []
const lines = []

try {
  server = await createServer({
    root,
    appType: 'custom',
    logLevel: 'error',
    server: { middlewareMode: true }
  })

  const packs = await server.ssrLoadModule('/web/src/packs/index.ts')
  const all = packs.listPacks({ includeDisabled: true })

  for (const diagnostic of packs.packDiagnostics) {
    for (const error of diagnostic.errors) {
      errors.push(`${diagnostic.id}: ${error}`)
    }
  }

  for (const pack of all) {
    const label = pack.builtin ? '内置' : '新增'
    const disabled = pack.enabled === false ? '（默认关闭）' : ''
    lines.push(
      `  ${pack.id.padEnd(16)} ${label}  ${pack.engine.padEnd(5)} ${String(pack.steps.length).padStart(2)} 步  ` +
      `${seconds(totalDuration(pack)).padStart(7)}${disabled}`
    )
  }

  // 路由解析校验：内置场景必须返回 scripts.ts 里的原对象（引用相等）
  for (const pack of all) {
    const resolved = packs.resolveSceneDefinition(pack.id)
    if (!resolved) {
      errors.push(`${pack.id}: 剧场路由无法解析出场景定义`)
      continue
    }
    if (resolved.steps !== pack.steps) {
      errors.push(`${pack.id}: 解析结果与注册的分镜不是同一份数据`)
    }
    if (pack.builtin && packs.getPack(pack.id)?.steps !== resolved.steps) {
      errors.push(`${pack.id}: 内置场景未复用原始分镜对象`)
    }
  }

  const builtinCount = all.filter((pack) => pack.builtin).length
  const added = all.filter((pack) => !pack.builtin)

  console.log('\n场景包自检')
  console.log('─'.repeat(64))
  console.log(lines.join('\n'))
  console.log('─'.repeat(64))
  console.log(`共 ${all.length} 个包：内置 ${builtinCount}，新增 ${added.length}`)
  if (added.length > 0) {
    console.log(`新增场景 id：${added.map((pack) => pack.id).join(', ')}`)
  }
  if (errors.length > 0) {
    console.error('\n校验失败：')
    for (const error of errors) console.error(`  ✖ ${error}`)
  } else {
    console.log('校验通过：场景包结构、路由解析、内置分镜引用均无问题\n')
  }
} catch (cause) {
  errors.push(cause instanceof Error ? cause.message : String(cause))
  console.error('\n场景包自检执行失败：', cause)
} finally {
  await server?.close()
}

process.exitCode = errors.length > 0 ? 1 : 0
