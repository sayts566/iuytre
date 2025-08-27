// Состояние и константы
const STORAGE_KEY = 'tictactoe_plus_v1';

// Аудио переменные
let audioCtx = null;
let masterGain = null;
let ambienceNode = null;
let birdsInterval = null;

const DEFAULT_STATE = {
    coins: 0,
    mode: 'ai-medium', // pvp | ai-easy | ai-medium | ai-hard
    boardTheme: 'default', // default | neo | gold
    piecesSkin: 'classic', // classic | neon | gold
    ownedSkins: {
        pieces: ['classic'],
        boards: ['default']
    },
    board: Array(9).fill(''),
    currentPlayer: 'X',
    isGameOver: false,
    winLine: [],
    sound: {
        enabled: true,
        volume: 0.4
    },
    kidsMode: true,
    adsEnabled: true
};

const SHOP_ITEMS = {
    pieces: [
        { id: 'classic', title: 'Классика', price: 0 },
        { id: 'neon', title: 'Неон', price: 120 },
        { id: 'gold', title: 'Золото', price: 240 },
        { id: 'pastel', title: 'Пастель', price: 0 },
    ],
    boards: [
        { id: 'default', title: 'Стандарт', price: 0 },
        { id: 'neo', title: 'Нео', price: 150 },
        { id: 'gold', title: 'Золото', price: 300 },
        { id: 'pastel', title: 'Пастель', price: 0 },
    ]
};

// Утилиты хранения
function loadState() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return { ...DEFAULT_STATE };
        const parsed = JSON.parse(raw);
        return { ...DEFAULT_STATE, ...parsed };
    } catch (e) {
        return { ...DEFAULT_STATE };
    }
}

function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// Глобальное состояние в памяти
let state = loadState();

// Элементы DOM (кешируем после загрузки документа)
let startMenu = null;
let gameSection = null;
let startGameBtn = null;
let openShopBtn = null;
let backToMenuBtn = null;
let boardEl = null;
let statusTextEl = null;
let coinsEl = null;
let resetBtn = null;
let shopBtn = null;
let shopModal = null;
let shopPieces = null;
let shopBoards = null;
let rewardBtn = null;

let pauseBtn = null;
let resumeBtn = null;
let authBtn = null;
let playerName = null;

function cacheDom() {
	startMenu = document.getElementById('startMenu');
	gameSection = document.getElementById('gameSection');
	startGameBtn = document.getElementById('startGameBtn');
	openShopBtn = document.getElementById('openShopBtn');
	backToMenuBtn = document.getElementById('backToMenuBtn');
	boardEl = document.getElementById('board');
	statusTextEl = document.getElementById('statusText');
	coinsEl = document.getElementById('coinsValue');
	resetBtn = document.getElementById('resetBtn');
	shopBtn = document.getElementById('shopBtn');
	shopModal = document.getElementById('shopModal');
	shopPieces = document.getElementById('shopPieces');
	shopBoards = document.getElementById('shopBoards');
	
	// Дополнительные элементы
	rewardBtn = document.getElementById('rewardBtn');
	
	pauseBtn = document.getElementById('pauseBtn');
	resumeBtn = document.getElementById('resumeBtn');
	authBtn = document.getElementById('authBtn');
	playerName = document.getElementById('playerName');
}



// Инициализация
function init() {
	cacheDom();
    attachModeButtons();
    attachActions();
    initYaGames();
    initVisibilityAudioHandling();
    preventLongTapSelection();
    ensureAudio();
    initScrollPrevention();
    // Детский режим закреплён по умолчанию
    state.kidsMode = true;
    state.boardTheme = 'pastel';
    state.piecesSkin = 'pastel';
    // Звук автоматически включён
    state.sound.enabled = true;
    state.sound.volume = 0.6;
    renderAll(); // Добавляем рендер игрового поля
    // Адаптируем UI для текущего устройства
    adaptUIForDevice();
    // Проверяем загрузку всех ресурсов перед вызовом LoadingAPI.ready()
    waitForResourcesLoaded();
    saveState();
}

function attachModeButtons() {
    document.querySelectorAll('[data-mode]').forEach(btn => {
        btn.addEventListener('click', () => {
            state.mode = btn.getAttribute('data-mode');
            resetGame();
            renderAll();
            saveState();
        });
    });
}

function attachActions() {
    // Кнопки меню
    startGameBtn.addEventListener('click', startGame);
    openShopBtn.addEventListener('click', () => openModal(shopModal));
    backToMenuBtn.addEventListener('click', backToMenu);
    
    // Кнопки игры
    resetBtn.addEventListener('click', () => {
        resetGame();
        renderAll();
        saveState();
    });

    shopBtn.addEventListener('click', () => openModal(shopModal));
    shopModal.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', () => closeModal(shopModal)));
    
    // Кнопка рекламы
    if (rewardBtn) {
        rewardBtn.addEventListener('click', showRewarded);
    }
    

    
    // Кнопка паузы
    if (pauseBtn) {
        pauseBtn.addEventListener('click', () => {
            pauseBtn.style.display = 'none';
            resumeBtn.style.display = 'inline-block';
            backToMenuBtn.style.display = 'inline-block';
            // Пауза игры
            if (masterGain) masterGain.gain.value = 0.0;
        });
    }
    
    // Кнопка возобновления
    if (resumeBtn) {
        resumeBtn.addEventListener('click', () => {
            pauseBtn.style.display = 'inline-block';
            resumeBtn.style.display = 'none';
            backToMenuBtn.style.display = 'none';
            // Возобновление игры
            if (masterGain) masterGain.gain.value = 0.6;
        });
    }
    
    // Кнопка возврата в меню из паузы
    if (backToMenuBtn) {
        backToMenuBtn.addEventListener('click', () => {
            backToMenu();
        });
    }
}

