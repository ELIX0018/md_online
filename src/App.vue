<template>
  <div class="app">
    <header class="toolbar">
      <div class="logo">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
        </svg>
        <span>Markdown Editor</span>
      </div>
      <div class="actions">
        <button class="btn" @click="handleClear" title="清空内容">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3,6 5,6 21,6" /><path d="M19,6v14a2,2,0,0,1-2,2H7a2,2,0,0,1-2-2V6M8,6V4a2,2,0,0,1,2-2h4a2,2,0,0,1,2,2V6" />
          </svg>
        </button>
        <button class="btn" @click="handleReset" title="恢复默认">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="1,4 1,10 7,10" /><path d="M3.51,15a9,9,0,1,0,2.13-9.36L1,10" />
          </svg>
        </button>
      </div>
    </header>
    <main class="editor-container">
      <div class="panel editor-panel">
        <div class="panel-header">
          <span class="dot red"></span>
          <span class="dot yellow"></span>
          <span class="dot green"></span>
          <span class="panel-title">Markdown</span>
        </div>
        <textarea
          ref="editorRef"
          class="editor"
          v-model="markdown"
          @scroll="handleEditorScroll"
          @input="handleInput"
          spellcheck="false"
          placeholder="在此输入 Markdown 内容..."
        ></textarea>
      </div>
      <div class="divider"></div>
      <div class="panel preview-panel">
        <div class="panel-header">
          <span class="dot red"></span>
          <span class="dot yellow"></span>
          <span class="dot green"></span>
          <span class="panel-title">Preview</span>
        </div>
        <div
          ref="previewRef"
          class="preview markdown-body"
          @scroll="handlePreviewScroll"
          v-html="renderedHtml"
        ></div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import { Marked } from 'marked'
import { markedHighlight } from 'marked-highlight'
import hljs from 'highlight.js'
import 'highlight.js/styles/github.css'
import { defaultContent } from './defaultContent.js'

const marked = new Marked(
  markedHighlight({
    langPrefix: 'hljs language-',
    highlight(code, lang) {
      if (lang && hljs.getLanguage(lang)) {
        return hljs.highlight(code, { language: lang }).value
      }
      return hljs.highlightAuto(code).value
    }
  }),
  { breaks: true, gfm: true }
)

const markdown = ref(defaultContent)
const editorRef = ref(null)
const previewRef = ref(null)

let scrollingFrom = null
let scrollTimeout = null
let lineMap = []

function buildLineMap() {
  const text = markdown.value
  if (!text) { lineMap = []; return }
  const tokens = marked.lexer(text)
  lineMap = []
  let currentLine = 0
  for (const token of tokens) {
    if (token.type === 'space') {
      currentLine += (token.raw.match(/\n/g) || []).length
      continue
    }
    lineMap.push(currentLine)
    currentLine += (token.raw.match(/\n/g) || []).length
  }
}

function renderWithLineAttrs(text) {
  const tokens = marked.lexer(text)
  let html = ''
  let currentLine = 0
  let blockIndex = 0

  for (const token of tokens) {
    if (token.type === 'space') {
      currentLine += (token.raw.match(/\n/g) || []).length
      continue
    }
    const rendered = marked.parser([token])
    html += `<div class="source-block" data-source-line="${currentLine}" data-block="${blockIndex}">${rendered}</div>`
    currentLine += (token.raw.match(/\n/g) || []).length
    blockIndex++
  }
  return html
}

const renderedHtml = computed(() => {
  try {
    const text = markdown.value
    if (!text) return ''
    buildLineMap()
    return renderWithLineAttrs(text)
  } catch (e) {
    return `<p style="color:red">渲染错误: ${e.message}</p>`
  }
})

function getEditorLineAtOffset(scrollTop) {
  const editor = editorRef.value
  if (!editor) return 0
  const lineHeight = parseFloat(getComputedStyle(editor).lineHeight)
  return Math.floor(scrollTop / lineHeight)
}

function getEditorOffsetForLine(line) {
  const editor = editorRef.value
  if (!editor) return 0
  const lineHeight = parseFloat(getComputedStyle(editor).lineHeight)
  return line * lineHeight
}

function handleInput() {}

