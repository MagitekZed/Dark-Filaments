# Dark Filaments — Visual Capability Scoping (code-only)

> What the game can draw with code alone: no custom art, only public libraries. Companion to [visual-design.md](visual-design.md), which says what it should look like. Written in May 2026 before the scenes were built; corrected on 2026-12-24 to what T1 to T5 have shown since.

**Version 0.5 · Last updated 2026-12-30**

## Changelog

- **0.5 (current)** — 2026-12-30: the trial of one thread shows that the web of T8 can be drawn (§6).
- **0.4** — 2026-12-29: T6 is built; the hardest picture still to come is the web of T8. The end is an ember that never reaches black (§3, §6).
- **0.3** — 2026-12-24: corrected after the rules review: what T1 to T5 already do, tier-ups as one camera move, one way for lines to appear, every phone shows the same things.
- **0.2** — **2026-05-21 renderer lock to WebGL2 (rules-guardian-vetted tech-stack revision).** §5 library-shortlist renderer caveat and §9 open-flag both updated from "recommended course at scaffold-start" to **RESOLVED**: WebGL2 is locked (standard Three.js GLSL via React Three Fiber, as `experiments/galaxy-spike/` already uses); WebGPU/TSL is reserved only for graphical needs that prove unbuildable in WebGL2; no dual-renderer or fallback path is maintained. Decision informed by the galaxy-spike experiment plus a Samsung S22 Ultra production-bundle device test. All logarithmic-depth-buffer content (`logarithmicDepthBuffer` in §7) kept verbatim — WebGL2-native engineering guidance. No capability claim or build-sketch changed.
- **0.1** — Initial code-only capability scoping. Converged opinion of `engineering-director` (technical feasibility + library landscape) and `creative-director` (aesthetic direction the constraint should drive us toward). Captured during a parallel scoping session while T4 numerical calibration ran on its own track.

---

## 1. Purpose

What is reachable, what is not, and with which tools, when everything is drawn by the game itself. For what a tier should look like, visual-design.md is right; for what can be drawn, this document is.

---

## 2. Aesthetic frame — the constraint is the language

The code-only constraint is not a compromise. For Dark Filaments specifically, procedural visualization is the *correct* visual language, and [visual-design.md](visual-design.md) §1 commits to it.

The thesis: **the bright things are crafted, the dark spaces are honest.** Every star rendered is something the engine chose to put there. Every gap between stars is mathematically real — not a missing texture, not an unrendered region of an asset, just space the simulation correctly leaves empty. That epistemological move maps directly onto the SD-2 load-bearing rule: *dark matter is inferred, not rendered.* Procedural visualization is the native medium for showing-by-implication. A screen-space gravitational-lensing shader has no halo asset hiding behind it; the distortion is the entire statement. A photographic-nebula approach would contradict the rule by rendering the un-renderable. Hubble heritage images are themselves processed — false-color, contrast-stretched, composited — they are already a procedural aesthetic with extra steps. The code-only approach simply removes the steps.

A second reason the constraint serves the design: long-burn pacing rewards a look the player can return to for two weeks without exhausting. Procedural scenes breathe and turn; the frame is never quite the same twice, while the named things in it stay what they are. Asset-driven scenes are static by construction. The universe under code-only is continuously dynamic by default, which is what the patient-universe rule (CD-5) needs the rendering layer to deliver.

---

## 3. What's confidently reachable (code-only)

- **Vast star fields and parametric spiral galaxies.** The three.js community galaxy-generator pattern (log-spiral angle + radial falloff + per-particle color ramp + additive blending, ~200 lines) gets a respectable spiral on day one. Add dust-lane noise subtraction along the arm phase, HDR-bright bulge under bloom, and the result is T5's galaxy.
- **Cosmic-web filaments.** `CatmullRomCurve3` between node positions, sampled into a point cloud with noise-jittered offset, additive-blended at low alpha. The Millennium-Simulation register reads correctly because the underlying mathematics is the same — points along filaments.
- **"Plausible" gravitational lensing.** Screen-space UV deflection: `uv += deflection · r̂ · m / r²` with a falloff radius. Reads as "mass is present" without rendering the mass. Honors SD-2.
- **Volumetric nebulae.** 3D simplex noise sampled in a fragment shader — billboarded sprites for cheap, fullscreen raymarched volume for hero shots. Color-temperature mapping from temperature field gives the Hubble-evocative register without claiming photographic accuracy.
- **A living star.** T1's sun has a churning surface, flares, rays and loops of plasma, all from shaders.
- **Bloom** in one permanent chain of the game's own (`scene/stage/SceneCompositor.tsx`). `@react-three/postprocessing` does not work with this version of React.
- **The slow fade at the end (visual-design.md §9).** One decay value on a timer. Stars go out in a fixed order, until one ember is left, the first sun, which loses half its light again and again for ten minutes and never reaches black. The last words stand beside it and stay. Nothing new appears — there is only less of what was already there.

