/**
 * HTS Historical Tour intro (type 2d).
 * Mounts one card in the player frame. Continue opens the scene named by nextSceneId.
 * This file must not import from src/. It talks to the player through the host API.
 */

const HOST_KEY = '__XRS_EXPERIENCE_HOST__';
const OVERLAY_ID = 'hts-historical-tour-intro-overlay';

/** @type {HTMLElement | null} */
let overlayEl = null;

/**
 * @returns {{
 *   getPlayerUiRoot: () => HTMLElement,
 *   switchToScene: (sceneId: string) => Promise<string|null>,
 *   GLOBAL_DATA: { getSceneDataSingle: (sceneId: string) => { title?: string, description?: string } | undefined }
 * }}
 */
function getHost() {
    const host = globalThis[HOST_KEY];
    if (
        !host ||
        typeof host.getPlayerUiRoot !== 'function' ||
        typeof host.switchToScene !== 'function' ||
        typeof host.GLOBAL_DATA?.getSceneDataSingle !== 'function'
    ) {
        throw new Error(
            'Experience host API is missing getPlayerUiRoot, switchToScene, or scene data. Is installExperienceHostApi() running?'
        );
    }
    return host;
}

/**
 * Remove the intro card if it is still in the page.
 */
export function dispose() {
    if (!overlayEl) {
        return;
    }
    overlayEl.remove();
    overlayEl = null;
    console.log(
        `[hts-historical-tour-intro.js]: [N/A] - [dispose] - overlayRemoved has a value of true.`
    ); //This is logged to debug intro cleanup and verify the card leaves the player frame.
}

/**
 * Build the intro card for the 2D scene.
 * @param {unknown} _scene - Babylon scene. Unused. The 2D scene hides the canvas.
 * @param {string} sceneId
 */
export function createScene(_scene, sceneId) {
    dispose();

    const host = getHost();
    const sceneData = host.GLOBAL_DATA.getSceneDataSingle(sceneId);
    const title = sceneData?.title || 'HTS Historical Tour';
    const description = typeof sceneData?.description === 'string' ? sceneData.description : '';
    const targetScene = typeof sceneData?.nextSceneId === 'string' ? sceneData.nextSceneId.trim() : '';

    console.log(
        `[hts-historical-tour-intro.js]: [N/A] - [createScene] - sceneId has a value of ${sceneId}, title has a value of ${title}, descriptionLength has a value of ${description.length}.`
    ); //This is logged to debug intro setup and verify the scene text was found.

    const root = host.getPlayerUiRoot();
    const overlay = document.createElement('div');
    overlay.id = OVERLAY_ID;
    overlay.className = 'hts-historical-tour-intro';

    const card = document.createElement('div');
    card.className = 'card bg-base-100';

    const body = document.createElement('div');
    body.className = 'card-body';

    const titleEl = document.createElement('h2');
    titleEl.className = 'card-title';
    titleEl.textContent = title;

    const copy = document.createElement('div');
    copy.className = 'hts-historical-tour-intro__copy';
    copy.innerHTML = description;

    const actions = document.createElement('div');
    actions.className = 'card-actions justify-center';

    const continueButton = document.createElement('button');
    continueButton.type = 'button';
    continueButton.className = 'btn btn-primary btn-xl';
    continueButton.textContent = 'Continue';
    continueButton.addEventListener('click', () => {
        console.log(
            `[hts-historical-tour-intro.js]: [N/A] - [continue] - targetScene has a value of ${targetScene || 'none'}.`
        ); //This is logged to debug the Continue click and verify the scene named in nextSceneId is requested.
        if (!targetScene) {
            return;
        }
        continueButton.disabled = true;
        // The next scene may have no customScript, so the player does not always call dispose() on its own.
        dispose();
        host.switchToScene(targetScene);
    });

    actions.append(continueButton);
    body.append(titleEl, copy, actions);
    card.append(body);
    overlay.append(card);
    root.append(overlay);
    overlayEl = overlay;
}