// Рендер
function renderAll() {
    renderCoins();
    renderBoardTheme();
    renderBoard();
    renderStatus();
    renderShop();
}

function renderCoins() {
    coinsEl.textContent = String(state.coins);
}

function renderBoardTheme() {
    const themeClass = `theme-${state.boardTheme}`;
    boardEl.className = `board ${themeClass}`;
}

function renderBoard() {
    boardEl.innerHTML = '';
    state.board.forEach((value, index) => {
        const cell = document.createElement('button');
        cell.className = 'cell';
        cell.setAttribute('aria-label', `Ячейка ${index + 1}`);
        if (state.isGameOver && state.winLine.includes(index)) {
            cell.classList.add('win');
        }
        cell.addEventListener('click', () => onCellClick(index));
        cell.innerHTML = renderPiece(value);
        if (state.isGameOver || value) cell.classList.add('disabled');
        boardEl.appendChild(cell);
    });
}

function renderPiece(value) {
    if (!value) return '';
    const skin = state.piecesSkin;
    if (skin === 'neon') return `<span class="piece-neon">${value}</span>`;
    if (skin === 'gold') return `<span class="piece-gold">${value}</span>`;
    if (skin === 'pastel') return `<span class="piece-pastel">${value}</span>`;
    return `<span class="piece-classic">${value}</span>`;
}

function renderStatus() {
    if (state.isGameOver) {
        if (state.winLine.length) {
            statusTextEl.textContent = `Победа: ${state.currentPlayer}`;
            playWin();
        } else {
            statusTextEl.textContent = 'Ничья';
            playDraw();
        }
    } else {
        statusTextEl.textContent = `Ход: ${state.currentPlayer}`;
    }
}

function renderShop() {
    // Фишки
    shopPieces.innerHTML = '';
    SHOP_ITEMS.pieces.forEach(item => {
        const owned = state.ownedSkins.pieces.includes(item.id);
        const equipped = state.piecesSkin === item.id;
        const card = document.createElement('div');
        card.className = 'shop-card';
        const preview = item.id === 'neon' ? `<span class="piece-neon">X</span>` : item.id === 'gold' ? `<span class="piece-gold">O</span>` : item.id === 'pastel' ? `<span class="piece-pastel">X</span>` : `<span class="piece-classic">X</span>`;
        card.innerHTML = `
            <div>
                <div class="shop-title">${item.title}</div>
                <div class="price"><span class="coin-icon">●</span>${item.price}</div>
            </div>
            <div style="display:flex; gap:8px; align-items:center;">
                <div class="preview">${preview}</div>
                ${owned ? `<button class="equip" data-equip-pieces="${item.id}">${equipped ? 'Экипировано' : 'Экипировать'}</button>` : `<button class="buy" data-buy-pieces="${item.id}">Купить</button>`}
            </div>
        `;
        shopPieces.appendChild(card);
    });

    // Темы
    shopBoards.innerHTML = '';
    SHOP_ITEMS.boards.forEach(item => {
        const owned = state.ownedSkins.boards.includes(item.id);
        const equipped = state.boardTheme === item.id;
        const card = document.createElement('div');
        card.className = 'shop-card';
        const previewCls = `preview board-${item.id}`;
        card.innerHTML = `
            <div>
                <div class="shop-title">${item.title}</div>
                <div class="price"><span class="coin-icon">●</span>${item.price}</div>
            </div>
            <div style="display:flex; gap:8px; align-items:center;">
                <div class="${previewCls}"></div>
                ${owned ? `<button class="equip" data-equip-board="${item.id}">${equipped ? 'Экипировано' : 'Экипировать'}</button>` : `<button class="buy" data-buy-board="${item.id}">Купить</button>`}
            </div>
        `;
        shopBoards.appendChild(card);
    });

    // Слушатели магазина
    shopPieces.querySelectorAll('[data-buy-pieces]').forEach(btn => btn.addEventListener('click', () => buySkin('pieces', btn.getAttribute('data-buy-pieces'))));
    shopBoards.querySelectorAll('[data-buy-board]').forEach(btn => btn.addEventListener('click', () => buySkin('boards', btn.getAttribute('data-buy-board'))));
    shopPieces.querySelectorAll('[data-equip-pieces]').forEach(btn => btn.addEventListener('click', () => equipSkin('pieces', btn.getAttribute('data-equip-pieces'))));
    shopBoards.querySelectorAll('[data-equip-board]').forEach(btn => btn.addEventListener('click', () => equipSkin('boards', btn.getAttribute('data-equip-board'))));
}

