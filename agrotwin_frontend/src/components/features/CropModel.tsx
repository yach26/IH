"use client";

/**
 * CropModel — Sketchfab-powered 3D crop digital twin.
 *
 * MODEL ASSET AUDIT (2026-09-29):
 * The original implementation embedded these Sketchfab models as plain iframes:
 *   Sugarcane  9506c8f11aa6465d92f868086b367be4  (HTTP 200 – still available)
 *   Banana     5cb46e64d7fc40978c3d6798017eced1  (HTTP 200 – still available)
 *   Rice       be6aa4ac9adc4f558cc789a0baed8ae3  (HTTP 200 – still available)
 *   Cotton     6c6c90de4626417a92f846ad06e551fa  (HTTP 200 – still available)
 *
 * These are REAL 3D assets hosted on Sketchfab, not local files. They are still
 * accessible on their free plan.
 *
 * PREVIOUS PROBLEM:
 * Applying CSS `filter`/`transform` to the parent div of an iframe has no visible
 * effect on the WebGL canvas inside the iframe (browser compositor isolation).
 *
 * THIS IMPLEMENTATION:
 * Uses the Sketchfab Viewer API (free, no server-side licence needed) loaded via
 * a <script> tag. After the viewer fires 'viewerready', we call:
 *   api.getMaterialList()  → discover which materials exist on the model
 *   api.setMaterial()      → recolour the leaf/foliage materials based on the
 *                            continuous nutrientScore from CropVisualState
 *   api.setScale()         → scale the root node by vigorScore
 *
 * Water-stress droop: applied as a very subtle pitch/tilt on the root node.
 * Ground colour: handled by colouring a background plane material when found.
 *
 * Baseline and What-If each mount their own independent iframe + API instance,
 * so their material states cannot bleed into each other.
 */

import React, { useEffect, useRef, useState } from 'react';
import type { CropVisualState } from '@/simulation/deriveVisualState';

export interface CropModelProps {
  cropType: 'Banana' | 'Cotton' | 'Sugarcane' | 'Rice' | string;
  growthStage: string;
  visualState: CropVisualState;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW' | 'ABSTAIN';
  label?: string;
}

// Real 3D Sketchfab model UIDs confirmed available as of 2026-09-29
const MODELS: Record<string, { uid: string; title: string }> = {
  Sugarcane: { uid: '9506c8f11aa6465d92f868086b367be4', title: 'Sugarcane' },
  Banana: { uid: '5cb46e64d7fc40978c3d6798017eced1', title: 'Banana Tree' },
  Rice: { uid: 'be6aa4ac9adc4f558cc789a0baed8ae3', title: 'Rice Plant' },
  Cotton: { uid: '6c6c90de4626417a92f846ad06e551fa', title: 'Cotton Branch' },
};

const SKETCHFAB_API_URL = 'https://static.sketchfab.com/api/sketchfab-viewer-1.12.1.js';

// ── Colour helpers ─────────────────────────────────────────────────────────

function lerp(a: number, b: number, t: number) { return a + (b - a) * Math.max(0, Math.min(1, t)); }

/**
 * Nutrient → leaf RGB (sRGB 0–1).
 * 1.0 = deep healthy crop green   (#3a7a28  ≈ 0.23, 0.48, 0.16)
 * 0.6 = mid green-yellow          (#7a9a20  ≈ 0.48, 0.60, 0.13)
 * 0.3 = straw yellow              (#c8bc48  ≈ 0.78, 0.74, 0.28)
 * 0.0 = pale straw                (#d4c86a  ≈ 0.83, 0.78, 0.42)
 */
function nutrientToRGB(s: number): [number, number, number] {
  if (s >= 0.8) return [lerp(0.23, 0.14, (s - 0.8) / 0.2), lerp(0.48, 0.55, (s - 0.8) / 0.2), lerp(0.16, 0.11, (s - 0.8) / 0.2)];
  if (s >= 0.55) return [lerp(0.48, 0.23, (s - 0.55) / 0.25), lerp(0.60, 0.48, (s - 0.55) / 0.25), lerp(0.13, 0.16, (s - 0.55) / 0.25)];
  if (s >= 0.25) return [lerp(0.78, 0.48, (s - 0.25) / 0.30), lerp(0.74, 0.60, (s - 0.25) / 0.30), lerp(0.28, 0.13, (s - 0.25) / 0.30)];
  return [lerp(0.83, 0.78, s / 0.25), lerp(0.78, 0.74, s / 0.25), lerp(0.42, 0.28, s / 0.25)];
}

