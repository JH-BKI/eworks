/**
 * Hume Tech School construction timeline.
 * This scene only. The panel matches plans/timeline-ui.
 * Progress comes from the timelapse controller, not a timer.
 * Leaving the scene remembers the build second until the page is closed.
 * Coming back parks on that second. Play continues from there.
 *
 * This file must not import from src/. It talks to the player through the host API.
 */

import { createTimelapseController } from './hts_timelapse.js';

const HOST_KEY = '__XRS_EXPERIENCE_HOST__';
const SCENE_ID = 'scene-timelapse';
/**
 * Timelapse arrows name a scene group before the existing navigation opens the next scene.
 * The bar shows on that next scene only when the group exists and the scene is in it.
 */
const SCENE_GROUP_BY_HOTSPOT = {
    'hotspot-tl-vip-visits': 'vip-visit',
    'hotspot-tl-foundations': 'foundations',
    'hotspot-tl-roof': 'we-have-a-roof',
    'hotspot-tl-enclosing': 'enclosing',
    'hotspot-tl-solar-garden': 'solar-garden',
    'hotspot-tl-almost-there': 'almost-there',
    'hotspot-tl-present-day': 'present-day'
};
const MODEL_ID = 'hts-timelapse';
const SHOVEL_GROUP_PREFIX = 'shovel_gold_';
const SHOVEL_ROOT_NAME = 'model3d_shovel_gold';
const STOPS_URL = './assets/experiences/hts-historical-tour/scripts/freeze_points.json';
const SEQUENCE_FILE = 'scene-timelapse-sequence.json';
const DATE_MODEL_IDS = [
    'date_2025_08',
    'date_2025_09',
    'date_2025_11',
    'date_2025_12',
    'date_2026_05',
    'date_2026_07',
    'date_now'
];
/** Babylon BILLBOARDMODE_ALL. The wrapper turns on every axis so the letters stay square to the camera. */
const BILLBOARD_ALL = 7;
const ROOT_ID = 'hts-timelapse-timeline';
const LAST_INDEX = 7;

/** Display copy from the timeline spec. Frames still come from freeze_points.json. */
const STATIONS = [
    { label: 'Breaking Ground', date: 'Empty site', icon: 'start' },
    { label: 'VIP visits', date: '6 Aug \u201925', icon: 'sod-turning' },
    { label: 'Foundations', date: '22 Sep \u201925', icon: 'slab-frame' },
    { label: 'We have a roof', date: '5 Nov \u201925', icon: 'roof-on' },
    { label: 'Enclosing', date: '4 Dec \u201925', icon: 'enclosing' },
    { label: 'Solar & garden', date: '22 May \u201926', icon: 'garden-in' },
    { label: 'Almost there', date: '14 Jul \u201926', icon: 'almost' },
    { label: 'Present day', date: 'Finished', icon: 'present' }
];

const ICON = {
    start: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    'sod-turning': '<path d="M15.5 3.5l5 5"/><path d="M18 6l-7 7"/><path d="M11 13l-1.6-1.6-5 5a2.6 2.6 0 0 0 3.7 3.7l5-5z"/>',
    'slab-frame': '<path d="M7 21V3"/><path d="M3 7h18"/><path d="M7 3l14 4"/><path d="M7 3L3 7"/><path d="M3 7v2.5h2.5V7"/><path d="M17 7v5"/><path d="M17 12a1.6 1.6 0 1 1-1.6 1.6"/><path d="M4 21h6"/>',
    'roof-on': '<path d="M3.5 11.5L12 4l8.5 7.5"/><path d="M6 10v10h12V10"/><path d="M10 20v-5h4v5"/>',
    enclosing: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M12 4v16"/><path d="M4 12h16"/>',
    'garden-in': '<path d="M7 15h10l-1.5 6h-7z"/><path d="M12 15V9"/><path d="M12 11.5C8.7 11.5 7 9.6 7 6.5c3.2 0 5 1.9 5 5z"/><path d="M12 9.5c0-3.1 1.8-5 5-5 0 3.1-1.7 5-5 5z"/>',
    almost: '<circle cx="8" cy="9" r="4"/><path d="M8 13v8"/><circle cx="16.5" cy="10.5" r="3.5"/><path d="M16.5 14v7"/><path d="M3 21h18"/>',
    present: '<path d="M3 21h18"/><path d="M5 21V11"/><path d="M19 21V11"/><path d="M3 11l9-6.5 9 6.5"/><path d="M10 21v-4.5h4V21"/><path d="M8.5 14h0.01"/><path d="M15.5 14h0.01"/><circle cx="12" cy="10.5" r="1.6"/>',
    play: '<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="{c}" stroke="none"/>',
    pause: '<rect x="6.5" y="5" width="4" height="14" rx="1" fill="{c}" stroke="none"/><rect x="13.5" y="5" width="4" height="14" rx="1" fill="{c}" stroke="none"/>',
    replay: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4.8h-4.8"/>'
};