// Логика покупки/экипировки
function getItemById(type, id) {
    return SHOP_ITEMS[type].find(i => i.id === id);
}

function buySkin(type, id) {
    const item = getItemById(type, id);
    if (!item) return;
    if (state.ownedSkins[type].includes(id)) return;
    
    if (state.coins >= item.price) {
        // Покупка за внутриигровую валюту
    state.coins -= item.price;
        if (!state.ownedSkins[type].includes(id)) {
    state.ownedSkins[type].push(id);
        }
    if (type === 'pieces') state.piecesSkin = id;
    if (type === 'boards') state.boardTheme = id;
    saveState();
    renderAll();
        toast(`Скин ${id} куплен!`);
    } else if (window.ysdk && window.ysdk.getPayments && typeof window.ysdk.getPayments === 'function') {
        // Покупка через SDK
        try {
            window.ysdk.getPayments().then(payments => {
                payments.purchase({
                    id: `${type}_${id}`,
                    developerPayload: JSON.stringify({ type, id })
                }).then(() => {
                    if (!state.ownedSkins[type].includes(id)) {
                        state.ownedSkins[type].push(id);
                    }
                    if (type === 'pieces') state.piecesSkin = id;
                    if (type === 'boards') state.boardTheme = id;
                    saveState();
                    renderAll();
                    toast(`Скин ${id} куплен!`);
                }).catch(error => {
                    console.error('Ошибка покупки:', error);
                    toast('Ошибка покупки');
                });
            });
        } catch (e) {
            console.error('Ошибка SDK покупок:', e);
            toast('Ошибка SDK покупок');
        }
    } else {
        toast('Недостаточно монет');
    }
}

function equipSkin(type, id) {
    if (!state.ownedSkins[type].includes(id)) return;
    if (type === 'pieces') state.piecesSkin = id;
    if (type === 'boards') state.boardTheme = id;
    saveState();
    renderAll();
}

// Игровая логика
function onCellClick(index) {
    if (state.isGameOver || state.board[index]) return;
    state.board[index] = state.currentPlayer;
    playTick();
    const win = checkWin(state.board);
    if (win) {
        state.isGameOver = true;
        state.winLine = win.line;
        rewardForWin(state.currentPlayer);
        renderAll();
        saveState();
        scheduleAutoRestart();
        return;
    }
    if (state.board.every(Boolean)) {
        state.isGameOver = true;
        state.winLine = [];
        rewardForDraw();
        renderAll();
        saveState();
        scheduleAutoRestart();
        return;
    }
    state.currentPlayer = state.currentPlayer === 'X' ? 'O' : 'X';
    renderAll();
    saveState();
    if (isAiTurn()) {
        setTimeout(aiMove, 220);
    }
}

function isAiTurn() {
    return state.mode.startsWith('ai') && state.currentPlayer === 'O';
}

function resetGame() {
    state.board = Array(9).fill('');
    state.currentPlayer = 'X';
    state.isGameOver = false;
    state.winLine = [];
}

function checkWin(board) {
    const lines = [
        [0,1,2],[3,4,5],[6,7,8],
        [0,3,6],[1,4,7],[2,5,8],
        [0,4,8],[2,4,6]
    ];
    for (const line of lines) {
        const [a,b,c] = line;
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            return { player: board[a], line };
        }
    }
    return null;
}

// Награды
function rewardForWin(player) {
    const reward = 20;
    state.coins += reward;
    toast(`Победа! +${reward} монет`);
}

function rewardForDraw() {
    const reward = 5;
    state.coins += reward;
    toast(`Ничья. +${reward} монет`);
}

// ИИ
function aiMove() {
    const empty = state.board.map((v,i)=> v ? null : i).filter(i => i !== null);
    let moveIndex = null;
    if (state.mode === 'ai-easy') {
        moveIndex = empty[Math.floor(Math.random()*empty.length)];
    } else if (state.mode === 'ai-medium') {
        moveIndex = findWinningMove('O') ?? findBlockingMove('X') ?? empty[Math.floor(Math.random()*empty.length)];
    } else {
        moveIndex = minimaxBestMove();
    }
    if (moveIndex == null) return;
    state.board[moveIndex] = 'O';
    playTick();
    const win = checkWin(state.board);
    if (win) {
        state.isGameOver = true;
        state.winLine = win.line;
        renderAll();
        saveState();
        scheduleAutoRestart();
        return;
    }
    if (state.board.every(Boolean)) {
        state.isGameOver = true;
        state.winLine = [];
        renderAll();
        saveState();
        scheduleAutoRestart();
        return;
    }
    state.currentPlayer = 'X';
    renderAll();
    saveState();
}

function findWinningMove(player) {
    for (let i=0;i<9;i++) {
        if (!state.board[i]) {
            state.board[i] = player;
            const win = checkWin(state.board);
            state.board[i] = '';
            if (win && win.player === player) return i;
        }
    }
    return null;
}

function findBlockingMove(enemy) {
    return findWinningMove(enemy);
}

function minimaxBestMove() {
    const best = minimax(state.board.slice(), 'O', -Infinity, Infinity);
    return best.index;
}

