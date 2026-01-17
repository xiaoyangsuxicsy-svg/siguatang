// 1. 卡牌库 (增加了更多样化的基础卡供选择)
const MASTER_CARDS = [
    { id: 0, name: "结婚了", type: "婚育", p_dmg: 4, s_cost: 2 },
    { id: 1, name: "刚生了", type: "婚育", p_dmg: 5, s_cost: 3 },
    { id: 2, name: "考上公务员了", type: "事业", p_dmg: 4, s_cost: 2 },
    { id: 3, name: "刚升了总经理", type: "事业", p_dmg: 5, s_cost: 3 },
    { id: 4, name: "哈哈这鸡汤真好喝", type: "话术", p_dmg: 0, s_cost: 0 },
    { id: 5, name: "明年一定努力", type: "话术", p_dmg: 1, s_cost: 1 },
    { id: 6, name: "我还在努力学习", type: "话术", p_dmg: 1, s_cost: 0 },
    { id: 7, name: "其实我也很焦虑", type: "话术", p_dmg: 2, s_cost: 1 }
];

const RELATIVES = [
    { name: "二姨", avatar: "👩", patience: 7, questions: ["找对象了没？", "什么时候生孩子？"] },
    { name: "三叔", avatar: "👨", patience: 8, questions: ["工作怎么样？", "买房了吗？"] },
    { name: "王大妈", avatar: "👵", patience: 10, questions: ["还没编制啊？", "工资发多少？"] }
];

// 游戏核心状态：增加了抽牌、手牌、弃牌逻辑
let state = {
    deck: [],       // 玩家选出的 6 张初始卡
    drawPile: [],   // 抽牌堆
    hand: [],       // 当前手牌
    discardPile: [],// 弃牌堆
    relIdx: 0,
    patience: 0,
    stress: 0,
    turn: 1,
    timer: null,
    isGameOver: false
};

// --- 第一阶段：选卡界面 ---
function initSelection() {
    state.deck = [];
    const pool = document.getElementById('pool-display');
    pool.innerHTML = '';
    MASTER_CARDS.forEach(card => {
        const el = document.createElement('div');
        el.className = 'selectable-card';
        const tagClass = card.type === '婚育' ? 'tag-marriage' : (card.type === '事业' ? 'tag-career' : 'tag-talk');
        el.innerHTML = `<span class="card-tag ${tagClass}">${card.type}</span><div style="font-weight:bold; font-size:13px">${card.name}</div><div style="font-size:10px; color:#aaa">耐心-${card.p_dmg+1} | 压力+${card.s_cost}</div>`;
        el.onclick = () => {
            const idx = state.deck.findIndex(c => c.instanceId === card.id); // 简单演示用 id
            if (state.deck.length < 6) {
                // 允许选重复的，所以直接 push
                state.deck.push({...card, instanceId: Date.now() + Math.random()}); 
                el.style.borderColor = "var(--gold)";
            } else {
                alert("已选满6张卡！点击开始吧");
            }
            updateSelectionUI();
        };
        pool.appendChild(el);
    });
    updateSelectionUI();
}

function updateSelectionUI() {
    const btn = document.getElementById('start-game-btn');
    document.getElementById('selection-status').innerText = `已选择: ${state.deck.length} / 6`;
    btn.disabled = state.deck.length < 6;
    btn.className = state.deck.length === 6 ? 'active-btn' : 'disabled-btn';
}

// --- 第二阶段：卡组运行逻辑 ---

function startGame() {
    document.getElementById('selection-screen').classList.add('hidden');
    document.getElementById('game-container').classList.remove('hidden');
    
    // 初始化抽牌堆 (洗牌)
    state.drawPile = [...state.deck].sort(() => Math.random() - 0.5);
    state.hand = [];
    state.discardPile = [];
    state.stress = 0;
    state.relIdx = 0;
    state.isGameOver = false;

    // 初始抽 3 张
    for(let i=0; i<3; i++) drawCard();
    
    loadRelative();
}

function drawCard() {
    // 如果抽牌堆空了，把弃牌堆洗回抽牌堆
    if (state.drawPile.length === 0) {
        if (state.discardPile.length === 0) return; // 没牌了
        state.drawPile = [...state.discardPile].sort(() => Math.random() - 0.5);
        state.discardPile = [];
    }
    if (state.hand.length < 3) {
        state.hand.push(state.drawPile.pop());
    }
    updateDeckCounts();
}

function updateDeckCounts() {
    document.getElementById('draw-count').innerText = `抽牌堆: ${state.drawPile.length}`;
    document.getElementById('discard-count').innerText = `弃牌堆: ${state.discardPile.length}`;
}

