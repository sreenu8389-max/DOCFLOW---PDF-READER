import React, { useEffect, useRef } from 'react';

export type EditorialWireframeVariant =
  | 'hero'
  | 'cube'
  | 'cone'
  | 'dodecahedron'
  | 'sphere';

interface EditorialWireframeCanvasProps {
  variant: EditorialWireframeVariant;
  className?: string;
}

type Vec3 = [number, number, number];
type Edge = [number, number];

interface MeshData {
  vertices: Vec3[];
  edges: Edge[];
}

function buildBoxMesh(w: number, h: number, d: number): MeshData {
  const hw = w / 2;
  const hh = h / 2;
  const hd = d / 2;
  const vertices: Vec3[] = [
    [-hw, -hh, -hd],
    [hw, -hh, -hd],
    [hw, hh, -hd],
    [-hw, hh, -hd],
    [-hw, -hh, hd],
    [hw, -hh, hd],
    [hw, hh, hd],
    [-hw, hh, hd],
  ];
  const edges: Edge[] = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
    [4, 5],
    [5, 6],
    [6, 7],
    [7, 4],
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
  ];
  return { vertices, edges };
}

function buildHeroPdfSheetMesh(): MeshData {
  const box = buildBoxMesh(1.5, 2.1, 0.08);
  const vertices: Vec3[] = [...box.vertices];
  const edges: Edge[] = [...box.edges];

  // Subtle editorial ruled lines across the front face of the PDF sheet
  const zFront = 0.045;
  const lineYs = [0.68, 0.42, 0.16, -0.1, -0.36, -0.62];
  lineYs.forEach((y, idx) => {
    const startIdx = vertices.length;
    const rightX = idx === 0 ? 0.35 : idx === lineYs.length - 1 ? 0.2 : 0.54;
    vertices.push([-0.54, y, zFront], [rightX, y, zFront]);
    edges.push([startIdx, startIdx + 1]);
  });

  // Top-right corner fold diagonal on front face
  const foldStart = vertices.length;
  vertices.push([0.36, 1.05, zFront], [0.75, 0.66, zFront]);
  edges.push([foldStart, foldStart + 1]);

  return { vertices, edges };
}

function buildRingMesh(innerR: number, outerR: number, segments: number): MeshData {
  const vertices: Vec3[] = [];
  const edges: Edge[] = [];
  for (let i = 0; i < segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    vertices.push([c * innerR, s * innerR, 0]);
    vertices.push([c * outerR, s * outerR, 0]);
  }
  for (let i = 0; i < segments; i++) {
    const next = (i + 1) % segments;
    const iIn = i * 2;
    const iOut = i * 2 + 1;
    const nIn = next * 2;
    const nOut = next * 2 + 1;
    edges.push([iIn, nIn], [iOut, nOut]);
    if (i % 2 === 0) {
      edges.push([iIn, iOut]);
    }
  }
  return { vertices, edges };
}

function buildConeMesh(radius: number, height: number, segments: number): MeshData {
  const vertices: Vec3[] = [[0, height / 2, 0]];
  const edges: Edge[] = [];
  const baseY = -height / 2;
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    vertices.push([Math.cos(a) * radius, baseY, Math.sin(a) * radius]);
  }
  for (let i = 0; i < segments; i++) {
    const curr = i + 1;
    const next = ((i + 1) % segments) + 1;
    edges.push([0, curr], [curr, next]);
  }
  return { vertices, edges };
}