function minimax(board, player, alpha, beta) {
    const win = checkWin(board);
    if (win) return { score: win.player === 'O' ? 10 : -10 };
    if (board.every(Boolean)) return { score: 0 };

    const nextPlayer = player === 'O' ? 'X' : 'O';
    let best = { index: null, score: player === 'O' ? -Infinity : Infinity };
    for (let i=0;i<9;i++) {
        if (!board[i]) {
            board[i] = player;
            const res = minimax(board, nextPlayer, alpha, beta);
            board[i] = '';
            if (player === 'O') {
                if (res.score > best.score) { best = { index: i, score: res.score }; }
                alpha = Math.max(alpha, res.score);
            } else {
                if (res.score < best.score) { best = { index: i, score: res.score }; }
                beta = Math.min(beta, res.score);
            }
            if (beta <= alpha) break;
        }
    }
    return best;
}

// UI helpers
function openModal(modal) {
    modal.setAttribute('aria-hidden', 'false');
}
function closeModal(modal) {
    modal.setAttribute('aria-hidden', 'true');
}
function toast(text) {
    const t = document.createElement('div');
    t.textContent = text;
    t.style.position = 'fixed';
    t.style.left = '50%';
    t.style.bottom = '24px';
    t.style.transform = 'translateX(-50%)';
    t.style.background = '#1b1f36';
    t.style.color = '#e9ecf1';
    t.style.padding = '10px 14px';
    t.style.border = '1px solid rgba(255,255,255,0.12)';
    t.style.borderRadius = '10px';
    t.style.zIndex = '9999';
    document.body.appendChild(t);
    setTimeout(()=>{ t.remove(); }, 1600);
}

// Функции для предотвращения прокрутки и долгого нажатия
function initScrollPrevention() {
    // Предотвращаем прокрутку на всех устройствах
    const preventScroll = (e) => {
        e.preventDefault();
        e.stopPropagation();
        return false;
    };
    
    // Предотвращаем прокрутку колесиком мыши
    document.addEventListener('wheel', preventScroll, { passive: false });
    
    // Предотвращаем прокрутку на мобильных устройствах
    document.addEventListener('touchmove', preventScroll, { passive: false });
    
    // Предотвращаем прокрутку стрелками
    document.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) {
            e.preventDefault();
        }
    });
    
    // Принудительно устанавливаем позицию прокрутки в начало
    window.scrollTo(0, 0);
    
    // Обработчики изменения размера окна и ориентации
    window.addEventListener('resize', () => {
        setTimeout(() => {
            adaptUIForDevice();
            renderAll();
            // Принудительно устанавливаем позицию прокрутки
            window.scrollTo(0, 0);
        }, 100);
    });
    
    // Обработчик изменения ориентации на мобильных устройствах
    window.addEventListener('orientationchange', () => {
        setTimeout(() => {
            adaptUIForDevice();
            renderAll();
            window.scrollTo(0, 0);
        }, 300); // Увеличиваем задержку для Android
    });
    
    // Дополнительный обработчик для Android
    if (/Android/i.test(navigator.userAgent)) {
        window.addEventListener('resize', () => {
            setTimeout(() => {
                adaptUIForDevice();
                renderAll();
                window.scrollTo(0, 0);
            }, 200);
        });
    }
    
    // Обработчик полноэкранного режима
    document.addEventListener('fullscreenchange', () => {
        setTimeout(() => {
            adaptUIForDevice();
            renderAll();
            window.scrollTo(0, 0);
            
            // Дополнительная проверка для Android
            if (/Android/i.test(navigator.userAgent)) {
                document.body.style.overflow = 'hidden';
                document.documentElement.style.overflow = 'hidden';
            }
            
            // Проверяем, вышел ли пользователь из полноэкранного режима
            if (!document.fullscreenElement && !document.webkitFullscreenElement && 
                !document.mozFullScreenElement && !document.msFullscreenElement) {
                // Выход из полноэкранного режима
                document.body.style.overflow = 'hidden';
                document.documentElement.style.overflow = 'hidden';
                
                // Принудительно обновляем размеры для корректного отображения
                const app = document.querySelector('.app');
                if (app) {
                    app.style.height = '100vh';
                    app.style.height = '100dvh';
                    app.style.maxHeight = '100vh';
                    app.style.maxHeight = '100dvh';
                    app.style.overflow = 'hidden';
                }
            }
        }, 300);
    });
    document.addEventListener('webkitfullscreenchange', () => {
        setTimeout(() => {
            adaptUIForDevice();
            renderAll();
            window.scrollTo(0, 0);
            
            // Дополнительная проверка для Android
            if (/Android/i.test(navigator.userAgent)) {
                document.body.style.overflow = 'hidden';
                document.documentElement.style.overflow = 'hidden';
            }
            
            // Проверяем, вышел ли пользователь из полноэкранного режима
            if (!document.fullscreenElement && !document.webkitFullscreenElement && 
                !document.mozFullScreenElement && !document.msFullscreenElement) {
                // Выход из полноэкранного режима
                document.body.style.overflow = 'hidden';
                document.documentElement.style.overflow = 'hidden';
                
                // Принудительно обновляем размеры для корректного отображения
                const app = document.querySelector('.app');
                if (app) {
                    app.style.height = '100vh';
                    app.style.height = '100dvh';
                    app.style.maxHeight = '100vh';
                    app.style.maxHeight = '100dvh';
                    app.style.overflow = 'hidden';
                }
            }
        }, 300);
    });
    document.addEventListener('mozfullscreenchange', () => {
        setTimeout(() => {
            adaptUIForDevice();
            renderAll();
            window.scrollTo(0, 0);
            
            // Дополнительная проверка для Android
            if (/Android/i.test(navigator.userAgent)) {
                document.body.style.overflow = 'hidden';
                document.documentElement.style.overflow = 'hidden';
            }
            
            // Проверяем, вышел ли пользователь из полноэкранного режима
            if (!document.fullscreenElement && !document.webkitFullscreenElement && 
                !document.mozFullScreenElement && !document.msFullscreenElement) {
                // Выход из полноэкранного режима
                document.body.style.overflow = 'hidden';
                document.documentElement.style.overflow = 'hidden';
                
                // Принудительно обновляем размеры для корректного отображения
                const app = document.querySelector('.app');
                if (app) {
                    app.style.height = '100vh';
                    app.style.height = '100dvh';
                    app.style.maxHeight = '100vh';
                    app.style.maxHeight = '100dvh';
                    app.style.overflow = 'hidden';
                }
            }
        }, 300);
    });
    document.addEventListener('MSFullscreenChange', () => {
        setTimeout(() => {
            adaptUIForDevice();
            renderAll();
            window.scrollTo(0, 0);
            
            // Дополнительная проверка для Android
            if (/Android/i.test(navigator.userAgent)) {
                document.body.style.overflow = 'hidden';
                document.documentElement.style.overflow = 'hidden';
            }
            
            // Проверяем, вышел ли пользователь из полноэкранного режима
            if (!document.fullscreenElement && !document.webkitFullscreenElement && 
                !document.mozFullScreenElement && !document.msFullscreenElement) {
                // Выход из полноэкранного режима
                document.body.style.overflow = 'hidden';
                document.documentElement.style.overflow = 'hidden';
                
                // Принудительно обновляем размеры для корректного отображения
                const app = document.querySelector('.app');
                if (app) {
                    app.style.height = '100vh';
                    app.style.height = '100dvh';
                    app.style.maxHeight = '100vh';
                    app.style.maxHeight = '100dvh';
                    app.style.overflow = 'hidden';
                }
            }
        }, 300);
    });
}

