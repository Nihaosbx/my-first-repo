<template>
  <div class="chat-container">
    <div class="message-list">
      <div v-for="(msg,index) in message" :key="index" :class="['message',msg.role]">
        {{ msg.content }}
      </div>
    </div>
    <div class="input-area">
      <input v-model="inputText" @keyup.enter="sendMessage" placeholder="输入消息..."/>
      <button @click="sendMessage">发送</button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
const message=ref([])
const inputText=ref('')

const sendMessage=()=>{
  if(!inputText.value.trim()) return
  //添加用户信息
  message.value.push({
    role:'user',
    content:inputText.value
  })
  //清除输入框
  inputText.value=''

  //模拟ai回复（后期替换）
  setTimeout(()=>{
    message.value.push({
      role:'assistant',
      content:'这是AI的回复，下一步我们会换成真实的API'
    })
  },500)
}
</script>

<style scoped>
.chat-container{
  max-width: 600px;
  margin: 0 auto;
  padding: 20px;
  height: 100vh;
  display: flex;
  flex-direction: column;
}
.message-list{
  flex: 1;
  overflow-y: auto;
  margin-bottom: 20px;
}
.message{
  padding: 10px;
  margin: 5px 0;
  border-radius:10px;
}
.message.user{
  background-color: #007bff;
  color: white;
  text-align: left;
}
.message.assistant{
  background-color: #e9ecef;
  color: black;
}
.input-area{
  display: flex;
  gap: 10px;
}
input{
  flex: 1;
  padding: 10px;
  border: 1px solid #ccc;
  border-radius: 5px;
}
button{
  padding: 10px 20px;
  background-color: #007bff;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
}
</style>