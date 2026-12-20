/* OpenAI-compatible AI client used by the background service worker. */
(function () {
  const NS = (globalThis.FCCSolverAI = globalThis.FCCSolverAI || {});

  function normalizeEndpoint(baseUrl) {
    let base = String(baseUrl || '').trim().replace(/\/+$/, '');
    if (!base) throw new Error('AI base URL is empty');
    if (/\/chat\/completions$/i.test(base)) return base;
    return base + '/chat/completions';
  }

  function contentToText(content) {
    if (typeof content === 'string') return content;
    if (Array.isArray(content)) {
      return content
        .map((part) => (typeof part === 'string' ? part : (part && part.text) || ''))
        .join('');
    }
    if (content && typeof content === 'object' && typeof content.text === 'string') return content.text;
    return '';
  }

  async function chat({ provider, messages, expectJson }) {
    const p = provider || {};
    const endpoint = normalizeEndpoint(p.baseUrl);
    const headers = Object.assign(
      { 'Content-Type': 'application/json' },
      p.extraHeaders && typeof p.extraHeaders === 'object' ? p.extraHeaders : {}
    );
    if (p.apiKey) headers.Authorization = `Bearer ${p.apiKey}`;

    const body = {
      model: p.model,
      messages,
      temperature: typeof p.temperature === 'number' ? p.temperature : 0.3,
      max_tokens: typeof p.maxTokens === 'number' ? p.maxTokens : 4096,
      stream: false
    };
    if (expectJson) body.response_format = { type: 'json_object' };

    let response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(body)
      });
    } catch (error) {
      throw new Error(`AI request failed: ${error && error.message ? error.message : String(error)}`);
    }

    const text = await response.text();
    if (!response.ok) {
      throw new Error(`AI HTTP ${response.status}: ${text.slice(0, 400)}`);
    }

    let json;
    try {
      json = JSON.parse(text);
    } catch (_) {
      throw new Error(`AI returned non-JSON response: ${text.slice(0, 200)}`);
    }

    const choice = json.choices && json.choices[0];
    const content = contentToText(choice && choice.message && choice.message.content);
    if (!content) {
      throw new Error(`AI response had no message content: ${text.slice(0, 200)}`);
    }

    return { content, usage: json.usage || null, model: json.model || p.model };
  }

  async function testConnection(provider) {
    const result = await chat({
      provider,
      messages: [
        { role: 'system', content: 'You are a connectivity test. Reply with a short confirmation.' },
        { role: 'user', content: 'Reply with the single word: pong' }
      ]
    });
    return {
      reply: result.content.trim().slice(0, 200),
      model: result.model,
      usage: result.usage
    };
  }

  NS.normalizeEndpoint = normalizeEndpoint;
  NS.chat = chat;
  NS.testConnection = testConnection;
})();