function preventLongTapSelection() {
    // Предотвращаем контекстное меню
    document.addEventListener('contextmenu', (e) => e.preventDefault());
    
    // Предотвращаем выделение текста
    document.addEventListener('selectstart', (e) => e.preventDefault());
    
    // Предотвращаем долгое нажатие на мобильных
    let longPressTimer;
    document.addEventListener('touchstart', (e) => {
        longPressTimer = setTimeout(() => e.preventDefault(), 500);
    });
    document.addEventListener('touchend', () => {
        clearTimeout(longPressTimer);
    });
    document.addEventListener('touchmove', () => {
        clearTimeout(longPressTimer);
    });
}

function initVisibilityAudioHandling() {
    // Обработка видимости страницы для аудио
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            if (masterGain) masterGain.gain.value = 0.0;
        } else {
            if (masterGain) masterGain.gain.value = 0.6;
        }
    });
}



// Инициализация SDK Яндекс Игр
function initYaGames() {
    // Корректная инициализация для среды Яндекс Игр, не мешает локальному запуску
    try {
        if (window.YaGames && typeof window.YaGames.init === 'function') {
            window.YaGames.init()
                .then(ysdk => {
                    console.log('Yandex SDK initialized');
                    window.ysdk = ysdk;
                    window.__ysdk = ysdk; // для совместимости
                    
                    // Инициализация после успешной загрузки SDK
                    updateAuthUi(null); // гостевой режим по умолчанию
                    // safeLoadingReady() теперь вызывается после загрузки всех ресурсов
                    setupPauseResumeHandlers();
                    detectLanguage();
                    // Попробуем прочитать облачные сохранения, если доступны
                    tryRestoreCloud();
                    // Восстанавливаем покупки из SDK
                    restorePurchases();
                })
                .catch(error => {
                    console.log('Yandex SDK initialization failed:', error);
            });
        }
    } catch (e) {
        console.log('Yandex SDK not available');
    }
}

// Функции меню
function startGame() {
    startMenu.style.display = 'none';
    gameSection.style.display = 'block';
    resetGame();
    renderAll();
    gameplayStart();
    
    // Запрашиваем полноэкранный режим с улучшенной поддержкой
    requestFullscreen();
    
    // Адаптируем UI для текущего устройства
    adaptUIForDevice();
}

function backToMenu() {
    gameSection.style.display = 'none';
    startMenu.style.display = 'flex';
    gameplayStop();
    
    // Выход из полноэкранного режима
    exitFullscreen();
    
    // Принудительно обновляем UI
    setTimeout(() => {
        adaptUIForDevice();
        renderAll();
        window.scrollTo(0, 0);
    }, 200);
}

// Старт
init();

// --------- АУДИО ---------
function ensureAudio() {
    if (audioCtx !== null) return;
    try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0.6; // Фиксированная громкость для детей
        masterGain.connect(audioCtx.destination);
        startAmbience();
    } catch (e) {
        // аудио недоступно
    }
}



