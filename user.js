// ==UserScript==
// @name         组卷网学科网试卷处理下载打印
// @version      2.3.1
// @description  【2026/12/12】✨ 自动处理组卷网/学科网试卷，支持答案分离、字体选择、图片加载完成后打印
// @author       nuym, WorkingFishQ
// @match        https://zujuan.xkw.com/*
// @icon         https://zujuan.xkw.com/favicon.ico
// @grant        GM_notification
// @grant        GM_setValue
// @grant        GM_getValue
// @require      https://fastly.jsdelivr.net/npm/sweetalert2@11
// @license      GNU Affero General Public License v3.0
// ==/UserScript==

(function () {
    'use strict';

    console.log('✅ 组卷网打印脚本加载成功');

    /* =========================
     * 用户信息获取
     * ========================= */
    const usernameElement = document.querySelector('.user-nickname');
    const username = usernameElement ? usernameElement.innerText.trim() : '未知用户';

    console.log("-----------------------------------------------");
    console.log("🔹 版本：2.3.1");
    console.log("🔹 作者：nuym 、WorkingFishT");
    console.log("🔹 开源地址：https://github.com/bzyzh/xkw-zujuan-script");
    console.log("🔹 组卷网用户：%s", username);
    console.log("-----------------------------------------------");

    /* =========================
     * 字体配置
     * ========================= */
    const FontConfig = {
        // 可选值：
        // 'original'  → 使用网站原始字体（默认）
        // 'custom'    → 使用自定义字体
        mode: 'original',

        // 当 mode = 'custom' 时生效
        customFontFamily: `
            "Microsoft YaHei",
            "PingFang SC",
            "Noto Sans SC",
            Arial,
            sans-serif
        `
    };

    function applyFont() {
        if (FontConfig.mode === 'original') {
            console.log("🔤 使用网站原始字体");
            return;
        }

        const style = document.createElement('style');
        style.textContent = `
            body, body *:not([class*="icon"]):not(i) {
                font-family: ${FontConfig.customFontFamily} !important;
            }
        `;
        document.head.appendChild(style);
        console.log("🔤 已启用自定义字体");
    }

    applyFont();

    /* =========================
     * 去广告功能
     * ========================= */
    function removeAds() {
        const adElement = document.querySelector(".aside-pop.activity-btn");
        if (adElement) {
            adElement.remove();
            console.log("✅ 去除广告成功");
        }

        const aiAdElement = document.querySelector(".ai-entry.fixed");
        if (aiAdElement) {
            aiAdElement.remove();
            console.log("✅ 去除AI广告成功");
        }
    }

    removeAds();

    /* =========================
     * 签到功能
     * ========================= */
    function checkIn() {
        const signInBtn = document.querySelector('a.sign-in-btn');
        const daySignInBtn = document.querySelector('a.day-sign-in');

        if (signInBtn) signInBtn.click();
        if (daySignInBtn) daySignInBtn.click();
    }

    function canCheckIn() {
        const signedInLink = document.querySelector(
            '.user-assets-box a.assets-method[href="/score_task/"]'
        );
        return !signedInLink || signedInLink.textContent.trim() !== '已签到';
    }

    function signInLogic() {
        if (canCheckIn()) {
            checkIn();
        }
    }

    /* =========================
     * 调试 / 启动逻辑
     * ========================= */
    function onPageReady() {
        removeAds();
        console.log("🔍 是否可签到：", canCheckIn());
        signInLogic();
        initPrintButton();
    }

    if (document.readyState === 'complete') {
        onPageReady();
    } else {
        window.addEventListener('load', onPageReady, false);
    }

    /* ==================== 插入样式 ==================== */
    const style = document.createElement('style');
    style.textContent = `
        #zujuanjs-reformatted-content {
            display: none;
            background: #fff;
            color: #000;
        }
        .zujuanjs-question {
            margin-bottom: 12px;
            padding: 10px;
        }
        .zujuanjs-answer-item {
            margin-bottom: 12px;
            padding: 8px 10px;
        }
        .zujuanjs-answer-num {
            font-weight: bold;
            margin-bottom: 4px;
        }
        .zujuanjs-section-title {
            font-size: 1.5em;
            font-weight: bold;
            margin: 20px 0 10px;
        }
        #page-title {
            text-align: center;
            font-size: 1.8em;
            font-weight: bold;
            margin: 16px 0 24px;
        }
        .font-preview {
            border: 1px solid #ddd;
            padding: 10px;
            margin-top: 10px;
        }
        @media print {
            body > *:not(#zujuanjs-reformatted-content) {
                display: none !important;
            }
            #zujuanjs-reformatted-content {
                display: block !important;
                position: static !important;
                width: 100% !important;
                margin: 0 !important;
                padding: 0 !important;
            }
        }
    `;
    document.head.appendChild(style);

    /* ==================== 等待元素工具 ==================== */
    function waitForElement(selectors, timeout = 15000) {
        return new Promise(resolve => {
            const find = () => {
                for (const sel of selectors) {
                    const el = document.querySelector(sel);
                    if (el) return el;
                }
                return null;
            };

            const existing = find();
            if (existing) return resolve(existing);

            const observer = new MutationObserver(() => {
                const el = find();
                if (el) {
                    observer.disconnect();
                    clearTimeout(timer);
                    resolve(el);
                }
            });

            observer.observe(document.documentElement, {
                childList: true,
                subtree: true
            });

            const timer = setTimeout(() => {
                observer.disconnect();
                resolve(find());
            }, timeout);
        });
    }

    /* ==================== 创建打印按钮 ==================== */
    async function initPrintButton() {
        if (document.querySelector('.zujuanjs-print-btn')) return;

        const target = await waitForElement(['.link-box', '.btn-box.clearfix']);
        if (!target) {
            console.error('❌ 未找到按钮容器');
            return;
        }

        if (document.querySelector('.zujuanjs-print-btn')) return;

        const printBtn = document.createElement('a');
        printBtn.href = 'javascript:void(0)';
        // 不使用 btnTestDown 类名，避免触发页面自带的“试卷下载”点击拦截
        printBtn.className = 'zujuanjs-print-btn link-item anchor-font3';
        printBtn.title = '打印试卷';
        printBtn.innerHTML = `<i class="icon icon-download1"></i><span>打印试卷</span>`;
        target.appendChild(printBtn);

        printBtn.addEventListener('click', e => {
            e.preventDefault();
            e.stopPropagation();
            showPrintDialog();
        });

        console.log('✅ 打印按钮创建成功');
    }

    // 尝试尽早挂载打印按钮
    if (document.readyState !== 'loading') {
        initPrintButton();
    } else {
        document.addEventListener('DOMContentLoaded', initPrintButton);
    }

    /* ==================== 打印设置弹窗 ==================== */
    function showPrintDialog() {
        const savedFont = GM_getValue('questionFont', 'SimSun');
        const savedSize = GM_getValue('questionSize', '14px');

        Swal.fire({
            title: '打印设置',
            width: 600,
            html: `
                <div>
                    <h4>打印内容</h4>
                    <label><input type="radio" name="opt" value="q" checked> 仅试题</label><br>
                    <label><input type="radio" name="opt" value="qa"> 试题 + 答案</label><br>
                    <label><input type="radio" name="opt" value="qe"> 答案移至末尾</label><br>
                    <label><input type="radio" name="opt" value="a"> 仅答案</label>

                    <hr>

                    <h4>题目字体</h4>
                    <select id="font-select" class="swal2-select">
                        <option value="SimSun">宋体</option>
                        <option value="SimHei">黑体</option>
                        <option value="Microsoft YaHei">微软雅黑</option>
                        <option value="KaiTi">楷体</option>
                        <option value="FangSong">仿宋</option>
                        <option value="Times New Roman">Times New Roman</option>
                    </select>

                    <select id="size-select" class="swal2-select">
                        <option value="12px">12px</option>
                        <option value="14px">14px</option>
                        <option value="16px">16px</option>
                        <option value="18px">18px</option>
                    </select>

                    <div id="font-preview" class="font-preview">
                        字体预览：函数 y = ax² + bx + c
                    </div>
                </div>
            `,
            confirmButtonText: '开始打印',
            cancelButtonText: '取消',
            showCancelButton: true,
            didOpen: () => {
                const fontSel = document.getElementById('font-select');
                const sizeSel = document.getElementById('size-select');
                const preview = document.getElementById('font-preview');

                fontSel.value = savedFont;
                sizeSel.value = savedSize;

                const updatePreview = () => {
                    preview.style.fontFamily = fontSel.value;
                    preview.style.fontSize = sizeSel.value;
                };

                fontSel.onchange = updatePreview;
                sizeSel.onchange = updatePreview;
                updatePreview();
            },
            preConfirm: () => {
                const opt = document.querySelector('input[name="opt"]:checked').value;
                const font = document.getElementById('font-select').value;
                const size = document.getElementById('size-select').value;

                GM_setValue('questionFont', font);
                GM_setValue('questionSize', size);

                return { opt };
            }
        }).then(async res => {
            if (!res.isConfirmed) return;

            const opt = res.value.opt;
            const includeQ = opt !== 'a';
            const includeA = opt === 'qa' || opt === 'a';
            const atEnd = opt === 'qe';

            if (includeA || atEnd) {
                if (window.isvisitor) {
                    Swal.fire({
                        icon: 'warning',
                        title: '未登录无法获取答案',
                        text: '当前处于未登录状态，组卷网不会返回答案和解析内容。请先登录后再打印答案，或选择“仅试题”。'
                    });
                    return;
                }

                clickShowAnswersButton();
                await waitForAnswerImagesLoaded();
            }

            performPrint(includeQ, includeA, atEnd);
        });
    }

    /* ==================== 等待答案与图片加载 ==================== */
    function waitForAnswerImagesLoaded(timeout = 20000) {
        return new Promise(resolve => {
            const start = Date.now();

            function check() {
                const opts = [...document.querySelectorAll('.tk-quest-item.quesroot .wrapper.quesdiv .exam-item__opt')];

                // 每道题的答案区需已渲染（包含 .item.answer 内容，或 .item.no-login / .item.quota-instuff）
                const allPopulated = opts.length > 0 && opts.every(opt => {
                    if (opt.querySelector('.item.no-login, .item.quota-instuff')) return true;
                    const ans = opt.querySelector('.item.answer');
                    return ans && ans.innerHTML.trim() !== '';
                });

                if (allPopulated) {
                    const imgs = [
                        ...document.querySelectorAll('.tk-quest-item.quesroot .exam-item__cnt img'),
                        ...document.querySelectorAll('.tk-quest-item.quesroot .exam-item__opt .item.answer img')
                    ];

                    if (imgs.every(img => img.complete)) {
                        console.log(`✅ 答案及图片加载完成（共 ${imgs.length} 张图片）`);
                        return resolve();
                    }
                }

                if (Date.now() - start > timeout) {
                    console.warn('⚠️ 答案或图片加载超时，继续打印');
                    return resolve();
                }

                requestAnimationFrame(check);
            }

            check();
        });
    }

    /* ==================== 执行打印 ==================== */
    function performPrint(includeQ, includeA, atEnd) {
        const old = document.getElementById('zujuanjs-reformatted-content');
        if (old) old.remove();

        const body = buildContent(includeQ, includeA, atEnd);
        document.body.appendChild(body);

        const cleanup = () => {
            body.remove();
        };
        window.addEventListener('afterprint', cleanup, { once: true });

        window.print();
    }

    function extractQuestionNumber(cnt, fallbackIndex) {
        const text = (cnt?.textContent || '').trim();
        const m = text.match(/^(\d+[\.\、]?)/);
        return m ? m[1] : `${fallbackIndex}.`;
    }

    function cleanAnswerClone(opt) {
        const clone = opt.cloneNode(true);
        clone.querySelector('.item.knowlegde')?.remove();
        clone.querySelector('.knowledge-box')?.remove();
        return clone;
    }

    function buildContent(includeQ, includeA, atEnd) {
        const root = document.createElement('div');
        root.id = 'zujuanjs-reformatted-content';

        const font = GM_getValue('questionFont', 'SimSun');
        const size = GM_getValue('questionSize', '14px');

        // 添加试卷标题
        const titleEl = document.querySelector('.exam-title .title-txt .txt');
        if (titleEl && titleEl.textContent.trim()) {
            const pageTitle = document.createElement('div');
            pageTitle.id = 'page-title';
            pageTitle.style.fontFamily = font;
            pageTitle.textContent = titleEl.textContent.trim();
            root.appendChild(pageTitle);
        }

        const answers = [];
        let qIndex = 0;

        document.querySelectorAll('.sec-title, .tk-quest-item.quesroot')
            .forEach(node => {
                if (node.classList.contains('sec-title')) {
                    if (!includeQ && atEnd) return;
                    const span = node.querySelector('span');
                    if (span) {
                        const t = document.createElement('div');
                        t.className = 'zujuanjs-section-title';
                        t.style.fontFamily = font;
                        t.textContent = span.textContent.trim();
                        root.appendChild(t);
                    }
                    return;
                }

                qIndex++;
                const wrap = node.querySelector('.wrapper.quesdiv');
                if (!wrap) return;

                const cnt = wrap.querySelector('.exam-item__cnt');
                const opt = wrap.querySelector('.exam-item__opt');
                const qNum = extractQuestionNumber(cnt, qIndex);

                if (includeQ) {
                    const q = document.createElement('div');
                    q.className = 'zujuanjs-question';
                    q.style.fontFamily = font;
                    q.style.fontSize = size;

                    if (cnt) q.appendChild(cnt.cloneNode(true));

                    if (opt) {
                        const cleanedOpt = cleanAnswerClone(opt);
                        if (includeA) {
                            q.appendChild(cleanedOpt);
                        } else if (atEnd) {
                            answers.push({ num: qNum, el: cleanedOpt });
                        }
                    }

                    root.appendChild(q);
                } else if (includeA && opt) {
                    // 仅答案模式：保留题号
                    const aWrap = document.createElement('div');
                    aWrap.className = 'zujuanjs-answer-item';
                    aWrap.style.fontFamily = font;
                    aWrap.style.fontSize = size;

                    const numEl = document.createElement('div');
                    numEl.className = 'zujuanjs-answer-num';
                    numEl.textContent = qNum;
                    aWrap.appendChild(numEl);
                    aWrap.appendChild(cleanAnswerClone(opt));

                    root.appendChild(aWrap);
                }
            });

        if (atEnd && answers.length) {
            const t = document.createElement('div');
            t.className = 'zujuanjs-section-title';
            t.style.fontFamily = font;
            t.textContent = '答案与解析';
            root.appendChild(t);

            answers.forEach(item => {
                const aWrap = document.createElement('div');
                aWrap.className = 'zujuanjs-answer-item';
                aWrap.style.fontFamily = font;
                aWrap.style.fontSize = size;

                const numEl = document.createElement('div');
                numEl.className = 'zujuanjs-answer-num';
                numEl.textContent = item.num;
                aWrap.appendChild(numEl);
                aWrap.appendChild(item.el);

                root.appendChild(aWrap);
            });
        }

        return root;
    }

    /* ==================== 展开答案 ==================== */
    function clickShowAnswersButton() {
        const cb = document.querySelector('#isshowAnswer') ||
            document.querySelector('.tklabel-checkbox.show-answer input');
        if (cb && cb.checked) return;

        const wrapper = document.querySelector('.tklabel-checkbox.show-answer');
        if (wrapper) {
            wrapper.click();
            return;
        }

        const label = document.querySelector('label[for="isshowAnswer"]');
        if (label) {
            label.click();
            return;
        }

        if (cb) cb.click();
    }

})();
