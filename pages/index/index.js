Page({
  data: {
    inputValue: '', // 输入框当前内容
    todoList: [],   // 待办事项列表（包含完成状态+截止日期+紧急程度）
    selectedDeadline: '' // 选中的截止日期
  },

  // 页面加载时：自动读取本地存储的待办数据
  onLoad() {
    this.loadTodoList();
  },

  // 读取本地存储中的待办列表，实现数据持久化
  loadTodoList() {
    const list = wx.getStorageSync('todoList') || [];
    // 重新计算每一条待办的紧急程度（防止本地存储后日期变化导致颜色失效）
    const listWithUrgency = list.map(item => ({
      ...item,
      urgencyColor: this.calcUrgencyColor(item.deadline)
    }));
    this.setData({ todoList: listWithUrgency });
  },

  // 实时监听输入框内容变化，同步更新页面数据
  handleInput(e) {
    this.setData({
      inputValue: e.detail.value
    });
  },

  // 新增：监听截止日期选择变化
  handleDateChange(e) {
    this.setData({
      selectedDeadline: e.detail.value
    });
  },

  // 新增：计算紧急程度颜色（核心逻辑）
  calcUrgencyColor(deadline) {
    if (!deadline) return ''; // 无截止日期，不显示颜色

    // 转换日期格式（统一为时间戳）
    const today = new Date();
    const deadlineDate = new Date(deadline);
    const oneDay = 24 * 60 * 60 * 1000; // 一天的毫秒数
    const diffDays = (deadlineDate - today) / oneDay; // 剩余天数

    // 根据剩余天数分配颜色类名
    if (diffDays > 2) {
      return 'urgency-blue'; // 大于2天-蓝色（非紧急）
    } else if (diffDays >= 1 && diffDays <= 2) {
      return 'urgency-yellow'; // 1-2天-黄色（一般紧急）
    } else {
      return 'urgency-red'; // 小于1天-红色（紧急）
    }
  },

  // 切换待办事项的完成/未完成状态
  toggleTodoCompleted(e) {
    const todoId = e.currentTarget.dataset.id;
    // 遍历列表，仅修改对应id待办的完成状态，同时保留紧急程度
    const newList = this.data.todoList.map(item => {
      if (item.id === todoId) {
        return { ...item, isCompleted: !item.isCompleted };
      }
      return item;
    });

    // 更新页面数据并同步到本地存储
    this.setData({ todoList: newList });
    wx.setStorageSync('todoList', newList);
  },

  // 添加待办事项（兼容按钮点击和回车确认，新增截止日期+紧急程度）
  addTodo() {
    const inputVal = this.data.inputValue.trim();
    const deadline = this.data.selectedDeadline;
    // 输入校验，防止添加空待办
    if (!inputVal) {
      wx.showToast({ title: '请输入待办内容', icon: 'none' });
      return;
    }

    // 构造新待办数据（包含截止日期+紧急程度颜色）
    const newTodo = {
      id: Date.now(), // 用时间戳作为唯一标识，避免重复
      content: inputVal,
      isCompleted: false,
      deadline: deadline,
      urgencyColor: this.calcUrgencyColor(deadline) // 计算紧急程度颜色
    };
    const newList = [...this.data.todoList, newTodo];

    // 更新页面数据、清空输入框和日期选择、同步本地存储
    this.setData({ 
      todoList: newList,
      inputValue: '',
      selectedDeadline: ''
    });
    wx.setStorageSync('todoList', newList);
    wx.showToast({ title: '添加成功' });
  },

  // 删除单个待办事项
  deleteTodo(e) {
    const todoId = e.currentTarget.dataset.id;
    // 过滤掉要删除的待办
    const newList = this.data.todoList.filter(item => item.id !== todoId);

    // 更新页面数据并同步本地存储
    this.setData({ todoList: newList });
    wx.setStorageSync('todoList', newList);
    wx.showToast({ title: '删除成功' });
  },

  // 清空所有待办事项（带确认弹窗，防止误操作）
  clearAllTodo() {
    wx.showModal({
      title: '确认清空',
      content: '是否要删除所有待办事项？此操作不可恢复',
      success: (res) => {
        if (res.confirm) {
          // 清空页面数据并移除本地存储
          this.setData({ todoList: [] });
          wx.removeStorageSync('todoList');
          wx.showToast({ title: '已清空所有待办' });
        }
      }
    });
  }
})