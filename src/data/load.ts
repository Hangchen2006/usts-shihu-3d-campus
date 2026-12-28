import { InstancedMesh, Mesh, MeshStandardMaterial, Line, type BufferGeometry, type Group, type Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { frame } from './geo.ts'
import { readBuilding, type ModelBuilding } from './schema.ts'

export interface Campus {
  scene: Group
  buildings: Map<string, { mesh: Mesh<BufferGeometry, MeshStandardMaterial>, data: ModelBuilding }>
  timestamp: string
  roadCount: number
}

export function disposeObject(root: Object3D) {
  root.traverse(obj => {
    if (obj instanceof InstancedMesh) obj.dispose()
    if (obj instanceof Mesh || obj instanceof Line) {
      obj.geometry.dispose()
      for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) m.dispose()
    }
  })
}

export async function decodeCampus(bytes: ArrayBuffer): Promise<Campus> {
  const { scene } = await new GLTFLoader().parseAsync(bytes, '')
  try {
    const meta = scene.getObjectByName('SH_Campus')?.userData
    if (!meta || meta.frame?.crs !== frame.crs || meta.frame?.axis !== frame.axis || meta.frame.unit !== 'm' ||
        meta.frame.origin?.[0] !== frame.origin[0] || meta.frame.origin?.[1] !== frame.origin[1] ||
        !scene.getObjectByName('SH_Ground') || !scene.getObjectByName('SH_road')) throw Error('模型坐标系或地表不匹配')
    const buildings: Campus['buildings'] = new Map()
    scene.traverse(obj => {
      if (obj.userData.layer !== 'building') return
      const data = readBuilding(obj.userData)
      if (!(obj instanceof Mesh) || !(obj.material instanceof MeshStandardMaterial) ||
          buildings.has(data.building_id) || obj.name !== data.building_id) throw Error('建筑模型编号无效')
      buildings.set(data.building_id, { mesh: obj as Mesh<BufferGeometry, MeshStandardMaterial>, data })
    })
    if (!buildings.size || buildings.size !== meta.buildingCount ||
        !Number.isInteger(meta.roadCount) || typeof meta.timestamp !== 'string') throw Error('模型清单不完整')
    return { scene, buildings, timestamp: meta.timestamp, roadCount: meta.roadCount }
  } catch (error) {
    disposeObject(scene)
    throw error
  }
}

export async function loadCampus(url: string, signal: AbortSignal) {
  const request = new AbortController()
  const cancel = () => request.abort()
  signal.addEventListener('abort', cancel, { once: true })
  if (signal.aborted) cancel()
  const timer = setTimeout(cancel, 30000)
  let bytes: ArrayBuffer
  try {
    const res = await fetch(url, { signal: request.signal })
    if (!res.ok) throw Error('模型请求失败 HTTP ' + res.status)
    bytes = await res.arrayBuffer()
  } catch (error) {
    if (signal.aborted) throw error
    if (request.signal.aborted) throw Error('模型请求超时，请检查本地服务后重试。')
    if (error instanceof TypeError) throw Error('无法读取模型，请检查本地服务后重试。')
    throw error
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', cancel)
  }
  // A static host can fall back to index.html with status 200 on a missing GLB.
  const header = new DataView(bytes)
  if (bytes.byteLength < 20 || header.getUint32(0, true) !== 0x46546c67 ||
      header.getUint32(4, true) !== 2 || header.getUint32(8, true) !== bytes.byteLength)
    throw Error('模型路径错误或 GLB 文件不完整，请检查资源后重试。')
  return decodeCampus(bytes)
}