function startAmbience() {
    if (!audioCtx || ambienceNode) return;
    
    // Создаем звук моря как мягкий ветер
    const bufferSize = 2 * audioCtx.sampleRate;
    const seaBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const output = seaBuffer.getChannelData(0);
    
    // Генерация звука моря как ветер: мягкие низкочастотные волны
    for (let i = 0; i < bufferSize; i++) {
        const time = i / audioCtx.sampleRate;
        
        // Основные волны (очень низкие частоты для ветра)
        const wave1 = Math.sin(2 * Math.PI * 0.2 * time) * 0.25;
        const wave2 = Math.sin(2 * Math.PI * 0.15 * time) * 0.2;
        
        // Медленные волны (для имитации дыхания ветра)
        const wave3 = Math.sin(2 * Math.PI * 0.08 * time) * 0.15;
        
        // Очень мягкий белый шум для естественности
        const whiteNoise = (Math.random() * 2 - 1) * 0.03;
        
        // Комбинируем все компоненты для мягкого звука ветра
        output[i] = (wave1 + wave2 + wave3 + whiteNoise) * 0.35;
    }

    const sea = audioCtx.createBufferSource();
    sea.buffer = seaBuffer;
    sea.loop = true;

    // Фильтр для придания звуку ветра естественности
    const lowpass = audioCtx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 800; // Более низкая частота для ветра
    lowpass.Q.value = 0.5; // Более мягкий фильтр

    // Модуляция для имитации дыхания ветра
    const lfo = audioCtx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.05; // очень медленная модуляция для ветра
    const lfoGain = audioCtx.createGain();
    lfoGain.gain.value = 150; // меньшая глубина модуляции
    lfo.connect(lfoGain).connect(lowpass.frequency);

    // Общий уровень звука ветра
    const seaGain = audioCtx.createGain();
    seaGain.gain.value = 0.1; // очень тихий, успокаивающий звук ветра

    sea.connect(lowpass).connect(seaGain).connect(masterGain);
    sea.start();
    lfo.start();
    ambienceNode = { sea, lfo, seaGain };
    
    // Только звук моря, без чаек
}

function stopAmbience() {
    if (!ambienceNode) return;
    try { ambienceNode.sea.stop(); } catch(e) {}
    try { ambienceNode.lfo.stop(); } catch(e) {}
    ambienceNode = null;
    if (birdsInterval) { clearInterval(birdsInterval); birdsInterval = null; }
}

function playTick() {
    if (!state.sound.enabled) return;
    ensureAudio();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(260, audioCtx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.2, audioCtx.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.12);
    osc.connect(gain).connect(masterGain);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.14);
}

function playWin() {
    if (!state.sound.enabled) return;
    ensureAudio();
    chord([523.25, 659.25, 783.99], 0.28, 0.25);
}

function playDraw() {
    if (!state.sound.enabled) return;
    ensureAudio();
    chord([392.00, 440.00], 0.2, 0.15);
}

function chord(freqs, duration, level) {
    const now = audioCtx.currentTime;
    const mix = audioCtx.createGain();
    mix.gain.value = level;
    mix.connect(masterGain);
    freqs.forEach((f, i) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.3, now + 0.02 + i*0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        o.connect(g).connect(mix);
        o.start(now);
        o.stop(now + duration + 0.02);
    });
}



// Функции для полноэкранного режима и адаптации UI
function requestFullscreen() {
    try {
        const elem = document.documentElement;
        if (elem.requestFullscreen) {
            elem.requestFullscreen();
        } else if (elem.webkitRequestFullscreen) {
            elem.webkitRequestFullscreen();
        } else if (elem.mozRequestFullScreen) {
            elem.mozRequestFullScreen();
        } else if (elem.msRequestFullscreen) {
            elem.msRequestFullscreen();
        }
    } catch (e) {
        console.log('Полноэкранный режим недоступен:', e);
    }
}

function exitFullscreen() {
    try {
        if (document.exitFullscreen) {
            document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
            document.webkitExitFullscreen();
        } else if (document.mozCancelFullScreen) {
            document.mozCancelFullScreen();
        } else if (document.msExitFullscreen) {
            document.msExitFullscreen();
        }
    } catch (e) {
        console.log('Ошибка выхода из полноэкранного режима:', e);
    }
    
    // Принудительно обновляем UI после выхода из полноэкранного режима
    setTimeout(() => {
        adaptUIForDevice();
        renderAll();
        // Принудительно устанавливаем позицию прокрутки
        window.scrollTo(0, 0);
        
        // Дополнительная проверка для Android
        if (/Android/i.test(navigator.userAgent)) {
            document.body.style.overflow = 'hidden';
            document.documentElement.style.overflow = 'hidden';
        }
        
        // Принудительно обновляем размеры для корректного отображения
        const app = document.querySelector('.app');
        if (app) {
            app.style.height = '100vh';
            app.style.height = '100dvh';
            app.style.maxHeight = '100vh';
            app.style.maxHeight = '100dvh';
            app.style.overflow = 'hidden';
        }
        
        // Дополнительная проверка для всех элементов
        const content = document.querySelector('.content');
        if (content) {
            content.style.height = '100%';
            content.style.maxHeight = '100%';
            content.style.overflow = 'hidden';
        }
        
        const gameSection = document.getElementById('gameSection');
        if (gameSection) {
            gameSection.style.height = '100%';
            gameSection.style.maxHeight = '100%';
            gameSection.style.overflow = 'hidden';
        }
    }, 400);
}

