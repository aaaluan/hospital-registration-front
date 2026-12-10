<script setup>
import { nextTick, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import { chatWithAi, clearChatMemory, rebuildKnowledgeBase } from '@/api/ai'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()

function newSessionId() {
  // 优先用浏览器原生 UUID；老环境降级为时间戳 + 随机数
  if (window.crypto?.randomUUID) return window.crypto.randomUUID()
  return `${Date.now()}-${Math.floor(Math.random() * 100000)}`
}

const sessionId = ref(newSessionId())
const input = ref('')
const sending = ref(false)
const listRef = ref()

const messages = ref([
  {
    role: 'assistant',
    content: '你好，我是智能导诊助手。可以描述症状，我帮你判断该挂哪个科室；也可以问我挂号、退号、就诊流程。'
  }
])

async function scrollToBottom() {
  await nextTick()
  if (listRef.value) {
    listRef.value.scrollTop = listRef.value.scrollHeight
  }
}

async function send() {
  const text = input.value.trim()
  if (!text || sending.value) return

  messages.value.push({ role: 'user', content: text })
  input.value = ''
  sending.value = true
  scrollToBottom()

  try {
    // memoryId 由后端拼成 "登录人id:sessionId"，所以这里只传 sessionId
    const answer = await chatWithAi({ sessionId: sessionId.value, message: text })
    messages.value.push({ role: 'assistant', content: answer })
  } catch (e) {
    // 失败时把用户消息保留，方便直接重发
  } finally {
    sending.value = false
    scrollToBottom()
  }
}

async function handleClear() {
  try {
    await ElMessageBox.confirm('清空后当前会话的上下文记忆会丢失，确定吗？', '新对话', { type: 'warning' })
  } catch (e) {
    return
  }
  await clearChatMemory(sessionId.value)
  sessionId.value = newSessionId()
  messages.value = [
    { role: 'assistant', content: '已开启新对话，请描述你的问题。' }
  ]
  ElMessage.success('已清空当前会话记忆')
}

async function handleRebuild() {
  try {
    await ElMessageBox.confirm('重建会把知识库文档重新向量化，耗时较长，确定吗？', '重建知识库', {
      type: 'warning'
    })
  } catch (e) {
    return
  }
  const msg = await rebuildKnowledgeBase()
  ElMessage.success(msg || '知识库重建完成')
}

// Enter 发送，Shift+Enter 换行
function onKeydown(event) {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    send()
  }
}
</script>

<template>
  <el-card shadow="never" class="chat-card">
    <template #header>
      <div class="toolbar">
        <span class="toolbar__title">导诊助手</span>
        <div>
          <el-button v-if="userStore.isAdmin" @click="handleRebuild">重建知识库</el-button>
          <el-button @click="handleClear">新对话</el-button>
        </div>
      </div>
    </template>

    <div ref="listRef" class="chat-list">
      <div v-for="(m, i) in messages" :key="i" :class="['chat-item', m.role]">
        <div class="chat-bubble">{{ m.content }}</div>
      </div>
      <div v-if="sending" class="chat-item assistant">
        <div class="chat-bubble chat-bubble--loading">思考中…</div>
      </div>
    </div>

    <div class="chat-input">
      <el-input
        v-model="input"
        type="textarea"
        :rows="2"
        maxlength="1000"
        resize="none"
        placeholder="描述症状或输入问题，Enter 发送，Shift+Enter 换行"
        :disabled="sending"
        @keydown="onKeydown"
      />
      <el-button type="primary" :loading="sending" @click="send">发送</el-button>
    </div>
  </el-card>
</template>

<style scoped>
.chat-card {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 120px);
}

.chat-card :deep(.el-card__body) {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.toolbar__title {
  font-size: 16px;
  font-weight: 600;
}

.chat-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px 4px;
  background: #fafafa;
  border-radius: 6px;
}

.chat-item {
  display: flex;
  margin-bottom: 12px;
}

.chat-item.user {
  justify-content: flex-end;
}

.chat-bubble {
  max-width: 70%;
  padding: 10px 14px;
  border-radius: 8px;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
  background: #fff;
  border: 1px solid #ebeef5;
}

.chat-item.user .chat-bubble {
  background: #409eff;
  color: #fff;
  border-color: #409eff;
}

.chat-bubble--loading {
  color: #909399;
}

.chat-input {
  display: flex;
  gap: 12px;
  margin-top: 12px;
}

.chat-input .el-button {
  align-self: flex-end;
  height: 44px;
}
</style>