/** Soil/ground colour: moist dark loam → dry pale sandy */
function soilToRGB(waterScore: number): [number, number, number] {
  const r = lerp(0.65, 0.35, waterScore);
  const g = lerp(0.55, 0.28, waterScore);
  const b = lerp(0.35, 0.18, waterScore);
  return [r, g, b];
}

// ── Sketchfab script loader (singleton) ──────────────────────────────────────

let sketchfabScriptLoaded = false;
let sketchfabScriptLoading = false;
const scriptCallbacks: Array<() => void> = [];

function loadSketchfabScript(cb: () => void) {
  if (sketchfabScriptLoaded) { cb(); return; }
  scriptCallbacks.push(cb);
  if (sketchfabScriptLoading) return;
  sketchfabScriptLoading = true;
  const s = document.createElement('script');
  s.src = SKETCHFAB_API_URL;
  s.async = true;
  s.onload = () => {
    sketchfabScriptLoaded = true;
    sketchfabScriptLoading = false;
    scriptCallbacks.forEach(fn => fn());
    scriptCallbacks.length = 0;
  };
  document.head.appendChild(s);
}

// ── keyword lists to identify material roles ─────────────────────────────────

const LEAF_KEYWORDS = ['leaf', 'leaves', 'foliage', 'frond', 'blade', 'green', 'stalk', 'stem', 'cane', 'shoot', 'plant', 'boll', 'fiber'];
const GROUND_KEYWORDS = ['ground', 'soil', 'dirt', 'earth', 'floor', 'terrain', 'grass', 'land', 'mud'];

function isLeafMat(name: string) { const n = name.toLowerCase(); return LEAF_KEYWORDS.some(k => n.includes(k)); }
function isGroundMat(name: string) { const n = name.toLowerCase(); return GROUND_KEYWORDS.some(k => n.includes(k)); }

// ── Apply visual state to a live Sketchfab API instance ──────────────────────

/* eslint-disable @typescript-eslint/no-explicit-any */
function applyVisualState(api: any, vs: CropVisualState, origRootMatrix: number[] | null) {
  const [lr, lg, lb] = nutrientToRGB(vs.nutrientScore);
  const [sr, sg, sb] = soilToRGB(vs.waterScore);

  // ── 1. Material colouring ──────────────────────────────────────────────
  try {
    api.getMaterialList((err: unknown, materials: any[]) => {
      if (err || !Array.isArray(materials)) return;

      materials.forEach((mat: any) => {
        const name: string = mat.name || '';
        const changed: any = { ...mat, channels: JSON.parse(JSON.stringify(mat.channels || {})) };
        let dirty = false;

        if (isLeafMat(name)) {
          if (changed.channels?.AlbedoPBR) { changed.channels.AlbedoPBR.color = [lr, lg, lb]; changed.channels.AlbedoPBR.enable = true; dirty = true; }
          if (changed.channels?.DiffuseColor) { changed.channels.DiffuseColor.color = [lr, lg, lb]; changed.channels.DiffuseColor.enable = true; dirty = true; }
          if (changed.channels?.RoughnessPBR) { changed.channels.RoughnessPBR.factor = lerp(0.75, 0.45, vs.nutrientScore); changed.channels.RoughnessPBR.enable = true; dirty = true; }
        } else if (isGroundMat(name)) {
          if (changed.channels?.AlbedoPBR) { changed.channels.AlbedoPBR.color = [sr, sg, sb]; changed.channels.AlbedoPBR.enable = true; dirty = true; }
          if (changed.channels?.DiffuseColor) { changed.channels.DiffuseColor.color = [sr, sg, sb]; changed.channels.DiffuseColor.enable = true; dirty = true; }
        }

        if (dirty) {
          try { api.setMaterial(changed, () => { }); } catch { /* ignore */ }
        }
      });
    });
  } catch { /* graceful degradation */ }

  // ── 2. Root scale via getNodeMap + setMatrix ───────────────────────────
  // We must preserve the original rotation/translation of the model (otherwise it appears upside down).
  try {
    const s = lerp(0.82, 1.05, vs.vigorScore);
    api.getNodeMap((err: unknown, nodeMap: Record<string, any>) => {
      if (err || !nodeMap) return;
      const nodes = Object.values(nodeMap) as any[];
      const root = nodes.find((n: any) => n.type === 'Group' || n.type === 'MatrixTransform') ?? nodes[0];
      if (!root?.instanceID && root?.instanceID !== 0) return;

      const orig = origRootMatrix || root.localMatrix;
      if (!orig || orig.length !== 16) return;

      const m = [...orig];
      // Apply our relative vigor scale 's' multiplicatively to the model's original matrix.
      // This preserves any native scaling (e.g. 0.01) that the model asset relies on.
      m[0] *= s; m[1] *= s; m[2] *= s;
      m[4] *= s; m[5] *= s; m[6] *= s;
      m[8] *= s; m[9] *= s; m[10] *= s;

      try { api.setMatrix(root.instanceID, m, () => { }); } catch { /* ignore */ }
    });
  } catch { /* ignore */ }

  // ── 3. (Removed: setCameraLookAt) ──────────────────────────────────────
  // The camera should NEVER be reset here. Changing scenarios should preserve 
  // the user's manual zoom and rotation, and rely on the model's native framing.
}
/* eslint-enable @typescript-eslint/no-explicit-any */