---

## 4. What's NOT reachable (the honest hard list)

- **Photoreal *specific* named galaxies.** Procgen gets a spiral. It does not get *that* spiral. Real galaxies carry idiosyncratic dust structure that is painted, not generated.
- **Hubble-grade nebulae.** Evocative, not photographic. The Pillars of Creation are matte paintings of data; the code-only approach gets colored noise volumes that read as nebulae without claiming to be any one of them.
- **Real ray-traced gravitational lensing of a known background.** Plausible distortion reads correctly; a real Einstein-ring lensing of a specific background galaxy field would betray the trick to anyone who knows what one looks like.
- **Rigged props, matte paintings, normal-mapped meshes.** None of this without an artist.
- **10M+ particles on a phone.** Realistic budgets: ~100k-200k points at 60fps on a mid-tier phone shaded simply, ~500k at 30fps with constrained overdraw, ~1-2M on desktop. Every phone shows the same things, so a scene has to fit the phone from the start. If a phone is too slow, the picture becomes less sharp; no stars are left out.

---

## 5. Library shortlist (opinionated)

What the game uses:

- **`@react-three/fiber`** — Three.js scenes written as React components; plays cleanly with the Zustand state layer.
- **`@react-three/drei`** — only its free camera, for building scenes.
- **Raw `three`** for the hot inner loops: custom `BufferGeometry`, `ShaderMaterial`, instanced mesh attribute buffers.
- **Noise functions** stand in the game's own shader files. No library for them.
- **Nothing for post-processing:** the game has its own bloom chain, because `@react-three/postprocessing` does not work with React 19 and this version of React Three Fiber.

The renderer is **WebGL2**, and only that. It reaches nearly every phone, and nothing so far has needed more. WebGPU is kept for something that proves impossible without it.

---

## 6. The Big Pictures

Every tier is finished to the same standard before the next one begins, and T6 gets the most work. T1 to T6 are built; how they are made stands in the code (`game/src/scene/`). T6 still has to be tried on a real phone. What is known about the two hardest ones to come ([plan for T7 to T10](t7-to-t11-plan.md) §8):

### T8, the web

Tens of thousands of points that have to read as threads on a phone, vast voids between them that begin softly filled and turn black by what one buys, and dozens of threads that go dark in about a minute. The trial of one thread between two voids has shown that it can be drawn: 184,000 points that fell together by their own gravity, each on its own way, so that the light on a thread is truly what is missing beside it. How it is made, what it weighs and what T8 still needs: `game/src/trial/HOW.md`. Not solved yet are dozens of threads that snap within a minute, and only a real phone can say whether it is quick enough.

### The end

A single value from 0 to 1, driven by a timer; its times are in the plan, §5. Each star has a fixed place in the order in which they go out, the heavier ones first, and the galaxy's middle goes in seven steps. Bloom and brightness sink with it. The work is purely the *un-drawing* of what was already there.

---

## 7. Two Decisions That Came Out of This

### A named thing always looks the same

Every named thing is built from fixed seeds: the same stars in the same places for every player, on every device and at every visit. Only small movements in it are left to chance. Nobody could paint every named thing in the game by hand; a fixed seed gives each one a face of its own anyway. The sky of a tier is part of this.

### One camera move through one space

A tier-up is one calm camera move of nine seconds, not a blend of two pictures. Numbers on a graphics card cannot span the whole ladder in one coordinate system, so each tier has a scene at its own scale. The old scene has a real place, size and angle inside the new one, and both are drawn through the same camera. The player sees one space. How it is built: [engineering-plan-scaffold-v0.1.md](engineering-plan-scaffold-v0.1.md) §11.

---

## 8. Risk to surface — text and HUD vs. spectacle

[visual-design.md](visual-design.md) §7 (the narrator's text) and §11 (the progress line) describe surfaces that the player reads on every check-in. Typography, the wave of light in which a line appears, the dark glow behind it, the progress line that shrinks and makes room at a tier-up — these are where the narrator's voice lives. The 3D scene carries the awe; the typographic system carries the voice.

The practical risk: work on the scenes shows more quickly and pulls attention away from the text. Every tier is finished only when its lines and its screen are, too.

---

## 9. Pictures to keep nearby

Millennium Simulation and IllustrisTNG pictures of the cosmic web (the right register for T8 and T9). Iñigo Quilez and Shadertoy galaxies and nebulas. EVE Online star map for sparse blue-white abstraction at large scales; Bruno Simon-tier interactive WebGL polish for the *interaction* quality — click feedback, camera moves, the signal that this is craft rather than a toy.

---

*Companions: [visual-design.md](visual-design.md), [design-notes.md](design-notes.md), [CLAUDE.md](../CLAUDE.md).*