function buildDodecahedronMesh(scale: number): MeshData {
  const phi = (1 + Math.sqrt(5)) / 2;
  const invPhi = 1 / phi;
  const raw: Vec3[] = [
    [-1, -1, -1],
    [-1, -1, 1],
    [-1, 1, -1],
    [-1, 1, 1],
    [1, -1, -1],
    [1, -1, 1],
    [1, 1, -1],
    [1, 1, 1],
    [0, -invPhi, -phi],
    [0, -invPhi, phi],
    [0, invPhi, -phi],
    [0, invPhi, phi],
    [-invPhi, -phi, 0],
    [-invPhi, phi, 0],
    [invPhi, -phi, 0],
    [invPhi, phi, 0],
    [-phi, 0, -invPhi],
    [phi, 0, -invPhi],
    [-phi, 0, invPhi],
    [phi, 0, invPhi],
  ];

  // Normalize radius and scale
  const normFactor = scale / Math.sqrt(3);
  const vertices: Vec3[] = raw.map(([x, y, z]) => [
    x * normFactor,
    y * normFactor,
    z * normFactor,
  ]);

  // Connect adjacent vertices (exact dodecahedron edge length = 2 / phi)
  const targetDist = (2 / phi) * normFactor;
  const tolerance = targetDist * 0.08;
  const edges: Edge[] = [];
  for (let i = 0; i < vertices.length; i++) {
    for (let j = i + 1; j < vertices.length; j++) {
      const dx = vertices[i][0] - vertices[j][0];
      const dy = vertices[i][1] - vertices[j][1];
      const dz = vertices[i][2] - vertices[j][2];
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (Math.abs(dist - targetDist) < tolerance) {
        edges.push([i, j]);
      }
    }
  }

  return { vertices, edges };
}

function buildSphereMesh(radius: number, lonSegments: number, latSegments: number): MeshData {
  const vertices: Vec3[] = [];
  const edges: Edge[] = [];

  for (let lat = 0; lat <= latSegments; lat++) {
    const theta = (lat / latSegments) * Math.PI;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);
    for (let lon = 0; lon < lonSegments; lon++) {
      const phi = (lon / lonSegments) * Math.PI * 2;
      vertices.push([
        radius * sinT * Math.cos(phi),
        radius * cosT,
        radius * sinT * Math.sin(phi),
      ]);
    }
  }

  for (let lat = 0; lat <= latSegments; lat++) {
    for (let lon = 0; lon < lonSegments; lon++) {
      const idx = lat * lonSegments + lon;
      const nextLon = lat * lonSegments + ((lon + 1) % lonSegments);
      if (lat > 0 && lat < latSegments) {
        edges.push([idx, nextLon]);
      }
      if (lat < latSegments) {
        const nextLat = (lat + 1) * lonSegments + lon;
        edges.push([idx, nextLat]);
      }
    }
  }

  return { vertices, edges };
}

const HERO_SHEET = buildHeroPdfSheetMesh();
const HERO_RING = buildRingMesh(0.86, 0.94, 32);
const CUBE_MESH = buildBoxMesh(1.32, 1.32, 1.32);
const CONE_MESH = buildConeMesh(0.88, 1.5, 7);
const DODECA_MESH = buildDodecahedronMesh(0.95);
const SPHERE_MESH = buildSphereMesh(0.92, 10, 6);

function rotatePoint(p: Vec3, rx: number, ry: number, rz: number): Vec3 {
  let [x, y, z] = p;

  // Rotate X
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const y1 = y * cx - z * sx;
  const z1 = y * sx + z * cx;
  y = y1;
  z = z1;

  // Rotate Y
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const x2 = x * cy + z * sy;
  const z2 = -x * sy + z * cy;
  x = x2;
  z = z2;

  // Rotate Z
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  const x3 = x * cz - y * sz;
  const y3 = x * sz + y * cz;
  x = x3;
  y = y3;

  return [x, y, z];
}

