import {BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, IcosahedronGeometry, Shape} from 'three';
import {createIndividualLeaves} from '../ground/foliageGeometry';
import {treeRandom} from '../ground/planting';
import {motorcar} from '../moving/motorcar';
import {princesDeck} from '../roads/raisedWalks';
import {iron, type Kit, type Place} from './shared/kit';

function bridge(k: Kit) {
 const [x, z, dx, dz, y, rise, half] = princesDeck,
  length = Math.hypot(dx, dz),
  pitch = length / 6,
  slope = rise / length,
  stone = 0x9b8c71;
 k.at([x, y, z], Math.atan2(-dz, dx), () => {
  // Model the soffits and the projecting ring stones separately. Shear
  // the spandrels to follow the deck while keeping the piers plumb.
  function masonry(shape: Shape, depth: number, offset: number, tint: number, kit = k) {
   const mesh = new ExtrudeGeometry(shape, {depth, bevelEnabled: false}),
    p = mesh.getAttribute('position');
   for (let j = 0; j < p.count; j++) p.setY(j, p.getY(j) + slope * p.getX(j));
   mesh.computeVertexNormals();
   kit.add(mesh, [0, 0, offset], tint);
  }
  const r = pitch / 2 - 0.31,
   spring = -2.23;
  for (let i = 0; i < 6; i++) {
   const a = i * pitch,
    mid = a + pitch / 2;
   const arch = new Shape();
   arch.moveTo(a, -0.09);
   arch.lineTo(a, spring);
   const edge = (s: Shape, j: number, radius: number, start = false) => {
    const angle = (1 - j / 18) * Math.PI;
    s[start ? 'moveTo' : 'lineTo'](mid + radius * Math.cos(angle), spring + radius * 0.84 * Math.sin(angle));
   };
   for (let j = 0; j <= 18; j++) edge(arch, j, r);
   arch.lineTo(a + pitch, spring);
   arch.lineTo(a + pitch, -0.09);
   masonry(arch, 2 * half, -half, stone);
   k.fine(local => {
    for (let j = 0; j < 18; j++) {
     const block = new Shape();
     edge(block, j + 0.025, r - 0.01, true);
     edge(block, j + 0.025, r + 0.26);
     edge(block, j + 0.975, r + 0.26);
     edge(block, j + 0.975, r - 0.01);
     masonry(block, 2.055, -1.0275, [0xb9a27d, 0xa89673, 0xc1ac84, 0xb09b78][(i + j) % 4], local);
    }
   });
  }
  const slab = new Shape();
  slab.moveTo(0, 0);
  slab.lineTo(length, 0);
  slab.lineTo(length, -0.1);
  slab.lineTo(0, -0.1);
  masonry(slab, 2.12, -1.06, 0xb1a691);
  for (let i = 0; i <= 6; i++) {
   const a = i * pitch,
    // Seat the entire pier on the lower side of the bank.
    foot = Math.min(33, k.height(x + (dx * i) / 6, z + (dz * i) / 6) - 1) - y - slope * a;
   if (foot >= spring) continue;
   const pier = new Shape();
   pier.moveTo(a - 0.31, spring);
   pier.lineTo(a + 0.31, spring);
   pier.lineTo(a + 0.63, foot);
   pier.lineTo(a - 0.63, foot);
   masonry(pier, 2.04, -1.02, 0x91836b);
   k.box([a, slope * a + spring - 0.06, 0], [0.76, 0.2, 2.14], 0xb6a487);
  }
  // Line the opening through the two rampart faces with dressed stone.
  k.at([length, rise, 0], Math.PI / 2, () => {
   k.box([0, -0.035, 0], [1.85, 0.11, 1.5], 0xa4957b);
   for (const side of [-1, 1])
    for (let i = 0; i < 6; i++)
     k.box([side * 0.94, 0.15 + i * 0.3, 0], [0.29, 0.296, 1.23], i % 2 ? 0xb9a681 : 0xb09c78);
   for (let i = 0; i < 15; i++) {
    const block = new Shape();
    const corners = [
     [i + 0.02, 0.795],
     [i + 0.02, 1.1],
     [i + 0.98, 1.1],
     [i + 0.98, 0.795]
    ];
    for (const [j, [n, r]] of corners.entries()) {
     const angle = (n * Math.PI) / 15;
     block[j ? 'lineTo' : 'moveTo'](r * Math.cos(angle), 1.8 + r * Math.sin(angle));
    }
    k.add(new ExtrudeGeometry(block, {depth: 1.23, bevelEnabled: false}), [0, 0, -0.615], i % 2 ? 0xbbaa87 : 0xb09c78);
   }
  });
  for (const side of [-0.94, 0.94]) {
   for (const h of [0.11, 0.92, 1.06])
    k.bar([0, h, side], [length, rise + h, side], h === 1.06 ? 0.029 : 0.016, iron, 6);
   for (let i = 0; i <= 144; i++) {
    const a = (length * i) / 144,
     post = i % 8 === 0;
    if (post) k.box([a, slope * a + 0.52, side], [0.052, 1.08, 0.052], iron);
    else k.fine(local => local.box([a, slope * a + 0.515, side], [0.019, 0.82, 0.019], iron));
   }
  }
 });
}

