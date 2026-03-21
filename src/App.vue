<template>
  <div class="chat-container">
     <div class="chat-header">
      <button @click="clearChat" class="new-chat-btn">新建会话</button>
    </div>
    <div class="message-list">
      <div v-for="(msg, index) in messages" :key="index" :class="['message', msg.role]">
        {{ msg.content }}
      </div>
    </div>
    
    <div class="input-area">
      <input v-model="inputText" @keyup.enter="sendMessage" placeholder="输入消息..." />
      <button @click="sendMessage" :disabled="isLoading">发送</button>
    </div>
  </div>
</template>

<script setup>
import { ref ,watch,onMounted} from 'vue'
const messages = ref([])
const inputText = ref('')
const isLoading = ref(false)

// 保存消息到 localStorage
const saveMessages = () => {
  localStorage.setItem('chat_messages', JSON.stringify(messages.value))
}

// 监听 messages 的变化，一旦变化就保存
watch(messages, () => {
  saveMessages()
}, { deep: true })  // deep: true 确保能检测到数组内部对象的变化

// 页面加载时读取 localStorage
onMounted(() => {
  const saved = localStorage.getItem('chat_messages')
  if (saved) {
    messages.value = JSON.parse(saved)
  }
})

// 新建会话：清空消息数组，同时清除 localStorage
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

  // 准备 AI 回复的占位消息（先显示空内容）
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
        model: 'ep-20260321152822-jbhbq',
        messages: [
          { role: 'system', content: '你是一个友好的AI助手，帮助用户解答问题。' },
          ...messages.value
            .filter(msg => msg.role !== 'assistant' || msg.content !== '') // 过滤掉当前正在流式更新的占位消息
            .map(msg => ({
              role: msg.role,
              content: msg.content
            }))
        ],
        stream: true   // 开启流式输出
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

      // 解码二进制数据
      buffer += decoder.decode(value, { stream: true })

      // 按行分割，每行格式为 "data: {...}"
      const lines = buffer.split('\n')
      buffer = lines.pop() || '' // 保留未完整的一行

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed || trimmed === 'data: [DONE]') continue
        if (trimmed.startsWith('data: ')) {
          try {
            const json = JSON.parse(trimmed.slice(6))
            const delta = json.choices[0].delta.content
            if (delta) {
              // 逐字追加到当前 AI 回复的内容中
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
}
.message-list {
  flex: 1;
  overflow-y: auto;
  margin-bottom: 20px;
}
.message {
  padding: 10px;
  margin: 5px 0;
  border-radius: 10px;
}
.message.user {
  background-color: #007bff;
  color: white;
  text-align: center;
}
.message.assistant {
  background-color: #e9ecef;
  color: black;
}
.input-area {
  display: flex;
  gap: 10px;
}
input {
  flex: 1;
  padding: 10px;
  border: 1px solid #ccc;
  border-radius: 5px;
}
button {
  padding: 10px 20px;
  background-color: #007bff;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
}
.chat-header {
  padding: 10px;
  border-bottom: 1px solid #ddd;
  text-align: right;
}
.new-chat-btn {
  padding: 6px 12px;
  background-color: #28a745;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
}
.new-chat-btn:hover {
  background-color: #218838;
}
</style>