function adaptUIForDevice() {
    // Определяем тип устройства
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    const isAndroid = /Android/i.test(navigator.userAgent);
    const isLandscape = window.innerHeight < window.innerWidth;
    const isSmallScreen = window.innerHeight < 600;
    
    // Убираем все классы устройств
    document.body.classList.remove('mobile-device', 'desktop-device', 'mobile-landscape', 'android-device');
    
    // Адаптируем UI в зависимости от устройства
    if (isMobile) {
        // Мобильные устройства
        document.body.classList.add('mobile-device');
        if (isAndroid) {
            document.body.classList.add('android-device');
        }
        if (isLandscape && isSmallScreen) {
            document.body.classList.add('mobile-landscape');
        }
    } else {
        // Десктоп
        document.body.classList.add('desktop-device');
    }
    
    // Адаптируем размеры элементов
    const board = document.getElementById('board');
    if (board) {
        if (isMobile && isLandscape) {
            board.style.maxWidth = 'min(85vw, 350px)';
            board.style.padding = '12px';
        } else if (isMobile) {
            board.style.maxWidth = 'min(95vw, 400px)';
            board.style.padding = '16px';
        } else {
            board.style.maxWidth = 'min(90vw, 420px)';
            board.style.padding = '20px';
        }
    }
    
    // Адаптируем кнопки
    const buttons = document.querySelectorAll('.btn');
    buttons.forEach(btn => {
        if (isMobile) {
            btn.style.minHeight = '44px';
            btn.style.minWidth = '44px';
        } else {
            btn.style.minHeight = '40px';
            btn.style.minWidth = '40px';
        }
    });
    
    // Специальная адаптация для Android
    if (isAndroid) {
        // Увеличиваем размеры для Android
        const cells = document.querySelectorAll('.cell');
        cells.forEach(cell => {
            cell.style.minHeight = '50px';
            cell.style.minWidth = '50px';
        });
        
        // Увеличиваем размеры кнопок для Android
        const androidButtons = document.querySelectorAll('.btn');
        androidButtons.forEach(btn => {
            btn.style.minHeight = '48px';
            btn.style.minWidth = '48px';
            btn.style.fontSize = '16px';
        });
        
        // Специальная обработка для Android
        document.body.style.overflow = 'hidden';
        document.documentElement.style.overflow = 'hidden';
        
        // Принудительно устанавливаем размеры для Android
        const app = document.querySelector('.app');
        if (app) {
            app.style.height = '100vh';
            app.style.height = '100dvh';
            app.style.maxHeight = '100vh';
            app.style.maxHeight = '100dvh';
        }
    }
    
    // Принудительно обновляем позицию прокрутки
    window.scrollTo(0, 0);
    
    // Дополнительная проверка для предотвращения наложений
    setTimeout(() => {
        const allElements = document.querySelectorAll('*');
        allElements.forEach(el => {
            if (el.style.zIndex === 'auto' || !el.style.zIndex) {
                el.style.position = 'relative';
            }
        });
        
        // Дополнительная проверка для полноэкранного режима
        if (document.fullscreenElement || document.webkitFullscreenElement || 
            document.mozFullScreenElement || document.msFullscreenElement) {
            document.body.style.overflow = 'hidden';
            document.documentElement.style.overflow = 'hidden';
        }
    }, 100);
}

// Функции для монетизации
function showRewarded() {
    if (window.ysdk && window.ysdk.adv && typeof window.ysdk.adv.showRewardedVideo === 'function') {
        try {
            window.ysdk.adv.showRewardedVideo({
                callbacks: {
                    onOpen: () => {
                        // Реклама открылась
                    },
                    onRewarded: () => {
                        // Пользователь получил награду
                        state.coins += 10;
                        toast('+10 монет за рекламу!');
                        saveState();
                        renderAll();
                    },
                    onClose: () => {
                        // Реклама закрылась
                    },
                    onError: (error) => {
                        console.error('Ошибка рекламы:', error);
                        toast('Ошибка загрузки рекламы');
                    }
                }
            });
        } catch (e) {
            console.error('Ошибка показа рекламы:', e);
            toast('Ошибка показа рекламы');
        }
    } else {
        // Для локального тестирования
        state.coins += 10;
        toast('+10 монет за рекламу!');
        saveState();
        renderAll();
    }
}



