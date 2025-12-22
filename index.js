// 全局状态管理
const state = {
    uploadedImage: null,
    settings: {
        lineSpacing: 10,
        fontSize: 40,
        fontColor: '#FFFFFF',
        maskColor: '#000000',
        fontFamily: 'Microsoft YaHei',
        fontWeight: '400',
        verticalPadding: 15,
        horizontalPadding: 20
    },
    captionText: '',
    generatedImage: null
};

// DOM 元素引用
const elements = {
    // 上传相关
    imageUpload: document.getElementById('imageUpload'),
    uploadBtn: document.getElementById('uploadBtn'),
    fileName: document.getElementById('fileName'),

    // 设置相关
    lineSpacing: document.getElementById('lineSpacing'),
    fontSize: document.getElementById('fontSize'),
    fontColor: document.getElementById('fontColor'),
    fontColorPicker: document.getElementById('fontColorPicker'),
    maskColor: document.getElementById('maskColor'),
    maskColorPicker: document.getElementById('maskColorPicker'),
    fontFamily: document.getElementById('fontFamily'),
    fontWeight: document.getElementById('fontWeight'),
    verticalPadding: document.getElementById('verticalPadding'),
    horizontalPadding: document.getElementById('horizontalPadding'),

    // 字幕内容
    captionText: document.getElementById('captionText'),

    // 预览相关
    previewCanvas: document.getElementById('previewCanvas'),
    previewPlaceholder: document.getElementById('previewPlaceholder'),
    previewContainer: document.getElementById('previewContainer'),

    // 按钮
    generateBtn: document.getElementById('generateBtn'),
    saveBtn: document.getElementById('saveBtn'),
    successBtn: document.getElementById('successBtn')
};

// 初始化事件监听器
function initEventListeners() {
    // 上传按钮点击
    elements.uploadBtn.addEventListener('click', () => {
        elements.imageUpload.click();
    });

    // 图片上传
    elements.imageUpload.addEventListener('change', handleImageUpload);

    // 设置变化监听
    elements.lineSpacing.addEventListener('input', (e) => {
        state.settings.lineSpacing = parseInt(e.target.value);
        updatePreview();
    });

    elements.fontSize.addEventListener('input', (e) => {
        state.settings.fontSize = parseInt(e.target.value);
        updatePreview();
    });

    elements.verticalPadding.addEventListener('input', (e) => {
        state.settings.verticalPadding = parseInt(e.target.value);
        updatePreview();
    });

    elements.horizontalPadding.addEventListener('input', (e) => {
        state.settings.horizontalPadding = parseInt(e.target.value);
        updatePreview();
    });

    // 字体颜色同步
    elements.fontColor.addEventListener('input', (e) => {
        const color = e.target.value;
        if (/^#[0-9A-F]{6}$/i.test(color)) {
            state.settings.fontColor = color;
            elements.fontColorPicker.value = color;
            updatePreview();
        }
    });

    elements.fontColorPicker.addEventListener('input', (e) => {
        state.settings.fontColor = e.target.value;
        elements.fontColor.value = e.target.value.toUpperCase();
        updatePreview();
    });

    // 蒙版颜色同步
    elements.maskColor.addEventListener('input', (e) => {
        const color = e.target.value;
        if (/^#[0-9A-F]{6}$/i.test(color)) {
            state.settings.maskColor = color;
            elements.maskColorPicker.value = color;
            updatePreview();
        }
    });

    elements.maskColorPicker.addEventListener('input', (e) => {
        state.settings.maskColor = e.target.value;
        elements.maskColor.value = e.target.value.toUpperCase();
        updatePreview();
    });

    elements.fontFamily.addEventListener('change', (e) => {
        state.settings.fontFamily = e.target.value;
        updatePreview();
    });

    elements.fontWeight.addEventListener('change', (e) => {
        state.settings.fontWeight = e.target.value;
        updatePreview();
    });

    // 字幕内容输入
    elements.captionText.addEventListener('input', (e) => {
        state.captionText = e.target.value;
        updatePreview();
    });

    // 生成按钮
    elements.generateBtn.addEventListener('click', generateImage);

    // 保存按钮
    elements.saveBtn.addEventListener('click', saveImage);
}