const COLOUR = {
    panel: '#2B2D30',
    text: '#F4F2EE',
    sub: '#B9B7B2',
    muted: '#8D8B87',
    red: '#B3242B',
    redText: '#E8676C',
    onRed: '#FFFFFF',
    currentFill: '#3A2224',
    pendingRing: '#5A5C61'
};

/** @type {ReturnType<typeof createTimelapseController> | null} */
let timelapse = null;
/** @type {import('@babylonjs/core').Scene | null} */
let boundScene = null;
/** @type {HTMLElement | null} */
let rootEl = null;
/** @type {HTMLButtonElement | null} */
let playButton = null;
/** @type {HTMLElement | null} */
let tagEl = null;
/** @type {HTMLElement | null} */
let iconEl = null;
/** @type {HTMLElement | null} */
let nameEl = null;
/** @type {HTMLElement | null} */
let dateEl = null;
/** @type {HTMLElement | null} */
let pctEl = null;
/** @type {HTMLElement | null} */
let trackEl = null;
/** @type {HTMLElement | null} */
let fillEl = null;
/** @type {HTMLElement | null} */
let rowEl = null;
/** @type {ResizeObserver | null} */
let resizeObserver = null;
/** @type {object | null} */
let frameObserver = null;
/** @type {((event: Event) => void) | null} */
let onSceneSwitchStart = null;
/** @type {string | null} */
let sceneSwitchEventName = null;
let lineLength = 0;
let released = true;
let sequenceReady = false;
/** @type {ReturnType<typeof getHost> | null} */
let hostApi = null;
/**
 * Build place kept while this page stays open.
 * Cleared only by a refresh, which loads this file again.
 * @type {{ seconds: number, index: number, state: string } | null}
 */
let placeBookmark = null;

/**
 * Walk up from a picked mesh to the hotspot container.
 * @param {import('@babylonjs/core').Node | null | undefined} node
 * @returns {string}
 */
function hotspotIdFromNode(node) {
    let current = node;
    while (current) {
        const hotspotId = current.metadata?.hotspotId;
        if (typeof hotspotId === 'string' && hotspotId) {
            return hotspotId;
        }
        current = current.parent;
    }
    return '';
}

/**
 * Add a click on each mapped arrow. The arrow's own click still changes the scene.
 * This one runs in the same click, while the loading curtain is coming in, and names the group.
 * @param {import('@babylonjs/core').Scene} scene
 * @param {ReturnType<typeof getHost>} host
 */
