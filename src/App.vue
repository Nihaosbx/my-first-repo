<template>
  <div class="chat-container">
    <div class="chat-header">
      <button @click="clearChat" class="new-chat-btn">新建会话</button>
    </div>

    <div class="message-list" ref="messageListRef">
      <div v-for="(msg, index) in messages" :key="index" :class="['message', msg.role]">
        <div class="avatar">
          <span v-if="msg.role === 'user'">👨‍💻</span>
          <span v-else>🤖</span>
        </div>
        <div class="content">{{ msg.content }}</div>
      </div>

      <!-- 打字动画气泡（仅在等待第一个字符时显示） -->
      <div v-if="isLoading && messages[messages.length - 1]?.content === ''" class="message assistant">
        <div class="avatar">🤖</div>
        <div class="content typing-indicator">
          <span></span><span></span><span></span>
        </div>
      </div>
    </div>

    <div class="input-area">
      <input
        v-model="inputText"
        @keyup.enter="sendMessage"
        :disabled="isLoading"
        placeholder="输入消息..."
        class="chat-input"
      />
      <button @click="sendMessage" :disabled="isLoading" class="send-btn">
        {{ isLoading ? '发送中...' : '发送' }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, nextTick } from 'vue'

const messages = ref([])
const inputText = ref('')
const isLoading = ref(false)
const messageListRef = ref(null)

// 自动滚动到底部
const scrollToBottom = () => {
  nextTick(() => {
    if (messageListRef.value) {
      messageListRef.value.scrollTop = messageListRef.value.scrollHeight
    }
  })
}

// 监听消息变化自动滚动
watch(messages, () => {
  scrollToBottom()
}, { deep: true })

// 保存消息到 localStorage
const saveMessages = () => {
  localStorage.setItem('chat_messages', JSON.stringify(messages.value))
}

// 监听 messages 变化，自动保存
watch(messages, () => {
  saveMessages()
}, { deep: true })

// 页面加载时读取 localStorage
onMounted(() => {
  const saved = localStorage.getItem('chat_messages')
  if (saved) {
    messages.value = JSON.parse(saved)
  }
})

// 新建会话
const clearChat = () => {
  messages.value = []
  localStorage.removeItem('chat_messages')
}

const sendMessage = async () => {
  if (!inputText.value.trim() || isLoading.value) return

  const userMessage = inputText.value.trim()

  // 添加用户消息
  messages.value.push({
    role: 'user',
    content: userMessage
  })
  inputText.value = ''
  isLoading.value = true

  // 准备 AI 回复的占位消息（空内容）
  const aiMessageIndex = messages.value.length
  messages.value.push({
    role: 'assistant',
    content: ''
  })

  try {
    const response = await fetch('/api/deepseek/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${import.meta.env.VITE_DEEPSEEK_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'ep-20260321152822-jbhbq', // 请替换为你的模型ID
        messages: [
          { role: 'system', content: '你是一个友好的AI助手，帮助用户解答问题。' },
          ...messages.value
            .filter(msg => msg.role !== 'assistant' || msg.content !== '')
            .map(msg => ({
              role: msg.role,
              content: msg.content
            }))
        ],
        stream: true
      })
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder('utf-8')
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed || trimmed === 'data: [DONE]') continue
        if (trimmed.startsWith('data: ')) {
          try {
            const json = JSON.parse(trimmed.slice(6))
            const delta = json.choices[0].delta.content
            if (delta) {
              messages.value[aiMessageIndex].content += delta
            }
          } catch (e) {
            console.error('解析流数据失败:', e, trimmed)
          }
        }
      }
    }
  } catch (error) {
    console.error('API调用失败:', error)
    messages.value[aiMessageIndex].content = '抱歉，我遇到了一点问题，请稍后再试。'
  } finally {
    isLoading.value = false
  }
}
</script>

<style scoped>
.chat-container {
  max-width: 600px;
  margin: 0 auto;
  padding: 20px;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #f8f9fa;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
}

.message-list {
  flex: 1;
  overflow-y: auto;
  margin-bottom: 20px;
  padding-right: 8px;
}

.message {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  margin: 12px 0;
}

.avatar {
  width: 36px;
  height: 36px;
  background-color: #e9ecef;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  flex-shrink: 0;
}

.message.user .avatar {
  background-color: #007bff;
  color: white;
}

.message.assistant .avatar {
  background-color: #28a745;
  color: white;
}

.content {
  flex: 1;
  padding: 10px 14px;
  border-radius: 18px;
  word-break: break-word;
  line-height: 1.4;
}

.message.user .content {
  background-color: #007bff;
  color: white;
  border-radius: 18px 18px 4px 18px;
}

.message.assistant .content {
  background-color: #e9ecef;
  color: #212529;
  border-radius: 18px 18px 18px 4px;
}

/* 输入区域美化 */
.input-area {
  display: flex;
  gap: 12px;
  background-color: white;
  padding: 12px;
  border-radius: 32px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  border: 1px solid #e9ecef;
}

.chat-input {
  flex: 1;
  padding: 12px 16px;
  border: none;
  border-radius: 32px;
  font-size: 16px;
  background-color: #f8f9fa;
  transition: all 0.2s;
}

.chat-input:focus {
  outline: none;
  background-color: white;
  box-shadow: 0 0 0 3px rgba(0, 123, 255, 0.1);
}

.send-btn {
  padding: 12px 24px;
  border: none;
  border-radius: 32px;
  background-color: #007bff;
  color: white;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.send-btn:hover:not(:disabled) {
  background-color: #0056b3;
  transform: translateY(-1px);
}

.send-btn:disabled {
  background-color: #6c757d;
  cursor: not-allowed;
  transform: none;
}

/* 打字动画 */
.typing-indicator {
  display: flex;
  gap: 4px;
  align-items: center;
  padding: 0 4px;
}

.typing-indicator span {
  width: 8px;
  height: 8px;
  background-color: #6c757d;
  border-radius: 50%;
  animation: typing 1.4s infinite ease-in-out both;
}

.typing-indicator span:nth-child(1) { animation-delay: -0.32s; }
.typing-indicator span:nth-child(2) { animation-delay: -0.16s; }

@keyframes typing {
  0%, 80%, 100% { transform: scale(0); }
  40% { transform: scale(1); }
}

/* 新建会话按钮 */
.chat-header {
  padding: 8px 0 12px;
  border-bottom: 1px solid #e9ecef;
  text-align: right;
  margin-bottom: 8px;
}

.new-chat-btn {
  padding: 6px 14px;
  background-color: #28a745;
  color: white;
  border: none;
  border-radius: 24px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s;
}

.new-chat-btn:hover {
  background-color: #218838;
}
</style>