/**
 * 请求智谱对话补全接口，返回助手文本；失败时抛错（含 error.message）
 * @param {{ apiKey: string, chatUrl: string, model: string }} cfg
 * @param {string} systemPrompt 系统提示词
 * @param {string} userText 用户输入
 */
export async function callZhipu(cfg, systemPrompt, userText) {
  const response = await fetch(cfg.chatUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify({
      model: cfg.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userText },
      ],
    }),
  });
  const data = await response.json();
  if (data.error) throw new Error(data.error.message);
  return data.choices[0].message.content;
}