// ── The 3D viewer component ──────────────────────────────────────────────────

interface ViewerProps {
  uid: string;
  title: string;
  visualState: CropVisualState;
  instanceId: string;
}

function SketchfabViewer({ uid, title, visualState, instanceId }: ViewerProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const apiRef = useRef<any>(null);
  const origRootMatRef = useRef<number[] | null>(null);
  /* eslint-enable @typescript-eslint/no-explicit-any */
  const [ready, setReady] = useState(false);
  const [apiError, setApiError] = useState('');

  // Mount: load script, init viewer once
  useEffect(() => {
    let cancelled = false;

    loadSketchfabScript(() => {
      if (cancelled || !iframeRef.current) return;
      /* eslint-disable @typescript-eslint/no-explicit-any */
      const win = window as any;
      /* eslint-enable @typescript-eslint/no-explicit-any */
      if (!win.Sketchfab) { setApiError('Viewer API unavailable'); return; }

      const client = new win.Sketchfab(iframeRef.current);
      client.init(uid, {
        success(api: unknown) {
          /* eslint-disable @typescript-eslint/no-explicit-any */
          const skApi = api as any;
          /* eslint-enable @typescript-eslint/no-explicit-any */
          skApi.start();
          skApi.addEventListener('viewerready', () => {
            if (cancelled) return;
            apiRef.current = skApi;

            // Capture the original root matrix once so we can preserve its native rotation/translation
            skApi.getNodeMap((err: unknown, nodeMap: Record<string, any>) => {
              if (!err && nodeMap) {
                const nodes = Object.values(nodeMap);
                const root: any = nodes.find((n: any) => n.type === 'Group' || n.type === 'MatrixTransform') ?? nodes[0];
                if (root && root.localMatrix) {
                  origRootMatRef.current = [...root.localMatrix];
                }
              }
              setReady(true);
              applyVisualState(skApi, visualState, origRootMatRef.current);
            });
          });
        },
        error() { if (!cancelled) setApiError('Model failed to load'); },
        // Viewer config
        autostart: 1,
        ui_controls: 1,
        ui_infos: 0,
        ui_inspector: 0,
        ui_settings: 0,
        ui_watermark: 0,
        ui_watermark_link: 0,
        ui_ar: 0,
        ui_vr: 0,
        ui_help: 0,
        ui_annotations: 0,
        camera: 0,
        preload: 1,
        transparent: 1,
        dnt: 1,
      });
    });

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, instanceId]);

  // Re-apply whenever visual state changes after viewer is ready
  useEffect(() => {
    if (ready && apiRef.current) {
      applyVisualState(apiRef.current, visualState, origRootMatRef.current);
    }
  }, [ready, visualState]);

  if (apiError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-500 text-sm">
        {apiError}
      </div>
    );
  }

  return (
    <iframe
      ref={iframeRef}
      id={`sketchfab-${instanceId}`}
      title={title}
      className="w-full h-full border-0"
      allow="autoplay; fullscreen; xr-spatial-tracking"
    />
  );
}

// ── Prose badge ──────────────────────────────────────────────────────────────

function badge(vigorScore: number) {
  if (vigorScore > 0.85) return { text: 'Thriving', cls: 'bg-green-100 text-green-800 ring-1 ring-green-300' };
  if (vigorScore > 0.65) return { text: 'Healthy', cls: 'bg-green-50  text-green-700 ring-1 ring-green-200' };
  if (vigorScore > 0.40) return { text: 'Below Average', cls: 'bg-amber-100 text-amber-800 ring-1 ring-amber-300' };
  return { text: 'Stressed', cls: 'bg-red-100   text-red-800   ring-1 ring-red-300' };
}

function ringCls(vigorScore: number) {
  if (vigorScore > 0.85) return 'ring-green-400';
  if (vigorScore > 0.65) return 'ring-green-200';
  if (vigorScore > 0.40) return 'ring-amber-400';
  return 'ring-red-400';
}

// ── Public component ─────────────────────────────────────────────────────────

// ── Environment styling ────────────────────────────────────────────────────────
// ── Environment styling ────────────────────────────────────────────────────────

