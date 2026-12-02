import type { ShaderMaterial } from 'three'
import {
  createClusterMaterial,
  createHighlightMaterial,
  createPickingMaterial,
  createPointMaterial,
  createSharedUniforms,
} from './pointMaterials'

/**
 * Lines of a GLSL source that survive the preprocessor for the given defines
 * (`#ifdef`, `#ifndef`, `#else`, `#endif`, nested).
 */
function activeLines(source: string, defines: ReadonlySet<string>): string[] {
  const frames: { parent: boolean; cond: boolean }[] = []
  const active = () => frames.every((f) => f.cond)
  const out: string[] = []
  for (const raw of source.split('\n')) {
    const line = raw.trim()
    const directive = /^#(ifdef|ifndef|else|endif)\b\s*(\w*)/.exec(line)
    if (directive) {
      const [, kind, name] = directive
      if (kind === 'ifdef') frames.push({ parent: active(), cond: defines.has(name!) })
      else if (kind === 'ifndef') frames.push({ parent: active(), cond: !defines.has(name!) })
      else if (kind === 'else') frames.at(-1)!.cond = !frames.at(-1)!.cond
      else frames.pop()
      continue
    }
    if (active()) out.push(line)
  }
  expect(frames, 'unbalanced #ifdef/#endif').toHaveLength(0)
  return out
}

const declared = (lines: string[], qualifier: 'uniform' | 'varying') =>
  lines.flatMap((l) => {
    const m = new RegExp(`^${qualifier}\\s+\\w+\\s+(\\w+)`).exec(l)
    return m ? [m[1]!] : []
  })

const shared = createSharedUniforms(0.08)
const materials: Record<string, ShaderMaterial> = {
  point: createPointMaterial(shared, 1),
  picking: createPickingMaterial(shared),
  clusterPicking: createPickingMaterial(shared, { clusters: true }),
  cluster: createClusterMaterial(shared, 1),
  highlight: createHighlightMaterial(shared, {
    ringColor: '#ffffff',
    ringOuter: 0.64,
    ringWidth: 0.2,
    sizeMultiplier: 4,
    pulse: true,
  }),
}

describe.each(Object.entries(materials))('%s material', (_, material) => {
  const defines = new Set(Object.keys(material.defines ?? {}))
  const vertex = activeLines(material.vertexShader, defines)
  const fragment = activeLines(material.fragmentShader, defines)

  it('provides every uniform its shaders declare', () => {
    const needed = [...declared(vertex, 'uniform'), ...declared(fragment, 'uniform')]
    const missing = needed.filter((u) => !(u in material.uniforms))
    expect(missing).toEqual([])
  })

  it('has every varying the fragment shader reads written by the vertex shader', () => {
    const written = new Set(declared(vertex, 'varying'))
    expect(declared(fragment, 'varying').filter((v) => !written.has(v))).toEqual([])
  })
})

describe('shared uniforms', () => {
  it('are the same objects in every material, so one update reaches all passes', () => {
    for (const material of Object.values(materials)) {
      expect(material.uniforms.uScale).toBe(shared.uScale)
      expect(material.uniforms.uPositionMix).toBe(shared.uPositionMix)
    }
  })

  it('give clusters their own size cap', () => {
    expect(materials.cluster!.uniforms.uMaxPixels).not.toBe(shared.uMaxPixels)
    expect(materials.point!.uniforms.uMaxPixels).toBe(shared.uMaxPixels)
  })
})

describe('activeLines', () => {
  it('handles nesting and #else', () => {
    const src = ['#ifdef A', 'a', '#ifdef B', 'ab', '#else', 'a!b', '#endif', '#endif', 'all'].join(
      '\n',
    )
    expect(activeLines(src, new Set(['A']))).toEqual(['a', 'a!b', 'all'])
    expect(activeLines(src, new Set(['A', 'B']))).toEqual(['a', 'ab', 'all'])
    expect(activeLines(src, new Set())).toEqual(['all'])
  })
})