// Parallel bays estimated from SWISSIMAGE. Use arc length for spacing
// and the local tangent for each vehicle on the bend.
function parking(k: Kit) {
 const way = (id: number) => k.g.roads.find(r => r.id === id)!.points;
 const line = [...way(27158123).slice(0, 5).reverse(), ...way(233145642).slice(5, -1).reverse()];
 function at(d: number, offset: number) {
  for (let i = 1; i < line.length; i++) {
   const [x, z] = line[i - 1],
    dx = line[i][0] - x,
    dz = line[i][1] - z,
    l = Math.hypot(dx, dz);
   if (d <= l) return [x + (d * dx - offset * dz) / l, z + (d * dz + offset * dx) / l, Math.atan2(-dz, dx)];
   d -= l;
  }
  throw Error('Bay beyond the Princes bend');
 }
 const paint = [0x283541, 0xe2dfd2, 0x697683, 0x404447, 0x783e36, 0x929c7f, 0x263e61];
 k.fine(local => {
  for (const [side, start, count] of [
   [-1, 13, 9],
   [-1, 81, 2],
   [1, 26, 12]
  ]) {
   for (let i = 0; i <= count; i++) {
    const d = start + i * 5.75;
    const [a, b, angle] = at(d, side * 1.92);
    local.at([a, k.height(a, b) + (a < -316.26 ? 0.201 : 0.135), b], angle, () => {
     local.box([0, 0, 0], [0.105, 0.014, 0.62], 0xd8d5c0);
     local.box([i === count ? -0.34 : i === 0 ? 0.34 : 0, 0, -side * 0.26], [0.76, 0.014, 0.1], 0xd8d5c0);
    });
    if (i === count || (i + side + 5) % 4 === 0) continue;
    const [x, z, yaw] = at(d + 2.875, side * 2.72);
    local.at([x, k.height(x, z) + (x < -316.26 ? 0.185 : 0.12), z], yaw + (side < 0 ? Math.PI : 0), () => {
     motorcar(local, paint[(i * 3 + count) % paint.length], (count + i) % 3, true);
    });
   }
  }
 });
}

