// Hume Tech School construction timelapse - controller for Babylon.js.
//
// The GLB already contains all animation as two AnimationGroups:
//   "Build"   - the 30 s construction timeline (this is what stops at freeze points)
//   "Ambient" - a 4 s loop (workers walking, crane swinging, lifts...) that runs forever
//
// Two ways to use this file:
//   1. You already load models yourself -> call createTimelapseController() with the
//      AnimationGroups your loader gave you.
//   2. Quick start -> call loadTimelapse(), which loads the GLB and does the rest.
//
// Written against the UMD build (global BABYLON). With npm packages, import
// SceneLoader / Observable from "@babylonjs/core", GLTFLoaderAnimationStartMode
// from "@babylonjs/loaders/glTF", and import "@babylonjs/loaders/glTF" once.
// createTimelapseController uses BABYLON.Observable when that global exists.
// Otherwise it uses a small local list, so the player script can call it
// without the UMD build.

function createStopList() {
  const ObservableCtor = globalThis.BABYLON?.Observable;
  if (typeof ObservableCtor === "function") {
    return new ObservableCtor();
  }
  const handlers = [];
  return {
    add(handler) { handlers.push(handler); },
    notifyObservers(value) { for (const handler of handlers) handler(value); },
    clear() { handlers.length = 0; },
  };
}

// Freeze points (same data as freeze_points.json). time is in seconds.
export const HTS_STOPS = [
  { index: 0, id: "start",       date: null,         label: "Start",                          time: 0 },
  { index: 1, id: "sod-turning", date: "2025-08-06", label: "Sod turning",                    time: 4.0 },
  { index: 2, id: "slab-frame",  date: "2025-09-22", label: "Slab & timber frame",            time: 8.6667 },
  { index: 3, id: "roof-walls",  date: "2025-11-05", label: "Roof on, walls framed",          time: 13.3333 },
  { index: 4, id: "enclosing",   date: "2025-12-04", label: "Enclosing",                      time: 17.3333 },
  { index: 5, id: "garden-in",   date: "2026-05-22", label: "Building done, garden going in", time: 22.0 },
  { index: 6, id: "almost",      date: "2026-07-14", label: "Almost there",                   time: 26.0 },
  { index: 7, id: "present",     date: null,         label: "Present",                        time: 30.0 },
];

/**
 * Attach freeze-point control to an already-loaded copy of the timelapse model.
 * @param {BABYLON.Scene} scene
 * @param {BABYLON.AnimationGroup[]} animationGroups  groups from your loader / instantiateModelsToScene
 * @param {object} [opts]
 * @param {Array}  [opts.stops=HTS_STOPS]            freeze points ({time} in seconds)
 * @param {number} [opts.frameRate=60]               Babylon's glTF loader uses 60 frames per second
 * @param {boolean}[opts.cullHidden=true]            disable parts while they're hidden (saves draw calls)
 */
