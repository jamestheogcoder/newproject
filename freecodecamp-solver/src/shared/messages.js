/* Message helpers for talking to the background service worker. */
(function () {
  const NS = (globalThis.FCCSolverShared = globalThis.FCCSolverShared || {});

  function sendRuntimeMessage(message) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(message, (response) => {
          const err = chrome.runtime.lastError;
          if (err) {
            resolve({ ok: false, error: err.message });
          } else {
            resolve(response);
          }
        });
      } catch (error) {
        resolve({ ok: false, error: String(error && error.message ? error.message : error) });
      }
    });
  }

  function sendTabMessage(tabId, message) {
    return new Promise((resolve) => {
      try {
        chrome.tabs.sendMessage(tabId, message, (response) => {
          const err = chrome.runtime.lastError;
          if (err) resolve({ ok: false, error: err.message });
          else resolve(response);
        });
      } catch (error) {
        resolve({ ok: false, error: String(error && error.message ? error.message : error) });
      }
    });
  }

  function aiChat(messages, options) {
    return sendRuntimeMessage(Object.assign({ type: NS.MESSAGE.AI_CHAT, messages }, options || {}));
  }

  NS.messages = {
    sendRuntimeMessage,
    sendTabMessage,
    aiChat
  };
})();