// A shaded shrub layer with short grasses on its sunny side. All samples
// follow the slope. Keep the path widths and the two bridge landings clear.
function understorey(k: Kit) {
 const paths = k.g.roads.filter(
  r => r.points.some(([x, z]) => x > -385 && x < -245 && z > -172 && z < -96) && !r.tunnel
 );
 function clear(x: number, z: number, radius: number) {
  return paths.every(({points, kind}) =>
   points.every(([a, b], i) => {
    if (!i) return true;
    const u = points[i - 1][0] - a,
     v = points[i - 1][1] - b;
    const t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)));
    return (
     Math.hypot(x - a - u * t, z - b - v * t) > radius + (kind === 'residential' ? 6 : kind === 'service' ? 1.9 : 1.1)
    );
   })
  );
 }
 const core = new IcosahedronGeometry(1, 1),
  spray = createIndividualLeaves(72, 0.085);
 // Kit batches take either a vertex colour or a per-instance tint.
 spray.deleteAttribute('color');
 const blades = new BufferGeometry(),
  stems: number[] = [],
  random = treeRandom(32148545);
 for (let j = 0; j < 24; j++) {
  const a = j * 2.4,
   r = random() * 0.21,
   x = r * Math.cos(a),
   z = r * Math.sin(a),
   h = 0.09 + random() * 0.19;
  const u = Math.cos(a),
   v = Math.sin(a);
  stems.push(
   x - 0.011 * v,
   -0.035,
   z + 0.011 * u,
   x + 0.011 * v,
   -0.035,
   z - 0.011 * u,
   x + u * h * 0.52,
   h,
   z + v * h * 0.52
  );
 }
 blades.setAttribute('position', new Float32BufferAttribute(stems, 3));
 blades.computeVertexNormals();
 for (const [cx, cz, reach] of [
  [-355, -110, 6],
  [-346, -133, 7],
  [-333, -115, 4],
  [-320, -124, 6],
  [-309, -139, 5],
  [-300, -115, 4],
  [-284, -119, 6],
  [-270, -113, 5],
  [-265, -133, 5],
  [-281, -156, 4],
  [-259, -146, 4],
  [-260, -151, 3],
  [-263, -156, 3],
  [-274, -139, 4],
  [-293, -150, 4]
 ]) {
  const rand = treeRandom(cx, cz);
  for (let j = 0; j < 13; j++) {
   const a = j * 2.4,
    d = Math.sqrt(rand()) * reach,
    x = cx + Math.cos(a) * d,
    z = cz + Math.sin(a) * d * 0.64,
    r = 0.4 + rand() * 0.69;
   if (!clear(x, z, r)) continue;
   const h = k.height(x, z),
    height = r * (0.75 + rand() * 0.6);
   if (Math.abs(h - k.height(x + 0.45, z)) > 1.3) continue;
   k.at([x, h, z], rand() * 6.28, () => {
    k.fine(local => {
     local.add(core, [0, height * 0.36, 0], j % 2 ? 0x354a21 : 0x415624, 'leaves', [r * 0.84, height * 0.68, r * 0.74]);
     for (let n = 0; n < 3; n++) {
      const angle = n * 2.1;
      local.add(
       spray,
       [Math.cos(angle) * 0.39 * r, height * (0.55 + rand() * 0.22), Math.sin(angle) * 0.32 * r],
       [0x607932, 0x4e6b2c, 0x768538, 0x49602a][(n + j) % 4],
       'leaves',
       [r * 0.65, height * 0.66, r * 0.63]
      );
     }
    });
   });
  }
  for (let j = 0; j < 28; j++) {
   const x = cx + (rand() - 0.5) * reach * 2,
    z = cz + (rand() - 0.5) * reach * 1.5;
   if (!clear(x, z, 0.2)) continue;
   k.fine(local =>
    local.at([x, k.height(x, z), z], rand() * 6.28, () => {
     local.add(blades, [0, 0, 0], j % 4 ? 0x718138 : 0x97884a, 'leaves', [1, 0.6 + rand() * 0.8, 1]);
    })
   );
  }
 }
}

export const place: Place = {
 limestone: true,
 grade(g) {
  // The network kerb carries this footway continuously between the junctions.
  g.surfaceAreaIds!.add(746995607).add(1148540618);
 },
 draw(k) {
  bridge(k);
  parking(k);
  // Flight 1148540618 descends east beside the pavement, turning out
  // at the bottom. Keep the steps behind the back edge of the walk.
  k.at([-340.45, 0, -101.91], Math.atan2(1.95, 6.4), () => {
   for (let j = 0; j < 12; j++) {
    const top = 33.48 - j * 0.15;
    k.box([0.25 + 0.52 * j, top - 0.97, 0], [0.52, 1.94, 1.45], 0xa69880);
   }
   k.box([6.59, 31.65, 0.18], [1.3, 0.34, 1.85], 0xafa48e);
   k.bar([0, 34.38, 0.67], [5.95, 32.65, 0.67], 0.034, iron);
   for (let i = 0; i <= 4; i++) k.post([i * 1.48, 33.89 - i * 0.43, 0.67], 0.028, 0.028, 1.02, iron, 6);
  });
  understorey(k);
  for (const [x, z, yaw] of [
   [-357, -113, 0.4],
   [-324, -115, 0.1],
   [-288, -128, -0.38],
   [-296, -143, 0.3]
  ])
   k.bench(x, k.height(x, z), z, yaw);
  // Additional trees at the edges of the surveyed crowns, clear of the walks.
  for (const [x, z, r] of [
   [-366, -109, 3.7],
   [-349, -131, 4.2],
   [-340, -112, 4.4],
   [-318, -125, 3.9],
   [-311, -135, 4.6],
   [-300, -119, 4.2],
   [-285, -125, 4.6],
   [-270, -112, 4.1],
   [-263, -121, 4.5],
   [-279, -157, 3.6],
   [-298, -155, 4.3],
   [-322, -140, 4.2]
  ])
   k.tree(x, z, r, 0.45);
 }
};