// 处理图片上传
function handleImageUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    // 验证文件类型
    if (!file.type.startsWith('image/')) {
        alert('请上传图片文件！');
        return;
    }

    // 显示文件名
    elements.fileName.textContent = file.name;

    // 读取图片
    const reader = new FileReader();
    reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
            state.uploadedImage = img;
            updatePreview();
        };
        img.src = event.target.result;
    };
    reader.readAsDataURL(file);
}

// 更新预览
function updatePreview() {
    if (!state.uploadedImage) {
        elements.previewPlaceholder.style.display = 'block';
        elements.previewCanvas.style.display = 'none';
        return;
    }

    elements.previewPlaceholder.style.display = 'none';
    elements.previewCanvas.style.display = 'block';

    const canvas = elements.previewCanvas;
    const ctx = canvas.getContext('2d');
    const img = state.uploadedImage;

    // 计算字幕总高度
    const captionsTotalHeight = calculateCaptionsTotalHeight();

    // 设置画布尺寸：原图高度 + 字幕总高度
    canvas.width = img.width;
    canvas.height = img.height + captionsTotalHeight;

    // 绘制背景图片在顶部
    ctx.drawImage(img, 0, 0);

    // 在原图下方绘制字幕
    if (state.captionText.trim()) {
        drawCaptionsOutside(ctx, canvas.width, img.height);
    }
}

// 计算字幕总高度
function calculateCaptionsTotalHeight() {
    const lines = state.captionText.split('\n').filter(line => line.trim());
    if (lines.length === 0) return 0;

    const { fontSize, verticalPadding, lineSpacing } = state.settings;

    // 每个字幕条的高度 = 字体大小 + 上下边距 * 2
    const barHeight = fontSize + (verticalPadding * 2);

    // 总高度 = 所有字幕条高度 + 行间距 * (行数 - 1)
    const totalHeight = (barHeight * lines.length) + (lineSpacing * (lines.length - 1));

    return totalHeight;
}

// 在原图外绘制字幕（核心功能）
function drawCaptionsOutside(ctx, canvasWidth, imageHeight) {
    const lines = state.captionText.split('\n').filter(line => line.trim());
    if (lines.length === 0) return;

    const {
        fontSize,
        fontColor,
        maskColor,
        fontFamily,
        fontWeight,
        verticalPadding,
        lineSpacing
    } = state.settings;

    // 每个字幕条的高度
    const barHeight = fontSize + (verticalPadding * 2);

    // 从原图底部开始绘制
    let currentY = imageHeight;

    // 正向遍历，从上到下绘制
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        // 绘制背景条
        ctx.fillStyle = maskColor;
        ctx.fillRect(0, currentY, canvasWidth, barHeight);

        // 绘制文字
        ctx.fillStyle = fontColor;
        ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // 文字垂直居中在背景条中
        const textY = currentY + barHeight / 2;
        ctx.fillText(line, canvasWidth / 2, textY);

        // 更新Y坐标，向下移动（条高度 + 行间距）
        currentY += barHeight + lineSpacing;
    }
}

// 生成图片
function generateImage() {
    if (!state.uploadedImage) {
        alert('请先上传图片！');
        return;
    }

    if (!state.captionText.trim()) {
        alert('请输入字幕内容！');
        return;
    }

    // 显示加载状态
    elements.generateBtn.classList.add('loading');
    elements.generateBtn.disabled = true;

    // 模拟生成过程（实际上预览已经是最终效果）
    setTimeout(() => {
        state.generatedImage = elements.previewCanvas.toDataURL('image/png');

        // 更新UI
        elements.generateBtn.classList.remove('loading');
        elements.generateBtn.disabled = false;
        elements.saveBtn.disabled = false;
        elements.successBtn.style.display = 'inline-flex';

        // 3秒后隐藏成功提示
        setTimeout(() => {
            elements.successBtn.style.display = 'none';
        }, 3000);
    }, 500);
}

// 保存图片
function saveImage() {
    if (!state.generatedImage) {
        alert('请先生成图片！');
        return;
    }

    // 创建下载链接
    const link = document.createElement('a');
    link.download = `字幕图片_${Date.now()}.png`;
    link.href = state.generatedImage;
    link.click();
}


// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    initEventListeners();
    console.log('图片字幕生成器已初始化');
});