export function createTimelapseController(scene, animationGroups, opts = {}) {
  const stopsIn = opts.stops ?? HTS_STOPS;
  const frameRate = opts.frameRate ?? 60;
  // The last live match is the model just loaded. An older clip can share the name
  // after its meshes have been removed.
  const targetIsLive = (target) => !!target && !(typeof target.isDisposed === "function" && target.isDisposed());
  const find = (token) => {
    const matches = animationGroups.filter((group) => {
      if (!group?.name || !group.name.includes(token)) return false;
      return (group.targetedAnimations || []).some((clip) => targetIsLive(clip?.target));
    });
    return matches[matches.length - 1];
  };
  const build = find("Build");
  const ambient = find("Ambient");
  if (!build) throw new Error('Timelapse: no "Build" animation group found');

  // Make sure nothing is auto-playing (the glTF loader starts the first group by default).
  for (const g of [build, ambient]) if (g && g.isStarted) g.stop(true);
  if (ambient) ambient.start(true);                     // loops forever

  // Parts appear/disappear by scaling to zero; the machines (which have moving child
  // parts) instead park 40 m underground. Disable anything hidden either way.
  const animated = [...new Set(build.targetedAnimations
    .filter((ta) => ta.animation.targetProperty === "scaling" || ta.animation.targetProperty === "position")
    .map((ta) => ta.target))];
  const partIsUsable = (n) => n && !(typeof n.isDisposed === "function" && n.isDisposed()) && n.scaling && n.position;
  const partShouldShow = (n) => {
    const s = n.scaling;
    return Math.abs(s.x) > 1e-4 && Math.abs(s.y) > 1e-4 && Math.abs(s.z) > 1e-4 && n.position.y > -20;
  };
  // Frame 0 turns unfinished parts off. A later goToFrame has to turn them
  // back on before it poses them, or a disabled parent keeps the building hidden.
  const wakeAnimatedParts = () => {
    for (const n of animated) {
      if (!partIsUsable(n)) continue;
      if (!n.isEnabled(false)) n.setEnabled(true);
    }
  };
  const syncVisibility = () => {
    for (const n of animated) {
      // The player removes the model before this script's cleanup runs.
      // Skip parts that are already gone so the per-frame check does not throw.
      if (!partIsUsable(n)) continue;
      const on = partShouldShow(n);
      if (n.isEnabled(false) !== on) n.setEnabled(on);
    }
  };
  // A part scaled to nothing keeps a zero-size box. Rebuild the box after a
  // jump so the camera does not cull a part that is now full size.
  const refreshShownParts = () => {
    for (const n of animated) {
      if (!partIsUsable(n) || !partShouldShow(n)) continue;
      if (typeof n.computeWorldMatrix === "function") n.computeWorldMatrix(true);
      if (typeof n.refreshBoundingInfo === "function") n.refreshBoundingInfo(true);
    }
  };
  const visObserver = opts.cullHidden === false ? null : scene.onAfterAnimationsObservable.add(syncVisibility);

  const stops = stopsIn.map((s) => ({ ...s, frame: Math.min(Math.round(s.time * frameRate), build.to) }));
  const onStop = createStopList();                       // fires when a freeze point is reached
  const onStateChange = createStopList();               // fires with "holding" | "playing" | "paused" | "complete"
  let index = 0;
  let busy = false;
  let paused = false;   // true while a segment is paused part-way (busy stays true)
  let silent = false;   // ignore end events caused by our own stop() calls

  const state = () => (busy ? (paused ? "paused" : "playing") : index >= stops.length - 1 ? "complete" : "holding");
  const emit = () => onStateChange.notifyObservers(state());

  const endObserver = build.onAnimationGroupEndObservable.add(() => {
    if (silent) return;
    busy = false;
    paused = false;
    onStop.notifyObservers(stops[index]);
    emit();
  });

  // A paused group still counts as "started", and start() is ignored on a started
  // group, so stop it (keeping its current pose) before starting a new segment.
  function halt() {
    if (!build.isStarted) return;
    silent = true;
    build.stop(true);
    silent = false;
  }

  // Play on to the next freeze point. Returns false if already playing or at the end.
  function next() {
    if (busy || index >= stops.length - 1) return false;
    busy = true;
    paused = false;
    halt();
    const from = stops[index].frame;
    index += 1;
    build.start(false, 1.0, from, stops[index].frame);
    emit();
    return true;
  }

  // Pause part-way through a segment. Ambient keeps looping. Returns false if not playing.
  function pause() {
    if (!busy || paused) return false;
    build.pause();
    paused = true;
    emit();
    return true;
  }

  // Continue a paused segment from the same frame. Returns false if not paused.
  function resume() {
    if (!busy || !paused) return false;
    build.play();
    paused = false;
    emit();
    return true;
  }

  // Stage units: 2 = holding at stop 2, 2.5 = halfway from stop 2 to stop 3.
  function progress() {
    if (!busy) return index;
    const a = stops[index - 1].frame;
    const b = stops[index].frame;
    const f = build.animatables.length ? build.animatables[0].masterFrame : a;
    if (b === a) return index;
    return index - 1 + Math.min(1, Math.max(0, (f - a) / (b - a)));
  }

  // Put the build back on a saved second and leave it paused.
  // A stage dot (holding or complete) parks on that stop.
  // A second between two stops parks inside that slice, so resume() can continue it.
  function restore(saved) {
    const rawIndex = Number(saved?.index);
    const savedIndex = Number.isFinite(rawIndex)
      ? Math.max(0, Math.min(stops.length - 1, Math.round(rawIndex)))
      : 0;
    const rawSeconds = Number(saved?.seconds);
    const seconds = Number.isFinite(rawSeconds) ? Math.max(0, rawSeconds) : 0;
    const savedState = saved?.state;

    if (savedState !== "playing" && savedState !== "paused") {
      jumpTo(savedIndex);
      syncVisibility();
      refreshShownParts();
      return;
    }

    const target = Math.max(1, Math.min(stops.length - 1, savedIndex));
    const from = stops[target - 1].frame;
    const to = stops[target].frame;
    let frame = Math.round(seconds * frameRate);
    if (frame < from) frame = from;
    if (frame > to) frame = to;
    if (to <= from || frame >= to) {
      jumpTo(frame >= to ? target : Math.max(0, target - 1));
      syncVisibility();
      refreshShownParts();
      return;
    }

    // Pose the whole Build clip first, the same way a stage jump does.
    // A short slice does not include the keys that turned earlier parts on.
    wakeAnimatedParts();
    halt();
    build.start(false, 1.0, 0, build.to);
    build.goToFrame(frame);
    build.pause();
    syncVisibility();

    // Start just this slice so Play stops at the next stage, then put the
    // pose back. Pause before the next frame so the slice does not rewind it.
    halt();
    build.start(false, 1.0, from, to);
    build.goToFrame(frame);
    build.pause();
    index = target;
    busy = true;
    paused = true;
    syncVisibility();
    refreshShownParts();
    emit();
    let shown = 0;
    for (const n of animated) {
      if (partIsUsable(n) && n.isEnabled(false)) shown += 1;
    }
    console.log(
      `[hts_timelapse.js]: [N/A] - [restore] - frame has a value of ${frame}, shown has a value of ${shown}, animated has a value of ${animated.length}.`
    ); //This is logged to debug a return visit and verify the building parts were turned back on.
  }

  // Jump straight to any freeze point (e.g. a station on the timeline).
  function jumpTo(i) {
    i = Math.max(0, Math.min(stops.length - 1, i));
    wakeAnimatedParts();
    halt();
    build.start(false, 1.0, 0, build.to);
    build.goToFrame(stops[i].frame);
    build.pause();
    index = i;
    busy = false;
    paused = false;
    onStop.notifyObservers(stops[index]);
    emit();
  }

  function dispose() {
    halt();
    if (ambient) ambient.stop(true);
    if (visObserver) scene.onAfterAnimationsObservable.remove(visObserver);
    build.onAnimationGroupEndObservable.remove(endObserver);
    onStop.clear();
    onStateChange.clear();
  }

  // The GLB's stored pose isn't the empty site, so always start from stop 0.
  jumpTo(0);
  syncVisibility();

  // Seconds along the build clip. This is the same clock a sequence should follow.
  // Right after start(), the group's frame can still read as 0 for a moment.
  // A value outside the current segment is treated as the segment start.
  function seconds() {
    if (!busy) {
      return stops[index].frame / frameRate;
    }
    const from = stops[Math.max(0, index - 1)].frame;
    const to = stops[index].frame;
    let frame = build.animatables.length ? build.animatables[0].masterFrame : from;
    if (frame < from || frame > to) {
      frame = from;
    }
    return frame / frameRate;
  }

  return {
    build, ambient, stops, onStop, onStateChange, next, pause, resume, jumpTo, restore, progress, seconds, dispose,
    get index() { return index; },
    get isPlaying() { return busy; },
    get isPaused() { return paused; },
    get state() { return state(); },
  };
}

/** Quick start: load the GLB and attach the controller. */
export async function loadTimelapse(scene, baseUrl = "./", file = "hume_tech_school_timelapse_draco.glb") {
  const plug = BABYLON.SceneLoader.OnPluginActivatedObservable.add((p) => {
    if (p.name === "gltf") p.animationStartMode = BABYLON.GLTFLoaderAnimationStartMode.NONE;
  });
  const res = await BABYLON.SceneLoader.ImportMeshAsync("", baseUrl, file, scene);
  BABYLON.SceneLoader.OnPluginActivatedObservable.remove(plug);
  const ctl = createTimelapseController(scene, res.animationGroups);
  return Object.assign(ctl, { root: res.meshes[0] });
}

/** Advance on the XR controller trigger (any controller). */
export function bindXRTrigger(xrHelper, timelapse) {
  xrHelper.input.onControllerAddedObservable.add((source) => {
    source.onMotionControllerInitObservable.add((mc) => {
      const trigger = mc.getComponentOfType("trigger");
      if (!trigger) return;
      trigger.onButtonStateChangedObservable.add((c) => {
        if (c.changes.pressed && c.pressed) timelapse.next();
      });
    });
  });
}