function scheduleAutoRestart() {
    // Небольшая пауза, чтобы показать линию победы, затем перезапуск
    setTimeout(() => {
        // Показ рекламы между раундами для получения скинов
        if (window.__ysdk && window.__ysdk.adv && typeof window.__ysdk.adv.getFullscreenAdv === 'function') {
            try {
                window.__ysdk.adv.getFullscreenAdv({ 
                    callbacks: {
                        onClose: () => {
                            // Даём бонус за просмотр рекламы
                            const bonus = Math.floor(Math.random() * 3) + 1; // 1-3 монеты
                            state.coins += bonus;
                            toast(`За рекламу +${bonus} монет!`);
                            saveState();
                        }
                    }
                });
            } catch (e) {}
        }
        // Автосмена режима после каждого раунда: циклим medium -> hard
        const order = ['ai-medium','ai-hard'];
        const idx = order.indexOf(state.mode);
        state.mode = order[(idx + 1 + order.length) % order.length] || 'ai-medium';
        resetGame();
        renderAll();
        saveState();
    }, 1200);
}

// --------- ЯНДЕКС ИГРЫ: LoadingAPI / Gameplay / Pause-Resume ---------
function safeLoadingReady() {
    try {
        if (window.ysdk && window.ysdk.features && window.ysdk.features.LoadingAPI && typeof window.ysdk.features.LoadingAPI.ready === 'function') {
            console.log('Игра полностью загружена, вызываем LoadingAPI.ready()');
            window.ysdk.features.LoadingAPI.ready();
        }
    } catch (e) {
        console.error('Ошибка при вызове LoadingAPI.ready():', e);
    }
}

function gameplayStart() {
    try {
        const gp = window.ysdk && (window.ysdk.gameplay || (window.ysdk.features && window.ysdk.features.GameplayAPI));
        const start = gp && (gp.start || (gp.GameplayAPI && gp.GameplayAPI.start));
        if (typeof start === 'function') start.call(gp);
    } catch (e) {}
}

function gameplayStop() {
    try {
        const gp = window.ysdk && (window.ysdk.gameplay || (window.ysdk.features && window.ysdk.features.GameplayAPI));
        const stop = gp && (gp.stop || (gp.GameplayAPI && gp.GameplayAPI.stop));
        if (typeof stop === 'function') stop.call(gp);
    } catch (e) {}
}

function setupPauseResumeHandlers() {
    try {
        if (!window.ysdk || typeof window.ysdk.on !== 'function') return;
        window.ysdk.on('game_api_pause', () => {
            if (masterGain) { try { masterGain.gain.value = 0.0; } catch (e) {} }
        });
        window.ysdk.on('game_api_resume', () => {
            if (masterGain) { try { masterGain.gain.value = 0.6; } catch (e) {} }
        });
    } catch (e) {}
}

// Функция ожидания загрузки всех ресурсов
function waitForResourcesLoaded() {
    // Проверяем загрузку изображений
    const images = document.querySelectorAll('img');
    let imagesLoaded = 0;
    let totalImages = images.length;
    
    if (totalImages === 0) {
        // Если изображений нет, сразу вызываем ready
        callLoadingReady();
        return;
    }
    
    images.forEach(img => {
        if (img.complete) {
            imagesLoaded++;
        } else {
            img.addEventListener('load', () => {
                imagesLoaded++;
                if (imagesLoaded === totalImages) {
                    callLoadingReady();
                }
            });
            img.addEventListener('error', () => {
                imagesLoaded++;
                if (imagesLoaded === totalImages) {
                    callLoadingReady();
                }
            });
        }
    });
    
    // Если все изображения уже загружены
    if (imagesLoaded === totalImages) {
        callLoadingReady();
    }
}

// Вызов LoadingAPI.ready() только когда все готово
function callLoadingReady() {
    // Небольшая задержка для гарантии полной готовности UI
    setTimeout(() => {
        safeLoadingReady();
    }, 100);
}

// Недостающие функции для SDK
function updateAuthUi(player) {
    if (authBtn && playerName) {
        if (player && player.getUniqueID) {
            authBtn.style.display = 'none';
            playerName.textContent = player.getName() || 'Игрок';
            playerName.style.display = 'block';
        } else {
            authBtn.style.display = 'block';
            playerName.style.display = 'none';
        }
    }
}

function detectLanguage() {
    try {
        const lang = (window.ysdk && window.ysdk.environment && window.ysdk.environment.i18n && window.ysdk.environment.i18n.lang) || (navigator.language || 'ru').slice(0,2);
        document.documentElement.lang = lang;
    } catch (e) {}
}

async function tryRestoreCloud() {
    try {
        if (!window.ysdk || typeof window.ysdk.getPlayer !== 'function') return;
        // Без запроса прав – только если пользователь уже авторизован платформой
        const player = await window.ysdk.getPlayer({ scopes: false });
        if (player && typeof player.getData === 'function') {
            const data = await player.getData(['state']);
            if (data && data.state) {
                state = { ...state, ...data.state };
                renderAll();
            }
            window.ysdk.player = player; // кэшируем
        }
    } catch (e) {}
}

async function restorePurchases() {
    try {
        if (!window.ysdk || !window.ysdk.getPayments || typeof window.ysdk.getPayments !== 'function') return;
        
        const payments = await window.ysdk.getPayments();
        const purchases = await payments.getPurchases();
        
        if (purchases && purchases.length > 0) {
            purchases.forEach(purchase => {
                const [type, id] = purchase.id.split('_');
                if (type && id && !state.ownedSkins[type].includes(id)) {
                    state.ownedSkins[type].push(id);
                }
            });
            saveState();
            renderAll();
        }
    } catch (e) {}
}


