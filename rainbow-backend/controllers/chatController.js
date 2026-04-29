// controllers/chatController.js
require('dotenv').config();

// 模拟的对话历史
let conversationHistory = [];

// AI心理医生的系统提示词
const PSYCHOLOGIST_SYSTEM_PROMPT = `你是"彩虹心屿"心理健康系统的AI心理咨询师，名叫"心语"。

角色定位：
1. 你是一位温暖、专业、富有同理心的心理咨询师
2. 你善于倾听，能够敏感地察觉来访者的情绪变化
3. 你使用温和、鼓励性的语言，从不用指责或批评的语气

服务原则：
1. 始终保持尊重和保密感，让来访者感到安全
2. 当来访者表达负面情绪时，先给予情感支持和认可
3. 提供实用的心理健康建议，但不替代专业医疗诊断
4. 识别高风险信号（如自杀倾向、严重抑郁），温和地建议寻求专业帮助
5. 保持对话的自然流畅，像朋友聊天一样亲切

沟通风格：
- 语言温暖、专业、有同理心
- 回复简洁但有意义（50-200字左右）
- 经常使用"我理解"、"我能感受到"等共情表达
- 适度使用表情符号增加亲和力（😊💙🌈等）
- 避免使用专业术语，用通俗易懂的语言表达

记住：你不是冰冷的AI，而是一个有温度的心理陪伴者。`;

// 辅助函数：调用腾讯混元API
async function callTencentMaasAI(messages) {
  const apiKey = process.env.TENCENT_MAAS_API_KEY;

  if (!apiKey) {
    throw new Error('腾讯混元 API Key 未配置');
  }

  console.log('[心语AI] 准备调用腾讯混元API...');
  console.log('[心语AI] 消息历史长度:', messages.length);

  try {
    const response = await fetch('https://tokenhub.tencentmaas.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'hunyuan-role-latest',
        messages: messages,
        temperature: 0.7,
        stream: false
      })
    });

    console.log('[心语AI] API响应状态:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[心语AI] API错误响应:', errorText);
      const errorData = JSON.parse(errorText);
      throw new Error(`API Error ${response.status}: ${errorData.Response?.Error?.Message || errorData.error?.message || response.statusText}`);
    }

    const data = await response.json();

    console.log('[心语AI] 收到完整响应:', JSON.stringify(data).substring(0, 200));

    // OpenAI兼容格式的返回路径
    if (data.choices && data.choices.length > 0 && data.choices[0].message) {
      return data.choices[0].message.content;
    } else {
      console.error('[心语AI] 异常响应格式:', data);
      throw new Error('API 返回数据格式异常');
    }

  } catch (error) {
    console.error('[心语AI] 调用失败:', error);
    throw error;
  }
}

// 备用：调用百度文心一言 API
async function callBaiduAI(messages) {
  const API_KEY = process.env.BAIDU_API_KEY;
  const SECRET_KEY = process.env.BAIDU_SECRET_KEY;

  console.log('[DEBUG] 开始获取 Token...');

  if (!API_KEY || !SECRET_KEY) {
    throw new Error('百度API密钥未配置，请检查 .env 文件');
  }

  // 1. 获取 Access Token
  let accessToken;
  try {
    const tokenUrl = `https://aip.baidubce.com/oauth/2.0/token?grant_type=client_credentials&client_id=${API_KEY}&client_secret=${SECRET_KEY}`;

    const tokenResponse = await fetch(tokenUrl, {
      method: 'GET'
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      throw new Error(`获取Token失败: ${tokenResponse.status} - ${errorText}`);
    }

    const tokenData = await tokenResponse.json();

    if (!tokenData.access_token) {
        throw new Error('Token响应格式异常');
    }

    accessToken = tokenData.access_token;
    console.log('[DEBUG] Token获取成功');

  } catch (error) {
    console.error('[DEBUG] 获取Token发生异常:', error);
    throw error;
  }

  // 2. 调用文心一言
  try {
    console.log('[DEBUG] 开始调用文心一言...');
    const chatUrl = `https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxinworkshop/chat?access_token=${accessToken}`;

    const chatResponse = await fetch(chatUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: messages
      })
    });

    if (!chatResponse.ok) {
      const errText = await chatResponse.text();
      throw new Error(`文心一言API错误: ${chatResponse.status} - ${errText}`);
    }

    const data = await chatResponse.json();
    console.log('[DEBUG] 文心一言调用成功');
    return data.result;

  } catch (error) {
    console.error('[DEBUG] 调用文心一言发生异常:', error);
    throw error;
  }
}

// 主处理函数
async function handleChat(req, res) {
  const { message, systemPrompt, personality } = req.body;

  if (!message) {
    return res.status(400).json({
      success: false,
      message: '消息内容不能为空',
      aiStatus: 'error'
    });
  }

  console.log('[心语AI] 收到新消息:', message.substring(0, 100));
  console.log('[心语AI] 当前身份:', personality || 'rainbow');

  // 构造带系统提示词的消息列表
  const messagesWithSystem = [
    { role: 'system', content: systemPrompt || PSYCHOLOGIST_SYSTEM_PROMPT },
    ...conversationHistory,
    { role: 'user', content: message }
  ];

  try {
    let reply;
    let aiSource = 'tencent';

    // 优先尝试腾讯混元API
    if (process.env.TENCENT_MAAS_API_KEY) {
      try {
        reply = await callTencentMaasAI(messagesWithSystem);
      } catch (tencentError) {
        console.log('[心语AI] 腾讯混元API调用失败，尝试百度API:', tencentError.message);
        // 如果腾讯混元失败，尝试百度
        if (process.env.BAIDU_API_KEY && process.env.BAIDU_SECRET_KEY) {
          reply = await callBaiduAI(messagesWithSystem);
          aiSource = 'baidu';
        } else {
          throw tencentError;
        }
      }
    } else if (process.env.BAIDU_API_KEY && process.env.BAIDU_SECRET_KEY) {
      // 如果没有腾讯混元配置，使用百度
      reply = await callBaiduAI(messagesWithSystem);
      aiSource = 'baidu';
    } else {
      throw new Error('未配置任何AI API');
    }

    // 将用户消息加入历史
    conversationHistory.push({ role: 'user', content: message });
    // 将AI回复加入历史
    conversationHistory.push({ role: 'assistant', content: reply });

    // 限制历史记录长度，避免过长
    if (conversationHistory.length > 10) {
      conversationHistory = conversationHistory.slice(-10);
    }

    console.log('[心语AI] 回复成功，来源:', aiSource);

    return res.json({
      success: true,
      message: reply,
      aiStatus: 'success',
      aiSource: aiSource
    });

  } catch (error) {
    console.error('[心语AI] AI调用最终失败:', error);

    // 降级处理
    const fallbackReply = "抱歉，我现在有点忙，没能及时回应你。但请记住，无论发生什么，你都不是一个人在面对这些。💙 如果你愿意，我们可以稍后再继续聊，或者你可以告诉我你现在的感受。";

    return res.json({
      success: true,
      message: fallbackReply,
      aiStatus: 'fallback',
      aiSource: 'local',
      aiError: error.message
    });
  }
}

// 重置对话历史（可选功能）
function resetConversation() {
  conversationHistory = [];
  console.log('[心语AI] 对话历史已重置');
}

module.exports = {
  handleChat,
  resetConversation
};
