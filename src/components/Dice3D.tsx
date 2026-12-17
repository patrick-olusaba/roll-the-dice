import { RefObject, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { DieThrow } from '../Utils/type';

interface Props { mouth: RefObject<HTMLElement>; throws: DieThrow[] | null; onImpact: (k: number) => void; onPuff: (x: number, y: number) => void }

const FULL_SIZE = 50, SMALL_SIZE = 46; // px (desktop / phone)
const ARCS = [{ h: 110, d: 0.5 }, { h: 38, d: 0.3 }, { h: 12, d: 0.18 }]; // bounce height (px) and duration (fraction of flight)
const sign = () => (Math.random() < 0.5 ? -1 : 1);
const rad = THREE.MathUtils.degToRad;

/** Pip cells (0-8 on a 3x3 grid) per face value. */
const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
/** Orientation that brings each value's face to +z (toward the camera). Box face order is +x -x +y -y +z -z. */
const FACE_VALUES = [3, 4, 2, 5, 1, 6];
const REST: Record<number, THREE.Quaternion> = {
  1: new THREE.Quaternion(),
  6: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI, 0)),
  3: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0)),
  4: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)),
  2: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)),
  5: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)),
};

/** Colour map (ivory face + glossy dimpled pips) and a bump map that makes the pips look pressed in. */
function pipTextures(value: number) {
  const S = 256, K = S / 128;
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const col = mk(), bump = mk();
  const g = col.getContext('2d')!, b = bump.getContext('2d')!;
  const face = g.createLinearGradient(0, 0, S, S); // soft light-to-shade across the face
  face.addColorStop(0, '#f1f0eb'); face.addColorStop(1, '#d9d7d1'); // satin off-white like the reference
  g.fillStyle = face; g.fillRect(0, 0, S, S);
  b.fillStyle = '#fff'; b.fillRect(0, 0, S, S);
  for (const i of PIPS[value]) {
    const x = (28 + (i % 3) * 36) * K, y = (28 + Math.floor(i / 3) * 36) * K, R = 16 * K;
    const rim = g.createRadialGradient(x, y, R * 0.9, x, y, R * 1.25); // soft shadow ring round the hole
    rim.addColorStop(0, 'rgba(0,0,0,0.35)'); rim.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rim; g.beginPath(); g.arc(x, y, R * 1.25, 0, Math.PI * 2); g.fill();
    const r = g.createRadialGradient(x - R * 0.3, y - R * 0.35, R * 0.05, x, y, R);
    r.addColorStop(0, '#2a2a2e'); r.addColorStop(0.4, '#0c0c0e'); r.addColorStop(1, '#000'); // flat matte black, no hot spot
    g.fillStyle = r; g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.fill();
    const d = b.createRadialGradient(x, y, 0, x, y, R * 1.15); // bowl: deep centre, rising rim
    d.addColorStop(0, '#000'); d.addColorStop(0.7, '#555'); d.addColorStop(1, '#fff');
    b.fillStyle = d; b.beginPath(); b.arc(x, y, R * 1.15, 0, Math.PI * 2); b.fill();
  }
  const colour = new THREE.CanvasTexture(col); colour.colorSpace = THREE.SRGBColorSpace; colour.anisotropy = 8;
  const bumpMap = new THREE.CanvasTexture(bump); bumpMap.anisotropy = 8;
  return { colour, bumpMap };
}

function shadowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(0,0,0,0.8)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/** One WebGL canvas for both dice: scripted bounce + decaying spin that resolves exactly onto the rolled face. */
export default function Dice3D({ mouth, throws, onImpact, onPuff }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const cb = useRef({ onImpact, onPuff, mouth });
  cb.current = { onImpact, onPuff, mouth };
  const api = useRef<{ run: (t: DieThrow[] | null) => void } | null>(null);

  useEffect(() => {
    const el = host.current!;
    let W = el.clientWidth, H = el.clientHeight;
    const SIZE = W < 480 ? SMALL_SIZE : FULL_SIZE;
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.max(3, window.devicePixelRatio));
    renderer.setSize(W, H);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.7;
    const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(-150, 250, 300); scene.add(sun);
    const camera = new THREE.OrthographicCamera(0, W, H, 0, -600, 600); // pixel units, y up

    const geo = new RoundedBoxGeometry(SIZE, SIZE, SIZE, 7, SIZE * 0.24); // soft, thick-rounded edges like the reference
    const mats = FACE_VALUES.map((v) => {
      const { colour, bumpMap } = pipTextures(v);
      return new THREE.MeshPhysicalMaterial({ map: colour, bumpMap, bumpScale: 4, roughness: 0.6, clearcoat: 0.1, clearcoatRoughness: 0.5 });
    });
    const shadowMap = shadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(SIZE * 1.1, SIZE * 0.4);

    const ro = new ResizeObserver(() => {
      W = el.clientWidth; H = el.clientHeight;
      if (!W || !H) return;
      renderer.setSize(W, H); camera.right = W; camera.top = H; camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    });
    ro.observe(el);

    let raf = 0;
    let dice: THREE.Object3D[] = [];
    const clear = () => {
      cancelAnimationFrame(raf);
      dice.forEach((o) => scene.remove(o)); dice = [];
      renderer.render(scene, camera);
    };

    api.current = {
      run(throws) {
        clear();
        if (!throws) return;
        const items = throws.map((d) => {
          const mesh = new THREE.Mesh(geo, mats);
          const shadow = new THREE.Mesh(shadowGeo, new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false }));
          shadow.position.z = -SIZE; mesh.visible = shadow.visible = false;
          scene.add(mesh, shadow); dice.push(mesh, shadow);
          return {
            d, mesh, shadow, hits: 0, started: false,
            sx: 0, sy: 0, tx: (W * d.x) / 100, ty: (H * d.y) / 100,
            spin: [sign() * 360 * (2 + Math.floor(Math.random() * 2)), sign() * 360 * (2 + Math.floor(Math.random() * 2)), sign() * 360],
          };
        });
        const t0 = performance.now();
        const frame = (now: number) => {
          let live = false;
          for (const it of items) {
            const t = (now - t0) / 1000 - it.d.delay;
            if (t < 0) { live = true; continue; }
            if (!it.started) { // spawn at the cup's mouth, wherever the tipping cup is right now
              it.started = true;
              const m = cb.current.mouth.current?.getBoundingClientRect(), h = el.getBoundingClientRect();
              it.sx = m ? m.left - h.left : W * 0.62; it.sy = m ? m.top - h.top : H * 0.56;
            }
            const u = Math.min(t / it.d.flight, 1);
            const e = 1 - Math.pow(1 - u, 2.2);
            const x = it.sx + (it.tx - it.sx) * e, y = it.sy + (it.ty - it.sy) * e;
            let z = 0, start = 0;
            ARCS.forEach((a, i) => {
              const end = start + a.d;
              if (u >= start && u < end) { const k = (u - start) / a.d; z = (i === 0 ? 34 * (1 - k) : 0) + 4 * a.h * k * (1 - k); }
              if (u >= end && it.hits === i) { it.hits++; cb.current.onImpact(1 / (i + 1)); cb.current.onPuff(x, y); }
              start = end;
            });
            const r = Math.pow(1 - u, 3), grow = Math.min(1, 0.5 + t * 2.5);
            const tilt = rad(3 + 41 * (1 - u) ** 2); // slight edge at rest, full 3D in the air
            const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, -tilt, 0))
              .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -rad(it.d.rot + it.spin[2] * r))))
              .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(it.spin[0] * r), rad(it.spin[1] * r), 0)))
              .multiply(REST[it.d.value]);
            it.mesh.quaternion.copy(q);
            it.mesh.position.set(x, H - (y - z), 0);
            it.mesh.scale.setScalar(grow * (1 + z / 300));
            it.shadow.position.set(x, H - (y + SIZE * 0.35), -SIZE);
            it.shadow.scale.setScalar(Math.max(0.5, 1 - z / 220));
            (it.shadow.material as THREE.MeshBasicMaterial).opacity = Math.max(0.15, 0.6 - z / 220);
            it.mesh.visible = it.shadow.visible = true;
            if (u < 1) live = true;
          }
          renderer.render(scene, camera);
          if (live) raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
      },
    };

    return () => {
      ro.disconnect(); cancelAnimationFrame(raf);
      geo.dispose(); shadowGeo.dispose(); shadowMap.dispose(); mats.forEach((m) => { m.map?.dispose(); m.bumpMap?.dispose(); m.dispose(); });
      pmrem.dispose(); renderer.dispose(); renderer.domElement.remove(); api.current = null;
    };
  }, []);

  useEffect(() => { api.current?.run(throws); }, [throws]);

  return <div ref={host} className="dice-gl" />;
}
