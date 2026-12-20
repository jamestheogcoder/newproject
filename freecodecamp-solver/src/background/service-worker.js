/* freeCodeCamp Solver — background service worker (classic). */
importScripts(
  '../shared/constants.js',
  '../shared/storage.js',
  '../shared/messages.js',
  '../shared/prompts.js',
  'ai-client.js'
);

const Shared = globalThis.FCCSolverShared;
const AI = globalThis.FCCSolverAI;
const MESSAGE = Shared.MESSAGE;

const MAX_LOGS = 120;
const state = {
  logs: [],
  lastEventAt: null,
  lastAi: null,
  startedAt: Date.now()
};

function broadcastState() {
  try {
    const p = chrome.runtime.sendMessage({ type: MESSAGE.STATE_CHANGED, state });
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch (_) {
    // Popup not open; ignore.
  }
}

function addLog(entry) {
  const item = {
    ts: Date.now(),
    level: (entry && entry.level) || 'info',
    message: (entry && entry.message) || '',
    meta: entry && entry.meta ? entry.meta : null
  };
  state.logs.push(item);
  if (state.logs.length > MAX_LOGS) state.logs.splice(0, state.logs.length - MAX_LOGS);
  state.lastEventAt = item.ts;
  broadcastState();
}

async function handleAiChat(msg) {
  const settings = await Shared.storage.getSettings();
  const provider = msg.provider
    ? Shared.storage.mergeDeep(settings.provider, msg.provider)
    : settings.provider;
  const result = await AI.chat({
    provider,
    messages: msg.messages,
    expectJson: !!msg.expectJson
  });
  state.lastAi = {
    ts: Date.now(),
    model: result.model,
    usage: result.usage
  };
  broadcastState();
  return { ok: true, content: result.content, usage: result.usage, model: result.model };
}

async function handleAiTest(msg) {
  const settings = await Shared.storage.getSettings();
  const provider = msg.provider
    ? Shared.storage.mergeDeep(settings.provider, msg.provider)
    : settings.provider;
  const result = await AI.testConnection(provider);
  return { ok: true, ...result };
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || !msg.type) return undefined;

  if (msg.type === MESSAGE.GET_STATE) {
    sendResponse({ ok: true, state });
    return undefined;
  }

  if (msg.type === MESSAGE.LOG) {
    addLog(msg.entry);
    sendResponse({ ok: true });
    return undefined;
  }

  if (msg.type === MESSAGE.AI_CHAT) {
    handleAiChat(msg)
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: err && err.message ? err.message : String(err) }));
    return true;
  }

  if (msg.type === MESSAGE.AI_TEST) {
    handleAiTest(msg)
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: err && err.message ? err.message : String(err) }));
    return true;
  }

  return undefined;
});

chrome.runtime.onInstalled.addListener(async () => {
  try {
    await Shared.storage.saveSettings({});
    addLog({ level: 'info', message: 'Extension installed. Configure your AI provider in the popup.' });
  } catch (_) {
    // ignore
  }
});