function handleEditorScroll() {
  if (scrollingFrom === 'preview') return
  scrollingFrom = 'editor'
  clearTimeout(scrollTimeout)

  const editor = editorRef.value
  const preview = previewRef.value
  if (!editor || !preview) return

  const maxEditorScroll = editor.scrollHeight - editor.clientHeight
  if (maxEditorScroll <= 0) return

  if (editor.scrollTop >= maxEditorScroll - 2) {
    preview.scrollTop = preview.scrollHeight - preview.clientHeight
    scrollTimeout = setTimeout(() => { scrollingFrom = null }, 80)
    return
  }

  const currentLine = getEditorLineAtOffset(editor.scrollTop)
  const blocks = preview.querySelectorAll('.source-block[data-source-line]')
  if (blocks.length === 0) return

  let targetBlock = blocks[0]
  let nextBlock = null
  for (let i = 0; i < blocks.length; i++) {
    const blockLine = parseInt(blocks[i].dataset.sourceLine)
    if (blockLine <= currentLine) {
      targetBlock = blocks[i]
      nextBlock = blocks[i + 1] || null
    } else {
      if (!nextBlock) nextBlock = blocks[i]
      break
    }
  }

  const targetLine = parseInt(targetBlock.dataset.sourceLine)
  const targetTop = targetBlock.offsetTop - preview.offsetTop
  let scrollTarget = targetTop

  if (nextBlock) {
    const nextLine = parseInt(nextBlock.dataset.sourceLine)
    const nextTop = nextBlock.offsetTop - preview.offsetTop
    const lineDiff = nextLine - targetLine
    if (lineDiff > 0) {
      const progress = (currentLine - targetLine) / lineDiff
      scrollTarget = targetTop + (nextTop - targetTop) * progress
    }
  }

  preview.scrollTop = Math.max(0, scrollTarget)
  scrollTimeout = setTimeout(() => { scrollingFrom = null }, 80)
}

function handlePreviewScroll() {
  if (scrollingFrom === 'editor') return
  scrollingFrom = 'preview'
  clearTimeout(scrollTimeout)

  const editor = editorRef.value
  const preview = previewRef.value
  if (!editor || !preview) return

  const maxPreviewScroll = preview.scrollHeight - preview.clientHeight
  if (maxPreviewScroll <= 0) return

  if (preview.scrollTop >= maxPreviewScroll - 2) {
    editor.scrollTop = editor.scrollHeight - editor.clientHeight
    scrollTimeout = setTimeout(() => { scrollingFrom = null }, 80)
    return
  }

  const blocks = preview.querySelectorAll('.source-block[data-source-line]')
  if (blocks.length === 0) return

  const previewScrollTop = preview.scrollTop
  let targetBlock = blocks[0]
  let nextBlock = null

  for (let i = 0; i < blocks.length; i++) {
    const blockTop = blocks[i].offsetTop - preview.offsetTop
    if (blockTop <= previewScrollTop + 5) {
      targetBlock = blocks[i]
      nextBlock = blocks[i + 1] || null
    } else {
      if (!nextBlock) nextBlock = blocks[i]
      break
    }
  }

  const targetLine = parseInt(targetBlock.dataset.sourceLine)
  const targetTop = targetBlock.offsetTop - preview.offsetTop

  let editorLine = targetLine
  if (nextBlock) {
    const nextLine = parseInt(nextBlock.dataset.sourceLine)
    const nextTop = nextBlock.offsetTop - preview.offsetTop
    const previewDiff = nextTop - targetTop
    if (previewDiff > 0) {
      const progress = (previewScrollTop - targetTop) / previewDiff
      editorLine = targetLine + (nextLine - targetLine) * progress
    }
  }

  editor.scrollTop = getEditorOffsetForLine(editorLine)
  scrollTimeout = setTimeout(() => { scrollingFrom = null }, 80)
}

function handleClear() {
  markdown.value = ''
}

function handleReset() {
  markdown.value = defaultContent
}

onMounted(() => {
  nextTick(() => {
    if (editorRef.value) {
      editorRef.value.focus()
    }
  })
})
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

:root {
  --bg: #fafafa;
  --surface: #ffffff;
  --border: #e8e8e8;
  --text: #333333;
  --text-muted: #999999;
  --accent: #4a9eff;
  --font-mono: 'JetBrains Mono', 'Fira Code', 'SF Mono', Consolas, monospace;
  --font-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  --radius: 8px;
  --shadow: 0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04);
}

html, body {
  height: 100%;
  overflow: hidden;
}

body {
  font-family: var(--font-sans);
  background: var(--bg);
  color: var(--text);
}

#app {
  height: 100%;
}

.app {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 24px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  user-select: none;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 600;
  font-size: 15px;
  color: var(--text);
}

.logo svg {
  color: var(--accent);
}

.actions {
  display: flex;
  gap: 6px;
}

.btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  border-radius: 6px;
  cursor: pointer;
  color: var(--text-muted);
  transition: all 0.15s;
}

.btn:hover {
  background: var(--border);
  color: var(--text);
}

.editor-container {
  flex: 1;
  display: flex;
  padding: 16px;
  gap: 0;
  overflow: hidden;
}

.panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: var(--surface);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  border: 1px solid var(--border);
  overflow: hidden;
}

.panel-header {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid var(--border);
  gap: 6px;
  user-select: none;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}