function bindHotspotSceneGroups(scene, host) {
    const ActionManager = host.ActionManager;
    const ExecuteCodeAction = host.ExecuteCodeAction;
    if (
        typeof ActionManager !== 'function' ||
        typeof ExecuteCodeAction !== 'function' ||
        typeof host.dispatchAppEvent !== 'function' ||
        typeof host.EVENTS?.SCENE_GROUPS_CONTROL !== 'string'
    ) {
        console.warn(
            '[hts-historical-tour-timelapse.js]: [N/A] - [bindHotspotSceneGroups] - host scene-group click helpers are missing.'
        ); //This is logged when the timelapse script cannot name a scene group from an arrow click.
        return;
    }

    let boundMeshCount = 0;
    for (const mesh of scene.meshes) {
        if (!mesh.actionManager) {
            continue;
        }
        const hotspotId = hotspotIdFromNode(mesh);
        const groupId = SCENE_GROUP_BY_HOTSPOT[hotspotId];
        if (!groupId) {
            continue;
        }
        mesh.actionManager.registerAction(
            new ExecuteCodeAction(ActionManager.OnPickTrigger, () => {
                host.dispatchAppEvent(host.EVENTS.SCENE_GROUPS_CONTROL, { groupId });
                console.log(
                    `[hts-historical-tour-timelapse.js]: [N/A] - [bindHotspotSceneGroups] - hotspotId has a value of ${hotspotId}, groupId has a value of ${groupId}.`
                ); //This is logged when a timelapse arrow names the scene group for the scene it is about to open.
            })
        );
        boundMeshCount += 1;
    }

    console.log(
        `[hts-historical-tour-timelapse.js]: [N/A] - [bindHotspotSceneGroups] - boundMeshCount has a value of ${boundMeshCount}.`
    ); //This is logged to debug arrow setup and verify each mapped hotspot received a scene-group click.
}

/**
 * @returns {{
 *   getPlayerUiRoot: () => HTMLElement,
 *   playNamedSequence: (options: object) => Promise<{ ok: boolean }>,
 *   pauseActiveSequence: () => boolean,
 *   resumeActiveSequence: () => boolean,
 *   seekActiveSequence: (atSeconds: number, options?: { play?: boolean }) => boolean,
 *   disposeActiveSequence: () => void,
 *   EVENTS: { SCENE_SWITCH_START: string }
 * }}
 */
function getHost() {
    const host = globalThis[HOST_KEY];
    if (
        !host ||
        typeof host.getPlayerUiRoot !== 'function' ||
        typeof host.playNamedSequence !== 'function' ||
        typeof host.pauseActiveSequence !== 'function' ||
        typeof host.resumeActiveSequence !== 'function' ||
        typeof host.seekActiveSequence !== 'function' ||
        typeof host.disposeActiveSequence !== 'function' ||
        typeof host.EVENTS?.SCENE_SWITCH_START !== 'string'
    ) {
        throw new Error(
            'Experience host API is missing sequence play, pause, resume, or seek. Is installExperienceHostApi() running?'
        );
    }
    return host;
}

/**
 * Park or play the sequence at the build clip's current second.
 * @param {boolean} play
 */
function syncSequence(play) {
    if (!sequenceReady || !hostApi || !timelapse) {
        return;
    }
    const atSeconds = timelapse.seconds();
    hostApi.seekActiveSequence(atSeconds, { play });
    console.log(
        `[hts-historical-tour-timelapse.js]: [N/A] - [syncSequence] - atSeconds has a value of ${atSeconds}, play has a value of ${play}.`
    ); //This is logged to debug the shared clock and verify the sequence jumped to the build's current second.
}

/**
 * Sit the panel's bottom edge on the same line as the help and fullscreen buttons.
 */
function alignTimelineToHud() {
    if (!rootEl) {
        return;
    }
    const buttons = [...document.querySelectorAll('#uiContainer-footer .btn')].filter((button) => {
        const rect = button.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
    });
    if (buttons.length === 0) {
        return;
    }
    const anchorBottom = Math.max(...buttons.map((button) => button.getBoundingClientRect().bottom));
    const panel = rootEl.querySelector('.hts-tl__panel') || rootEl;
    rootEl.style.bottom = '0px';
    const shiftDown = anchorBottom - panel.getBoundingClientRect().bottom;
    rootEl.style.bottom = `${-shiftDown}px`;
    console.log(
        `[hts-historical-tour-timelapse.js]: [N/A] - [alignTimelineToHud] - shiftDown has a value of ${shiftDown}.`
    ); //This is logged to debug the timeline baseline and verify it matches the footer buttons.
}

/**
 * @param {string} name
 * @returns {string}
 */
