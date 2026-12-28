import { BoxGeometry, CircleGeometry, Group, Mesh, MeshBasicMaterial } from 'three'
import type { Route } from '../navigation/network.ts'
import { distance } from '../navigation/geometry.ts'

export function routeOverlay(route: Route) {
  const group = new Group()
  group.name = 'WalkRoute'
  for (let i = 1; i < route.path.length; i++) {
    const a = route.path[i - 1].point, b = route.path[i].point
    const len = distance(a, b)
    const cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2
    const rot = Math.atan2(b[0] - a[0], b[1] - a[1])
    // Crisp white cartographic casing beneath the verified walking path
    const casing = new Mesh(
      new BoxGeometry(3.2, 0.04, len + 0.6),
      new MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
    )
    casing.position.set(cx, 1.07, cz)
    casing.rotation.y = rot
    const line = new Mesh(
      new BoxGeometry(2, 0.08, len),
      new MeshBasicMaterial({ color: '#0a74d8', toneMapped: false }),
    )
    line.position.set(cx, 1.13, cz)
    line.rotation.y = rot
    group.add(casing, line)
  }
  for (const [index, stop] of [route.path[0], route.path.at(-1)!].entries()) {
    for (const outer of [true, false]) {
      const dot = new Mesh(
        new CircleGeometry(outer ? 3.2 : 2.3, 24),
        new MeshBasicMaterial({ color: outer ? '#ffffff' : index ? '#d95d3d' : '#008467', toneMapped: false }),
      )
      dot.rotation.x = -Math.PI / 2
      dot.position.set(stop.point[0], outer ? 1.22 : 1.32, stop.point[1])
      group.add(dot)
    }
  }
  return group
}