function loadRelative() {
    if (state.relIdx >= RELATIVES.length) { showEnding("WIN"); return; }
    const rel = RELATIVES[state.relIdx];
    state.patience = rel.patience; 
    state.turn = 1;
    document.getElementById('relative-avatar').innerText = rel.avatar;
    document.getElementById('relative-name').innerText = rel.name;
    startRound();
}

function startRound() {
    if (state.isGameOver) return;
    const rel = RELATIVES[state.relIdx];
    document.getElementById('q-text').innerText = rel.questions[Math.floor(Math.random() * rel.questions.length)];
    document.getElementById('turn-counter').innerText = `第 ${state.relIdx + 1}/3 位亲戚 | 回合: ${state.turn}`;
    updateUI();
    renderHand();
    resetTimer();
}

function renderHand() {
    const handEl = document.getElementById('hand-display');
    handEl.innerHTML = '';
    state.hand.forEach((card, index) => {
        const el = document.createElement('div');
        el.className = 'card';
        el.draggable = true;
        el.innerHTML = `<div><div style="font-size:9px; color:#888">${card.type}</div><div style="font-weight:bold; font-size:12px">${card.name}</div></div><div style="font-size:10px; color:#e67e22">耐心-${card.p_dmg+1} | 压力+${card.s_cost}</div>`;
        
        el.addEventListener('dragstart', (e) => {
            el.classList.add('dragging');
            e.dataTransfer.setData('handIdx', index);
        });
        el.addEventListener('dragend', () => el.classList.remove('dragging'));
        handEl.appendChild(el);
    });
}

// 投放区逻辑
const dropZone = document.getElementById('drop-zone');
dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('drag-over'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    const handIdx = parseInt(e.dataTransfer.getData('handIdx'));
    playCardFromHand(handIdx);
});

function playCardFromHand(idx) {
    if (state.isGameOver) return;
    clearInterval(state.timer);
    
    const card = state.hand[idx];
    
    // 1. 结算数值
    state.patience -= (card.p_dmg + 1);
    state.stress += card.s_cost;
    if (state.turn >= 4) state.stress += 1;
    state.turn++;

    // 2. 移动卡片：手牌 -> 弃牌堆
    state.discardPile.push(state.hand.splice(idx, 1)[0]);

    // 3. 补一张牌：抽牌堆 -> 手牌
    drawCard();

    // 4. 检查状态
    if (state.stress >= 10) {
        state.stress = 10;
        showEnding("FAIL");
    } else if (state.patience <= 0) {
        state.relIdx++;
        updateUI();
        setTimeout(loadRelative, 600);
    } else {
        updateUI();
        setTimeout(startRound, 400);
    }
}

function resetTimer() {
    let timeLeft = 20;
    document.getElementById('timer-num').innerText = timeLeft;
    clearInterval(state.timer);
    state.timer = setInterval(() => {
        timeLeft--;
        document.getElementById('timer-num').innerText = timeLeft;
        if (timeLeft <= 0) { showEnding("FAIL"); }
    }, 1000);
}

function updateUI() {
    const rel = RELATIVES[state.relIdx];
    const maxP = rel ? rel.patience : 10;
    document.getElementById('stress-fill').style.width = (state.stress * 10) + '%';
    document.getElementById('patience-fill').style.width = Math.max(0, (state.patience / maxP) * 100) + '%';
}

function showEnding(result) {
    state.isGameOver = true;
    clearInterval(state.timer);
    const screen = document.getElementById('end-screen');
    screen.classList.remove('hidden');
    
    const l1 = document.getElementById('end-line-1');
    const l2 = document.getElementById('end-line-2');
    const joke = document.getElementById('failure-joke');
    
    if (result === "FAIL") {
        l1.innerText = "掀桌而起"; l1.className = "text-red";
        l2.innerText = "问问问，问个屁！这饭老子不吃了！";
        joke.classList.remove('hidden');
    } else {
        l1.innerText = "优雅完胜"; l1.className = "text-green";
        l2.innerText = "三位亲戚全被你耗走了。喝着手里的丝瓜汤，你感到了前所未有的宁静。";
        joke.classList.add('hidden');
    }
    document.getElementById('final-stat').innerText = `最终击退亲戚：${state.relIdx} 名`;
}

function backToMenu() {
    document.getElementById('game-container').classList.add('hidden');
    document.getElementById('end-screen').classList.add('hidden');
    document.getElementById('selection-screen').classList.remove('hidden');
    initSelection();
}

// 首次运行
initSelection();