export const defaultContent = `# Markdown 编辑器使用说明

欢迎使用在线 Markdown 编辑器！本编辑器支持实时预览，左侧输入 Markdown 文本，右侧即时显示渲染效果。

---

## 功能特性

- **实时预览**：编辑即预览，所见即所得
- **同步滚动**：左右面板滚动位置自动同步
- **语法高亮**：代码块支持语法高亮显示
- **极简风格**：类似 Typora 的清爽 UI 设计

---

## 基本语法

### 标题

使用 \`#\` 号表示标题级别：

# 一级标题
## 二级标题
### 三级标题
#### 四级标题

---

### 文本样式

**这是加粗文本**

*这是斜体文本*

~~这是删除线文本~~

<span style="color: #e74c3c">这是红色文本</span>

<span style="color: #3498db">这是蓝色文本</span>

<span style="color: #27ae60">这是绿色文本</span>

---

### 列表

#### 无序列表

- 项目一
- 项目二
  - 子项目 A
  - 子项目 B
- 项目三

#### 有序列表

1. 第一步
2. 第二步
3. 第三步

---

### 引用

> 这是一段引用文本。
>
> Markdown 让写作变得简单而优雅。
>
> — 匿名

---

### 代码

行内代码：\`const greeting = "Hello, World!"\`

代码块：

\`\`\`javascript
function fibonacci(n) {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
}

console.log(fibonacci(10)); // 55
\`\`\`

\`\`\`python
def quicksort(arr):
    if len(arr) <= 1:
        return arr
    pivot = arr[len(arr) // 2]
    left = [x for x in arr if x < pivot]
    middle = [x for x in arr if x == pivot]
    right = [x for x in arr if x > pivot]
    return quicksort(left) + middle + quicksort(right)
\`\`\`

---

### 表格

| 功能 | 快捷语法 | 说明 |
|------|----------|------|
| 加粗 | \`**text**\` | 两个星号包裹 |
| 斜体 | \`*text*\` | 一个星号包裹 |
| 代码 | \`\\\`code\\\`\` | 反引号包裹 |
| 链接 | \`[text](url)\` | 方括号+圆括号 |
| 图片 | \`![alt](url)\` | 感叹号+方括号+圆括号 |

---

### 链接与图片

[访问 GitHub](https://github.com)

![示例图片](https://via.placeholder.com/600x200/3498db/ffffff?text=Markdown+Editor)

---

### 分隔线

使用三个或以上的 \`-\` 或 \`*\`：

---

### 任务列表

- [x] 创建项目结构
- [x] 实现编辑器核心功能
- [x] 添加实时预览
- [x] 实现同步滚动
- [ ] 更多功能等你探索...

---

## 提示

1. 支持直接粘贴 HTML 标签来设置字体颜色
2. 代码块会自动识别语言并高亮
3. 左右面板可以同步滚动
4. 所有修改都是实时生效的

**开始你的 Markdown 写作之旅吧！** ✨
`
