import { useEffect, useRef } from 'react';

/**
 * Pure 3D Mathematical Projection Canvas
 * Projects depth-sorted 3D gold light motes and a slowly orbiting 3D golden
 * architectural wireframe lattice with smooth mouse-parallax camera rotation.
 */
export default function Royal3DCanvas({
  variant = 'hero', // 'hero' | 'subtle'
  className = '',
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let animationId = 0;
    let isVisible = true;

    const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth || window.innerWidth;
      height = parent.clientHeight || 500;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const onPointerMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mouse.targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      mouse.targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onVisibility = () => {
      isVisible = !document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibility);

    // 3D Floating Gold Dust Particles
    const particleCount = variant === 'hero' ? 68 : 34;
    const particles = Array.from({ length: particleCount }, () => ({
      x: (Math.random() - 0.5) * 1400,
      y: (Math.random() - 0.5) * 800,
      z: Math.random() * 900 + 100,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -(Math.random() * 0.45 + 0.12),
      vz: (Math.random() - 0.5) * 0.4,
      size: Math.random() * 2.4 + 1.1,
      twinkleOffset: Math.random() * Math.PI * 2,
    }));

    // 3D Architectural Octahedral / Star Lattice Vertices & Edges (Hero only)
    const phi = (1 + Math.sqrt(5)) / 2;
    const rawVerts = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
    ];
    const icosaScale = 185;
    const vertices = rawVerts.map(([x, y, z]) => ({
      x: x * icosaScale,
      y: y * icosaScale,
      z: z * icosaScale,
    }));

    // Connect adjacent vertices of icosahedron (edge distance ~ 2 * icosaScale)
    const edges = [];
    for (let i = 0; i < vertices.length; i++) {
      for (let j = i + 1; j < vertices.length; j++) {
        const dx = vertices[i].x - vertices[j].x;
        const dy = vertices[i].y - vertices[j].y;
        const dz = vertices[i].z - vertices[j].z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < icosaScale * 2.15) {
          edges.push([i, j]);
        }
      }
    }

    // Orbiting golden rings
    const ringPoints = Array.from({ length: 40 }, (_, idx) => {
      const a = (idx / 40) * Math.PI * 2;
      return { x: Math.cos(a) * 320, y: Math.sin(a) * 40, z: Math.sin(a) * 320 };
    });

    const project = (x, y, z, fov = 620) => {
      const depth = fov + z;
      if (depth <= 10) return null;
      const scale = fov / depth;
      return {
        x: width / 2 + x * scale,
        y: height / 2 + y * scale,
        scale,
        z,
      };
    };

    const rotate3D = (x, y, z, ax, ay) => {
      // Rotate Y
      const cosY = Math.cos(ay);
      const sinY = Math.sin(ay);
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;

      // Rotate X
      const cosX = Math.cos(ax);
      const sinX = Math.sin(ax);
      const y2 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;

      return { x: x1, y: y2, z: z2 };
    };

    let time = 0;
    const render = () => {
      animationId = requestAnimationFrame(render);
      if (!isVisible || width === 0 || height === 0) return;

      time += 0.008;
      mouse.x += (mouse.targetX - mouse.x) * 0.05;
      mouse.y += (mouse.targetY - mouse.y) * 0.05;

      ctx.clearRect(0, 0, width, height);

      // 1. Draw 3D rotating golden geometric wireframe in background (Hero mode)
      if (variant === 'hero') {
        const angleY = time * 0.38 + mouse.x * 0.45;
        const angleX = 0.35 + Math.sin(time * 0.3) * 0.15 + mouse.y * 0.35;

        const projectedVerts = vertices.map((v) => {
          const r = rotate3D(v.x, v.y, v.z, angleX, angleY);
          return project(r.x, r.y, r.z + 260, 680);
        });

        ctx.save();
        ctx.lineWidth = 1;
        edges.forEach(([a, b]) => {
          const pa = projectedVerts[a];
          const pb = projectedVerts[b];
          if (!pa || !pb) return;
          const avgScale = (pa.scale + pb.scale) * 0.5;
          const alpha = Math.max(0.05, Math.min(0.22, avgScale * 0.18));
          ctx.strokeStyle = `rgba(218, 178, 96, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();
        });

        // Glowing vertex nodes
        projectedVerts.forEach((p) => {
          if (!p) return;
          const alpha = Math.max(0.12, Math.min(0.45, p.scale * 0.35));
          ctx.fillStyle = `rgba(247, 224, 158, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(1.2, p.scale * 2.8), 0, Math.PI * 2);
          ctx.fill();
        });

        // Orbiting horizon ring
        ctx.beginPath();
        let started = false;
        ringPoints.forEach((pt) => {
          const r = rotate3D(pt.x, pt.y, pt.z, angleX * 0.6 + 0.25, -angleY * 0.7);
          const p = project(r.x, r.y, r.z + 280, 680);
          if (!p) return;
          if (!started) {
            ctx.moveTo(p.x, p.y);
            started = true;
          } else {
            ctx.lineTo(p.x, p.y);
          }
        });
        ctx.closePath();
        ctx.strokeStyle = 'rgba(197, 160, 89, 0.14)';
        ctx.stroke();
        ctx.restore();
      }

      // 2. Draw 3D Gold Bokeh Particles
      const camYaw = mouse.x * 0.18;
      const camPitch = mouse.y * 0.12;

      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.z += pt.vz;

        if (pt.y < -450) pt.y = 450;
        if (pt.x < -750) pt.x = 750;
        if (pt.x > 750) pt.x = -750;
        if (pt.z < 120) pt.z = 950;
        if (pt.z > 980) pt.z = 140;

        const r = rotate3D(pt.x, pt.y, pt.z - 400, camPitch, camYaw);
        const p = project(r.x, r.y, r.z + 400, 600);
        if (!p) continue;

        const twinkle = 0.55 + 0.45 * Math.sin(time * 2.6 + pt.twinkleOffset);
        const alpha = Math.min(0.75, p.scale * (variant === 'hero' ? 0.55 : 0.35) * twinkle);
        const radius = Math.max(0.8, pt.size * p.scale * 1.45);

        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius * 2.5);
        grad.addColorStop(0, `rgba(255, 236, 179, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.45, `rgba(197, 160, 89, ${(alpha * 0.55).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(197, 160, 89, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    animationId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [variant]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  );
}