function drawMesh(
  ctx: CanvasRenderingContext2D,
  mesh: MeshData,
  rx: number,
  ry: number,
  rz: number,
  cx: number,
  cy: number,
  fov: number,
  cameraZ: number,
  strokeStyle: string,
  lineWidth: number,
): void {
  const projected: Array<[number, number]> = new Array(mesh.vertices.length);
  for (let i = 0; i < mesh.vertices.length; i++) {
    const [x, y, z] = rotatePoint(mesh.vertices[i], rx, ry, rz);
    const scale = fov / (cameraZ - z);
    projected[i] = [cx + x * scale, cy - y * scale];
  }

  ctx.beginPath();
  for (let i = 0; i < mesh.edges.length; i++) {
    const [a, b] = mesh.edges[i];
    const [ax, ay] = projected[a];
    const [bx, by] = projected[b];
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
  }
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

export const EditorialWireframeCanvas: React.FC<EditorialWireframeCanvasProps> = ({
  variant,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerTiltRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let isDark = document.documentElement.classList.contains('dark');
    let width = 120;
    let height = 120;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(canvas);

    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains('dark');
      if (prefersReducedMotion) renderFrame(0);
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    const startTime = performance.now();
    let rafId = 0;

    const renderFrame = (elapsedSec: number) => {
      ctx.clearRect(0, 0, width, height);

      const inkColor = isDark ? 'rgba(248, 250, 252, 0.88)' : 'rgba(15, 23, 42, 0.86)';
      const accentColor = isDark ? 'rgba(96, 165, 250, 0.92)' : 'rgba(29, 78, 216, 0.9)';
      const cx = width / 2;
      const cy = height / 2;
      const minDim = Math.min(width, height);

      if (variant === 'hero') {
        const tilt = pointerTiltRef.current;
        const fov = minDim * 1.48;
        const camZ = 4.55;
        const rx = 0.24 + Math.sin(elapsedSec * 0.6) * 0.08 + tilt.y * 0.28;
        const ry = elapsedSec * 0.42 + tilt.x * 0.4;
        const rz = -0.14;

        // Draw subtle crimson ring first, then editorial PDF sheet
        drawMesh(
          ctx,
          HERO_RING,
          Math.PI / 2.25 + Math.sin(elapsedSec * 0.45) * 0.08 + tilt.y * 0.18,
          elapsedSec * 0.22 + tilt.x * 0.2,
          elapsedSec * 0.52,
          cx,
          cy,
          fov,
          camZ,
          accentColor,
          1.15,
        );
        drawMesh(ctx, HERO_SHEET, rx, ry, rz, cx, cy, fov, camZ, inkColor, 1.25);
        return;
      }

      const fov = minDim * 1.55;
      const camZ = 3.5;

      if (variant === 'cube') {
        drawMesh(
          ctx,
          CUBE_MESH,
          0.35 + elapsedSec * 0.36,
          0.5 + elapsedSec * 0.55,
          0,
          cx,
          cy,
          fov,
          camZ,
          inkColor,
          1.15,
        );
      } else if (variant === 'cone') {
        drawMesh(
          ctx,
          CONE_MESH,
          0.25 + elapsedSec * 0.3,
          elapsedSec * 0.58,
          0.12,
          cx,
          cy,
          fov,
          camZ,
          accentColor,
          1.15,
        );
      } else if (variant === 'dodecahedron') {
        drawMesh(
          ctx,
          DODECA_MESH,
          0.3 + elapsedSec * 0.34,
          elapsedSec * 0.5,
          0.1,
          cx,
          cy,
          fov,
          camZ,
          inkColor,
          1.05,
        );
      } else {
        drawMesh(
          ctx,
          SPHERE_MESH,
          0.38 + elapsedSec * 0.28,
          elapsedSec * 0.46,
          0,
          cx,
          cy,
          fov,
          camZ,
          accentColor,
          1.0,
        );
      }
    };

    if (prefersReducedMotion) {
      renderFrame(0.8);
    } else {
      const tick = (now: number) => {
        renderFrame((now - startTime) / 1000);
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      themeObserver.disconnect();
    };
  }, [variant]);

  const handlePointerMove =
    variant === 'hero'
      ? (e: React.PointerEvent<HTMLCanvasElement>) => {
          const rect = e.currentTarget.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;
          pointerTiltRef.current = {
            x: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
            y: ((e.clientY - rect.top) / rect.height - 0.5) * 2,
          };
        }
      : undefined;

  const handlePointerLeave =
    variant === 'hero'
      ? () => {
          pointerTiltRef.current = { x: 0, y: 0 };
        }
      : undefined;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`block w-full h-full ${className}`}
    />
  );
};
