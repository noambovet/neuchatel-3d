// Pair open pavement ends across short interruptions. Driveways and
// deliberate crossings are also reported, so these are inspection leads.
export function sidewalkJoins({attributes: a, instanceCount: n}) {
 const ends = new Map();
 for (let i = 0; i < n; i++)
  for (const prefix of ['start', 'end']) {
   const p = a[prefix + 'Point'],
    s = a[prefix + 'Shape'],
    q = a[prefix === 'start' ? 'endPoint' : 'startPoint'];
   const x = p.getX(i),
    z = p.getZ(i),
    y = p.getY(i) + s.getZ(i) * 0.001;
   const u = s.getX(i),
    v = s.getY(i),
    w = Math.hypot(u, v);
   if (w < 600) continue;
   const dx = x - q.getX(i),
    dz = z - q.getZ(i),
    d = Math.hypot(dx, dz);
   if (!d) continue;
   const key = [x, z, y].map(t => Math.round(1000 * t)).join(',');
   ends.set(key, ends.has(key) ? null : {x, z, y, i, dx: dx / d, dz: dz / d, u: u / w, v: v / w});
  }
 const open = [...ends.values()].filter(Boolean).sort((a, b) => a.x - b.x);
 const leads = [];
 for (let i = 0; i < open.length; i++) {
  const p = open[i];
  for (let j = i + 1; j < open.length; j++) {
   const q = open[j],
    x = q.x - p.x,
    z = q.z - p.z;
   if (x > 1.5) break;
   const gap = Math.hypot(x, z);
   if (
    gap < 0.05 ||
    gap > 1.5 ||
    p.i === q.i ||
    Math.abs(p.y - q.y) > 0.2 ||
    p.u * q.u + p.v * q.v < 0.9 ||
    p.dx * q.dx + p.dz * q.dz > -0.85
   )
    continue;
   if (x * p.dx + z * p.dz < gap * 0.8 || x * q.dx + z * q.dz > -gap * 0.8) continue;
   leads.push([p.x, p.z, q.x, q.z, gap, p.y].map(v => +v.toFixed(3)));
  }
 }
 return leads;
}