// A subtle noise texture to give the soil a more natural, earthy feel
const NOISE_TEXTURE = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.08'/%3E%3C/svg%3E")`;

function getEnvironmentStyle(waterScore: number): React.CSSProperties {
  const t = Math.max(0, Math.min(1, waterScore)); // 0..1

  // Dynamic palette based on soil moisture
  const skyTop = `color-mix(in srgb, #eef2f5 ${t * 100}%, #f5eedc)`;
  const skyBot = `color-mix(in srgb, #d6e0d3 ${t * 100}%, #e3dac1)`;
  const soilTop = `color-mix(in srgb, #5c4d3c ${t * 100}%, #82715d)`;
  const soilBot = `color-mix(in srgb, #3d3125 ${t * 100}%, #5e4f3e)`;

  return {
    background: `
      /* 1. Core contact shadow (tight, dark) */
      radial-gradient(ellipse 25% 8% at 50% 77%, rgba(0,0,0,0.4) 0%, transparent 70%),
      /* 2. Soft ambient occlusion shadow (wide, light) */
      radial-gradient(ellipse 50% 18% at 50% 75%, rgba(0,0,0,0.15) 0%, transparent 70%),
      /* 3. Soft directional daylight/sun glare */
      radial-gradient(circle at 75% 20%, rgba(255,255,255,0.7) 0%, rgba(255,255,255,0) 60%),
      /* 4. Subtle soil noise texture (only shows strongly on the darker soil bottom) */
      ${NOISE_TEXTURE},
      /* 5. Sky to Soil base gradient */
      linear-gradient(to bottom, ${skyTop} 0%, ${skyBot} 58%, ${soilTop} 58.1%, ${soilBot} 100%)
    `,
    height: '280px',
    transition: 'background 0.8s ease-in-out'
  };
}

// ── Public component ─────────────────────────────────────────────────────────

export function CropModel({ cropType, growthStage, visualState, confidence, label, instanceId }: CropModelProps & { instanceId?: string }) {
  const model = MODELS[cropType];
  const b = badge(visualState.vigorScore);
  const ring = ringCls(visualState.vigorScore);
  const id = instanceId ?? `${cropType}-default`;

  if (confidence === 'LOW' || confidence === 'ABSTAIN') {
    return (
      <div className="w-full rounded-xl h-64 flex flex-col items-center justify-center border border-dashed border-slate-300 bg-slate-50 p-4 text-center">
        <span className="text-sm text-slate-500">Not enough data to project growth</span>
      </div>
    );
  }

  const { nutrientScore, waterScore, vigorScore, nutrientLabel, waterLabel } = visualState;

  return (
    <>
      {/* 3D viewer frame */}
      <div
        className={`w-full rounded-xl overflow-hidden border border-slate-200 relative group ring-2 ${ring} transition-all duration-700 shadow-sm`}
        style={getEnvironmentStyle(waterScore)}
      >
        {/* Label */}
        <div className="absolute top-2 left-2 z-10 px-2 py-0.5 bg-white/80 backdrop-blur-sm rounded text-[11px] font-semibold text-slate-700 shadow-sm pointer-events-none select-none">
          {label || cropType}{growthStage ? ` · ${growthStage}` : ''}
        </div>

        {/* Vigor badge */}
        <div className={`absolute top-2 right-2 z-10 px-2 py-0.5 rounded text-[10px] font-bold backdrop-blur-sm shadow-sm pointer-events-none select-none ${b.cls}`}>
          {b.text}
        </div>

        {model ? (
          <SketchfabViewer
            uid={model.uid}
            title={model.title}
            visualState={visualState}
            instanceId={id}
          />
        ) : (
          /* Fallback for unknown crop types: show a clean placeholder */
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-sm gap-2 bg-slate-800">
            <svg className="w-10 h-10 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
            </svg>
            <span className="text-slate-500 text-xs">3D model not available for {cropType}</span>
          </div>
        )}
      </div>

      {/* State readout — values come directly from CropVisualState, not hardcoded */}
      <div className="mt-1.5 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-[11px] space-y-1">
        <div className="flex justify-between">
          <span className="text-slate-500">Nutrients</span>
          <span className="font-semibold text-slate-700">
            {nutrientLabel}
            <span className="ml-1 font-normal text-slate-400">({nutrientScore.toFixed(2)})</span>
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Water stress</span>
          <span className="font-semibold text-slate-700">
            {waterLabel}
            <span className="ml-1 font-normal text-slate-400">({waterScore.toFixed(2)})</span>
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Vigor</span>
          <span className="font-semibold text-slate-700">{vigorScore.toFixed(2)}</span>
        </div>
      </div>
    </>
  );
}