.dot.red { background: #ff5f57; }
.dot.yellow { background: #ffbd2e; }
.dot.green { background: #28c840; }

.panel-title {
  margin-left: 10px;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.divider {
  width: 16px;
  flex-shrink: 0;
}

.editor {
  flex: 1;
  width: 100%;
  padding: 24px;
  border: none;
  outline: none;
  resize: none;
  font-family: var(--font-mono);
  font-size: 14px;
  line-height: 1.7;
  color: var(--text);
  background: var(--surface);
  tab-size: 2;
}

.editor::placeholder {
  color: var(--text-muted);
}

.preview {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
  scroll-behavior: auto;
}

.editor::-webkit-scrollbar,
.preview::-webkit-scrollbar {
  width: 6px;
}

.editor::-webkit-scrollbar-track,
.preview::-webkit-scrollbar-track {
  background: transparent;
}

.editor::-webkit-scrollbar-thumb,
.preview::-webkit-scrollbar-thumb {
  background: #ddd;
  border-radius: 3px;
}

.editor::-webkit-scrollbar-thumb:hover,
.preview::-webkit-scrollbar-thumb:hover {
  background: #bbb;
}

/* Markdown Preview Styles - Typora-like */
.markdown-body {
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.8;
  color: var(--text);
  word-wrap: break-word;
}

.markdown-body .source-block {
  position: relative;
}

.markdown-body h1,
.markdown-body h2,
.markdown-body h3,
.markdown-body h4,
.markdown-body h5,
.markdown-body h6 {
  margin-top: 1.5em;
  margin-bottom: 0.6em;
  font-weight: 600;
  line-height: 1.3;
}

.markdown-body h1 {
  font-size: 1.8em;
  padding-bottom: 0.3em;
  border-bottom: 1px solid var(--border);
}

.markdown-body h2 {
  font-size: 1.5em;
  padding-bottom: 0.25em;
  border-bottom: 1px solid var(--border);
}

.markdown-body h3 { font-size: 1.25em; }
.markdown-body h4 { font-size: 1.1em; }

.markdown-body p {
  margin-bottom: 1em;
}

.markdown-body a {
  color: var(--accent);
  text-decoration: none;
  border-bottom: 1px solid transparent;
  transition: border-color 0.15s;
}

.markdown-body a:hover {
  border-bottom-color: var(--accent);
}

.markdown-body strong {
  font-weight: 600;
}

.markdown-body del {
  color: var(--text-muted);
}

.markdown-body blockquote {
  margin: 1em 0;
  padding: 0.5em 1em;
  border-left: 3px solid var(--accent);
  background: #f8f9fa;
  border-radius: 0 4px 4px 0;
  color: #555;
}

.markdown-body blockquote p:last-child {
  margin-bottom: 0;
}

.markdown-body ul,
.markdown-body ol {
  margin-bottom: 1em;
  padding-left: 2em;
}

.markdown-body li {
  margin-bottom: 0.3em;
}

.markdown-body li input[type="checkbox"] {
  margin-right: 0.5em;
}

.markdown-body code {
  font-family: var(--font-mono);
  font-size: 0.88em;
  padding: 0.2em 0.45em;
  background: #f0f2f5;
  border-radius: 4px;
  color: #e45649;
}

.markdown-body pre {
  margin: 1em 0;
  padding: 16px 20px;
  background: #f6f8fa;
  border-radius: 6px;
  overflow-x: auto;
  border: 1px solid var(--border);
}

.markdown-body pre code {
  font-size: 13px;
  padding: 0;
  background: none;
  color: var(--text);
  line-height: 1.6;
}

.markdown-body table {
  width: 100%;
  margin: 1em 0;
  border-collapse: collapse;
  border-spacing: 0;
  font-size: 14px;
}

.markdown-body th,
.markdown-body td {
  padding: 10px 14px;
  border: 1px solid var(--border);
  text-align: left;
}

.markdown-body th {
  background: #f6f8fa;
  font-weight: 600;
}

.markdown-body tr:nth-child(even) {
  background: #fafbfc;
}

.markdown-body img {
  max-width: 100%;
  height: auto;
  border-radius: 6px;
  margin: 0.5em 0;
  box-shadow: var(--shadow);
}

.markdown-body hr {
  margin: 1.5em 0;
  border: none;
  border-top: 1px solid var(--border);
}

.markdown-body input[type="checkbox"] {
  appearance: none;
  width: 16px;
  height: 16px;
  border: 2px solid #ccc;
  border-radius: 3px;
  vertical-align: middle;
  position: relative;
  cursor: default;
}

.markdown-body input[type="checkbox"]:checked {
  background: var(--accent);
  border-color: var(--accent);
}

.markdown-body input[type="checkbox"]:checked::after {
  content: '✓';
  position: absolute;
  top: -1px;
  left: 2px;
  font-size: 11px;
  color: white;
  font-weight: bold;
}
</style>