function iconSvg(name) {
    const markup = (ICON[name] || '').replaceAll('{c}', 'currentColor');
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${markup}</svg>`;
}

/**
 * A previous visit leaves its Build clip in the scene after the model is removed.
 * Those clips still carry the timelapse name, but their meshes are gone.
 * @param {{ targetedAnimations?: Array<{ target?: { isDisposed?: () => boolean } }> }} group
 * @returns {boolean}
 */
function groupHasLiveTarget(group) {
    const clips = group?.targetedAnimations || [];
    return clips.some((clip) => {
        const target = clip?.target;
        if (!target) {
            return false;
        }
        return !(typeof target.isDisposed === 'function' && target.isDisposed());
    });
}

/**
 * @param {{ animationGroups?: Array<{ name?: string, dispose?: () => void }> }} scene
 * @returns {Array<{ name?: string }>}
 */
function findTimelapseGroups(scene) {
    const prefix = `${MODEL_ID}_`;
    const named = (scene.animationGroups || []).filter((group) =>
        typeof group?.name === 'string' && group.name.startsWith(prefix)
    );
    const live = [];
    let dropped = 0;
    for (const group of named) {
        if (groupHasLiveTarget(group)) {
            live.push(group);
            continue;
        }
        dropped += 1;
        if (typeof group.dispose === 'function') {
            group.dispose();
        }
    }
    console.log(
        `[hts-historical-tour-timelapse.js]: [N/A] - [findTimelapseGroups] - groupNames has a value of ${live.map((group) => group.name).join(', ') || 'none'}, dropped has a value of ${dropped}.`
    ); //This is logged to debug which cloned animation groups belong to the model that is on screen now.
    return live;
}

/**
 * @returns {Promise<{ stops: Array<{ time: number }>, frameRate: number }>}
 */
async function loadFreezePoints() {
    const response = await fetch(STOPS_URL);
    if (!response.ok) {
        throw new Error(`Freeze points could not be loaded from ${STOPS_URL} (HTTP ${response.status}).`);
    }
    const data = await response.json();
    const stops = Array.isArray(data?.stops) ? data.stops : [];
    if (stops.length < 2) {
        throw new Error(`Freeze points at ${STOPS_URL} need at least a start and an end.`);
    }
    const frameRate = typeof data.babylonFrameRate === 'number' ? data.babylonFrameRate : 60;
    console.log(
        `[hts-historical-tour-timelapse.js]: [N/A] - [loadFreezePoints] - stopCount has a value of ${stops.length}, frameRate has a value of ${frameRate}.`
    ); //This is logged to debug the freeze-point file and verify the stop list loaded.
    return { stops, frameRate };
}

/**
 * Place the track so it runs through the centre of the first and last circles.
 * @returns {number}
 */
function layoutLine() {
    if (!rowEl || !trackEl || !fillEl) {
        return 0;
    }
    const first = rowEl.children[0];
    const last = rowEl.children[LAST_INDEX];
    const firstDot = first?.querySelector('.hts-tl__dot');
    const lastDot = last?.querySelector('.hts-tl__dot');
    if (!first || !last || !firstDot || !lastDot) {
        return 0;
    }
    const start = first.offsetLeft + firstDot.offsetLeft + firstDot.offsetWidth / 2;
    const end = last.offsetLeft + lastDot.offsetLeft + lastDot.offsetWidth / 2;
    const centerY = firstDot.offsetTop + firstDot.offsetHeight / 2 - 3;
    trackEl.style.top = `${centerY}px`;
    trackEl.style.left = `${start}px`;
    fillEl.style.top = `${centerY}px`;
    fillEl.style.left = `${start}px`;
    lineLength = Math.max(0, end - start);
    trackEl.style.width = `${lineLength}px`;
    return lineLength;
}

/**
 * Fill width and percent only. Called every frame while the build is playing.
 */
function paintProgress() {
    if (!timelapse || !fillEl || !pctEl) {
        return;
    }
    const progress = timelapse.progress();
    fillEl.style.width = `${(lineLength * progress) / LAST_INDEX}px`;
    pctEl.textContent = String(Math.round((progress / LAST_INDEX) * 100));
}

/**
 * Header, stations, and the play button. Called when the controller state changes.
 */
function paintAll() {
    if (!timelapse || !rowEl || !playButton || !tagEl || !iconEl || !nameEl || !dateEl) {
        return;
    }
    layoutLine();
    const progress = timelapse.progress();
    const state = timelapse.state;
    const holding = state === 'holding' || state === 'complete';
    // While a slice is running or paused, index is the stop being built toward.
    // ceil(progress) is still 0 on the first frame, which would name the stop we just left.
    const shownIndex = state === 'playing' || state === 'paused' ? timelapse.index : Math.round(progress);
    const station = STATIONS[shownIndex] || STATIONS[0];

    rowEl.querySelectorAll('.hts-tl__station').forEach((button, index) => {
        const current = holding && Math.abs(index - progress) < 1e-6;
        const done = index <= progress + 1e-6 && !current;
        const dot = button.querySelector('.hts-tl__dot');
        const label = button.querySelector('.hts-tl__label');
        const sub = button.querySelector('.hts-tl__sub');
        if (!dot || !label || !sub) {
            return;
        }
        dot.style.background = current ? COLOUR.currentFill : done ? COLOUR.red : COLOUR.panel;
        dot.style.border = current
            ? `2px solid ${COLOUR.red}`
            : done
                ? `1px solid ${COLOUR.red}`
                : `1px solid ${COLOUR.pendingRing}`;
        dot.style.boxShadow = current ? `0 0 0 4px ${COLOUR.panel}, 0 0 0 5.5px ${COLOUR.red}` : 'none';
        dot.style.color = current ? COLOUR.redText : done ? COLOUR.onRed : COLOUR.muted;
        label.style.color = current ? COLOUR.text : done ? COLOUR.sub : COLOUR.muted;
        label.style.fontWeight = current ? '500' : '400';
        sub.style.color = current ? COLOUR.redText : COLOUR.muted;
    });

    if (holding && shownIndex === LAST_INDEX) {
        tagEl.textContent = 'Complete';
    } else if (holding) {
        tagEl.textContent = `Stage ${shownIndex} of ${LAST_INDEX} \u00b7 paused`;
    } else if (state === 'playing') {
        tagEl.textContent = `Building towards stage ${shownIndex} of ${LAST_INDEX}\u2026`;
    } else {
        tagEl.textContent = `Paused on the way to stage ${shownIndex} of ${LAST_INDEX}`;
    }

    iconEl.innerHTML = iconSvg(station.icon);
    nameEl.textContent = station.label;
    dateEl.textContent = station.date;

    const atEnd = holding && shownIndex === LAST_INDEX;
    const glyph = state === 'playing' ? 'pause' : atEnd ? 'replay' : 'play';
    playButton.innerHTML = iconSvg(glyph);
    playButton.setAttribute(
        'aria-label',
        state === 'playing' ? 'Pause' : atEnd ? 'Replay from start' : 'Play to next stage'
    );
    paintProgress();
    console.log(
        `[hts-historical-tour-timelapse.js]: [N/A] - [paintAll] - state has a value of ${state}, shownIndex has a value of ${shownIndex}, progress has a value of ${progress}.`
    ); //This is logged to debug a timeline redraw and verify the header matches the controller.
}

function onPlayClick() {
    if (!timelapse) {
        return;
    }
    const state = timelapse.state;
    if (state === 'playing') {
        timelapse.pause();
        syncSequence(false);
    } else if (state === 'paused') {
        timelapse.resume();
        syncSequence(true);
    } else if (state === 'complete') {
        timelapse.jumpTo(0);
    } else {
        timelapse.next();
        syncSequence(true);
    }
    console.log(
        `[hts-historical-tour-timelapse.js]: [N/A] - [onPlayClick] - stateBefore has a value of ${state}, stateAfter has a value of ${timelapse.state}.`
    ); //This is logged to debug the play button and verify it called the matching controller action.
}

/**
 * @param {number} index
 */
function onStationClick(index) {
    if (!timelapse) {
        return;
    }
    timelapse.jumpTo(index);
    console.log(
        `[hts-historical-tour-timelapse.js]: [N/A] - [onStationClick] - index has a value of ${index}, state has a value of ${timelapse.state}.`
    ); //This is logged to debug a station click and verify the build jumped to that freeze point.
}

/**
 * @param {() => HTMLElement} getPlayerUiRoot
 */
function mountTimeline(getPlayerUiRoot) {
    const existing = document.getElementById(ROOT_ID);
    if (existing) {
        existing.remove();
    }

    const root = document.createElement('div');
    root.id = ROOT_ID;
    root.className = 'hts-tl';

    const panel = document.createElement('div');
    panel.className = 'hts-tl__panel';

    const head = document.createElement('div');
    head.className = 'hts-tl__head';

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'hts-tl__play';
    button.addEventListener('click', onPlayClick);

    const status = document.createElement('div');
    status.className = 'hts-tl__status';
    status.setAttribute('aria-live', 'polite');

    const tag = document.createElement('div');
    tag.className = 'hts-tl__tag';

    const title = document.createElement('div');
    title.className = 'hts-tl__title';

    const icon = document.createElement('span');
    const name = document.createElement('span');
    name.className = 'hts-tl__name';
    const date = document.createElement('span');
    date.className = 'hts-tl__date';
    title.append(icon, name, date);
    status.append(tag, title);

    const pct = document.createElement('div');
    pct.className = 'hts-tl__pct';
    const pctNumber = document.createElement('b');
    const pctValue = document.createElement('span');
    pctValue.style.fontSize = '24px';
    pctValue.style.color = COLOUR.text;
    pctValue.textContent = '0';
    const pctSign = document.createElement('span');
    pctSign.textContent = '%';
    pctNumber.append(pctValue, pctSign);
    const pctCaption = document.createElement('div');
    pctCaption.textContent = 'built';
    pct.append(pctNumber, pctCaption);

    head.append(button, status, pct);

    const rule = document.createElement('div');
    rule.className = 'hts-tl__rule';

    const wrap = document.createElement('div');
    wrap.className = 'hts-tl__track-wrap';
    const track = document.createElement('div');
    track.className = 'hts-tl__track';
    const fill = document.createElement('div');
    fill.className = 'hts-tl__fill';
    const row = document.createElement('div');
    row.className = 'hts-tl__row';

    STATIONS.forEach((station, index) => {
        const stationButton = document.createElement('button');
        stationButton.type = 'button';
        stationButton.className = 'hts-tl__station';
        stationButton.setAttribute('aria-label', `Jump to ${station.label}, ${station.date}`);
        stationButton.innerHTML = `<span class="hts-tl__dot">${iconSvg(station.icon)}</span><span class="hts-tl__label"></span><span class="hts-tl__sub"></span>`;
        const label = stationButton.querySelector('.hts-tl__label');
        const sub = stationButton.querySelector('.hts-tl__sub');
        if (label) {
            label.textContent = station.label;
        }
        if (sub) {
            sub.textContent = station.date;
        }
        stationButton.addEventListener('click', () => onStationClick(index));
        row.append(stationButton);
    });

    wrap.append(track, fill, row);
    panel.append(head, rule, wrap);
    root.append(panel);
    getPlayerUiRoot().append(root);

    rootEl = root;
    playButton = button;
    tagEl = tag;
    iconEl = icon;
    nameEl = name;
    dateEl = date;
    pctEl = pctValue;
    trackEl = track;
    fillEl = fill;
    rowEl = row;

    resizeObserver = new ResizeObserver(() => {
        layoutLine();
        paintProgress();
        alignTimelineToHud();
    });
    resizeObserver.observe(row);
    alignTimelineToHud();
}

/**
 * Copy the build clock before the model is removed.
 * The variable lives in this file, so it survives a scene change.
 */
function rememberPlace() {
    if (!timelapse) {
        return;
    }
    placeBookmark = {
        seconds: timelapse.seconds(),
        index: timelapse.index,
        state: timelapse.state
    };
    console.log(
        `[hts-historical-tour-timelapse.js]: [N/A] - [rememberPlace] - seconds has a value of ${placeBookmark.seconds}, index has a value of ${placeBookmark.index}, state has a value of ${placeBookmark.state}.`
    ); //This is logged to debug scene leave and verify the build second was kept for the return visit.
}

function releaseTimelapse() {
    if (released) {
        return;
    }
    rememberPlace();
    released = true;

    if (onSceneSwitchStart && sceneSwitchEventName) {
        window.removeEventListener(sceneSwitchEventName, onSceneSwitchStart);
        onSceneSwitchStart = null;
        sceneSwitchEventName = null;
    }
    if (boundScene && frameObserver) {
        boundScene.onBeforeRenderObservable.remove(frameObserver);
        frameObserver = null;
    }
    boundScene = null;
    window.removeEventListener('pluginsSummary', alignTimelineToHud);
    window.removeEventListener('resize', alignTimelineToHud);
    if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
    }
    sequenceReady = false;
    if (hostApi) {
        hostApi.disposeActiveSequence();
    }
    if (timelapse) {
        timelapse.dispose();
        timelapse = null;
    }
    if (rootEl) {
        rootEl.remove();
        rootEl = null;
    }
    playButton = null;
    tagEl = null;
    iconEl = null;
    nameEl = null;
    dateEl = null;
    pctEl = null;
    trackEl = null;
    fillEl = null;
    rowEl = null;
    console.log(
        `[hts-historical-tour-timelapse.js]: [N/A] - [releaseTimelapse] - released has a value of true.`
    ); //This is logged to debug scene leave and verify the timeline and the build clips were stopped.
}

/**
 * Point every month/year model at the camera.
 * The loader parents each GLB under a node named model3d_<id>.
 * The letters already face the billboard's front, so the wrapper only needs to turn.
 * @param {import('@babylonjs/core').Scene} scene
 */
/**
 * Play the shovel's dig clip on a loop.
 * The loader names the clip shovel_gold_dig. A clip left from an earlier visit has no meshes, so it is dropped.
 * @param {import('@babylonjs/core').Scene} scene
 */
function startShovelLoop(scene) {
    const named = (scene.animationGroups || []).filter((group) =>
        typeof group?.name === 'string' && group.name.startsWith(SHOVEL_GROUP_PREFIX)
    );
    let started = 0;
    for (const group of named) {
        if (!groupHasLiveTarget(group)) {
            if (typeof group.dispose === 'function') {
                group.dispose();
            }
            continue;
        }
        group.play(true);
        started += 1;
        console.log(
            `[hts-historical-tour-timelapse.js]: [N/A] - [startShovelLoop] - groupName has a value of ${group.name}, looping has a value of true.`
        ); //This is logged to debug the shovel clip and verify the dig animation was started on a loop.
    }
    console.log(
        `[hts-historical-tour-timelapse.js]: [N/A] - [startShovelLoop] - started has a value of ${started}.`
    ); //This is logged to debug shovel setup and verify a live dig clip was found.
}

/**
 * The shovel is the opening prop. It stays up only while the build is parked on the empty site.
 * @param {import('@babylonjs/core').Scene | null} scene
 * @param {boolean} visible
 */
function setShovelVisible(scene, visible) {
    const wrap = scene?.getTransformNodeByName(SHOVEL_ROOT_NAME);
    if (!wrap) {
        console.log(
            `[hts-historical-tour-timelapse.js]: [N/A] - [setShovelVisible] - wrap has a value of null, visible has a value of ${visible}.`
        ); //This is logged when the shovel root is missing so we can see why it did not hide or show.
        return;
    }
    wrap.setEnabled(visible);
    console.log(
        `[hts-historical-tour-timelapse.js]: [N/A] - [setShovelVisible] - visible has a value of ${visible}.`
    ); //This is logged to debug the shovel and verify it hides when the timelapse leaves the opening pose.
}

/**
 * Hide the shovel as soon as the build leaves the empty site.
 * @param {import('@babylonjs/core').Scene | null} scene
 */
function syncShovelVisibility(scene) {
    const atOpening = Boolean(timelapse) && timelapse.state === 'holding' && timelapse.index === 0;
    setShovelVisible(scene, atOpening);
}

function faceDateTextToCamera(scene) {
    let faced = 0;
    for (const id of DATE_MODEL_IDS) {
        const wrap = scene.getTransformNodeByName(`model3d_${id}`);
        if (!wrap) {
            console.log(
                `[hts-historical-tour-timelapse.js]: [N/A] - [faceDateTextToCamera] - wrap has a value of null, modelId has a value of ${id}.`
            ); //This is logged when a date model is missing so we can see which text did not turn toward the camera.
            continue;
        }
        wrap.billboardMode = BILLBOARD_ALL;
        faced += 1;
    }
    console.log(
        `[hts-historical-tour-timelapse.js]: [N/A] - [faceDateTextToCamera] - facedCount has a value of ${faced}.`
    ); //This is logged to debug date text setup and verify every month label turns to face the camera.
}

export async function createScene(scene, sceneId) {
    dispose();
    released = false;
    boundScene = scene;
    faceDateTextToCamera(scene);
    startShovelLoop(scene);

    console.log(
        `[hts-historical-tour-timelapse.js]: [N/A] - [createScene] - sceneId has a value of ${sceneId}.`
    ); //This is logged to debug timeline setup and verify this script is the one that ran.

    try {
        const host = getHost();
        hostApi = host;
        bindHotspotSceneGroups(scene, host);
        const { stops, frameRate } = await loadFreezePoints();
        const groups = findTimelapseGroups(scene);
        mountTimeline(host.getPlayerUiRoot);
        window.addEventListener('pluginsSummary', alignTimelineToHud);
        window.addEventListener('resize', alignTimelineToHud);

        timelapse = createTimelapseController(scene, groups, { stops, frameRate });
        timelapse.onStateChange.add(() => {
            paintAll();
            syncShovelVisibility(boundScene);
        });
        timelapse.onStop.add(() => {
            paintAll();
            if (timelapse && timelapse.state !== 'playing') {
                syncSequence(false);
            }
        });
        if (placeBookmark) {
            timelapse.restore(placeBookmark);
            console.log(
                `[hts-historical-tour-timelapse.js]: [N/A] - [createScene] - restoredSeconds has a value of ${timelapse.seconds()}, restoredState has a value of ${timelapse.state}, restoredIndex has a value of ${timelapse.index}.`
            ); //This is logged to debug a return visit and verify the build parked on the saved second.
        }
        paintAll();

        const sequenceResult = await host.playNamedSequence({
            scene,
            sceneId,
            sequenceFileName: SEQUENCE_FILE,
            autoStart: false,
            atSeconds: timelapse.seconds()
        });
        if (released) {
            return;
        }
        sequenceReady = Boolean(sequenceResult?.ok);
        if (sequenceReady && timelapse.state === 'playing') {
            syncSequence(true);
        } else if (sequenceReady && timelapse.state === 'paused') {
            syncSequence(false);
            host.pauseActiveSequence();
        } else if (sequenceReady) {
            syncSequence(false);
        }
        console.log(
            `[hts-historical-tour-timelapse.js]: [N/A] - [createScene] - sequenceReady has a value of ${sequenceReady}, sequenceFile has a value of ${SEQUENCE_FILE}.`
        ); //This is logged to debug sequence load and verify the shared clock was parked with the build.

        frameObserver = scene.onBeforeRenderObservable.add(() => {
            if (timelapse && timelapse.state === 'playing') {
                paintProgress();
            }
        });

        sceneSwitchEventName = host.EVENTS.SCENE_SWITCH_START;
        onSceneSwitchStart = (event) => {
            const nextId = /** @type {CustomEvent} */ (event)?.detail?.sceneId;
            console.log(
                `[hts-historical-tour-timelapse.js]: [N/A] - [onSceneSwitchStart] - nextId has a value of ${nextId || 'none'}.`
            ); //This is logged to debug scene leave and verify we stop the clips before the model is removed.
            if (nextId && nextId !== SCENE_ID) {
                releaseTimelapse();
            }
        };
        window.addEventListener(sceneSwitchEventName, onSceneSwitchStart);
    } catch (error) {
        releaseTimelapse();
        throw error;
    }
}

/**
 * Player calls this when another scene's script starts.
 */
export function dispose() {
    releaseTimelapse();
}
