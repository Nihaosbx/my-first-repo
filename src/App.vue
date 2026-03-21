<template>
  <div class="chat-container">
    <div class="message-list">
      <div v-for="(msg, index) in messages" :key="index" :class="['message', msg.role]">
        {{ msg.content }}
      </div>
    </div>
    
    <div class="input-area">
      <input v-model="inputText" @keyup.enter="sendMessage" placeholder="输入消息..." />
      <button @click="sendMessage">发送</button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import axios from 'axios'

const messages = ref([])
const inputText = ref('')
const isLoading = ref(false)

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
  
  try {
    // 火山引擎 API 调用（注意路径是 /api/deepseek/chat/completions）
    const response = await axios.post('/api/deepseek/chat/completions', {
      // 替换成你的推理接入点 ID（例如：ep-20250321-xxxxx）
      model: 'ep-20260321152822-jbhbq',
      messages: [
        { role: 'system', content: '你是一个友好的AI助手，帮助用户解答问题。' },
        ...messages.value.map(msg => ({
          role: msg.role === 'user' ? 'user' : 'assistant',
          content: msg.content
        }))
      ]
    }, {
      headers: {
        'Authorization': `Bearer ${import.meta.env.VITE_DEEPSEEK_API_KEY}`,
        'Content-Type': 'application/json'
      }
    })
    
    const aiReply = response.data.choices[0].message.content
    messages.value.push({
      role: 'assistant',
      content: aiReply
    })
  } catch (error) {
    console.error('API调用失败:', error)
    messages.value.push({
      role: 'assistant',
      content: '抱歉，我遇到了一点问题，请稍后再试。'
    })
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
  text-align: left;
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
</style>