document.addEventListener('DOMContentLoaded', () => {
    // --- Elements ---
    const mainMenu = document.getElementById('main-menu');
    const gameScreen = document.getElementById('game-screen');
    const startBtn = document.getElementById('start-btn');
    const homeBtn = document.getElementById('home-btn');
    const soundBtn = document.getElementById('sound-btn');
    const soundIconOn = document.getElementById('sound-icon-on');
    const soundIconOff = document.getElementById('sound-icon-off');
    const volumeSlider = document.getElementById('volume-slider');
    const itemsContainer = document.getElementById('items-container');
    const dropZonesContainer = document.getElementById('drop-zones-container');
    const feedbackModal = document.getElementById('feedback-modal');
    const nextBtn = document.getElementById('next-btn');
    const repeatBtn = document.getElementById('repeat-btn');
    const questionText = document.getElementById('question-text'); // Soru metni elementi

    // --- Game State ---
    let currentLevel = 1;
    let isSoundOn = true;
    let volume = 1;
    let levelItems = [];
    let currentIndex = 0;
    let currentAudioContext = null;

    // --- Audio Assets ---
    const successAudio = new Audio('assets/wellDone.mp3');
    const interimAudios = [
        new Audio('assets/dogru.mp3'),
        new Audio('assets/boyleDevamEt.mp3'),
        new Audio('assets/cokİyiGidiyorsun.mp3')
    ];

    // Seslere uygun text özellikleri eklendi
    const assetPool = [{
            id: 'sq_big_blue',
            audio: 'assets/biggestAndSquare.mp3',
            color: '#42a5f5',
            shape: 'square',
            size: 'big',
            text: 'En büyük ve kare olanı kutuya götür.'
        },
        {
            id: 'star_big_red',
            audio: 'assets/biggestAndStar.mp3',
            color: '#ef5350',
            shape: 'star',
            size: 'big',
            text: 'En büyük yıldızı kutuya götür.'
        },
        {
            id: 'tri_small_blue',
            audio: 'assets/blueAndSmall.mp3',
            color: '#42a5f5',
            shape: 'triangle',
            size: 'small',
            text: 'Mavi ve küçük olanı kutuya götür.'
        },
        {
            id: 'hex_small_blue',
            audio: 'assets/blueAndSmallestandHexagon.mp3',
            color: '#42a5f5',
            shape: 'hexagon',
            size: 'small',
            text: 'En küçük mavi altıgeni kutuya götür.'
        },
        {
            id: 'hex_med_green',
            audio: 'assets/greenAndHexagon.mp3',
            color: '#66bb6a',
            shape: 'hexagon',
            size: 'medium',
            text: 'Yeşil altıgeni kutuya götür.'
        },
        {
            id: 'rect_big_green',
            audio: 'assets/greenAndRectangeAndBiggest.mp3',
            color: '#66bb6a',
            shape: 'rectangle',
            size: 'big',
            text: 'Yeşil, en büyük dikdörtgeni kutuya götür.'
        },
        {
            id: 'pent_med_orange',
            audio: 'assets/pentagonAndOrange.mp3',
            color: '#ffa726',
            shape: 'pentagon',
            size: 'medium',
            text: 'Turuncu beşgeni kutuya götür.'
        },
        {
            id: 'rect_med_purple',
            audio: 'assets/purpleAndRectangle.mp3',
            color: '#ab47bc',
            shape: 'rectangle',
            size: 'medium',
            text: 'Mor dikdörtgeni kutuya götür.'
        },
        {
            id: 'circ_small_red',
            audio: 'assets/SmallestAndRed.mp3',
            color: '#ef5350',
            shape: 'circle',
            size: 'small',
            text: 'En küçük kırmızı olanı kutuya götür.'
        },
        {
            id: 'sq_small_purple',
            audio: 'assets/smallestAndSquare.mp3',
            color: '#ab47bc',
            shape: 'square',
            size: 'small',
            text: 'En küçük kare olanı kutuya götür.'
        },
        {
            id: 'circ_big_yellow',
            audio: 'assets/yellowAndBig.mp3',
            color: '#ffca28',
            shape: 'circle',
            size: 'big',
            text: 'Sarı ve büyük olanı kutuya götür.'
        }
    ];

    startBtn.addEventListener('click', () => {
        mainMenu.classList.add('hidden');
        gameScreen.classList.remove('hidden');
        loadLevel(1);
    });

    homeBtn.addEventListener('click', () => location.reload());
    soundBtn.addEventListener('click', toggleSound);
    nextBtn.addEventListener('click', () => loadLevel(currentLevel + 1));

    // Handle Repeat Question
    repeatBtn.addEventListener('click', () => {
        currentIndex = 0;
        renderItems();
        setupNextStep();
    });

    function toggleSound() {
        isSoundOn = !isSoundOn;
        soundIconOn.classList.toggle('hidden', !isSoundOn);
        soundIconOff.classList.toggle('hidden', isSoundOn);
    }

    function stopAudio() {
        if (currentAudioContext) {
            currentAudioContext.pause();
            currentAudioContext.currentTime = 0;
            currentAudioContext = null;
        }
    }

    function playAudio(audioObj) {
        if (!isSoundOn) return;
        stopAudio();
        currentAudioContext = audioObj;
        currentAudioContext.volume = volume;
        currentAudioContext.play();
    }

    function generateLevelConfig(level) {
        const count = Math.min(2 + Math.floor(level / 5), 5);
        const shuffled = [...assetPool].sort(() => 0.5 - Math.random());
        return shuffled.slice(0, count).map(item => ({
            ...item,
            targetZone: Math.random() > 0.5 ? 'left' : 'right',
            instanceId: Math.random().toString(36).substr(2, 9)
        }));
    }

    function loadLevel(level) {
        currentLevel = level;
        currentIndex = 0;
        levelItems = generateLevelConfig(level);
        renderItems();
        setupNextStep();
    }

function renderItems() {
        itemsContainer.innerHTML = '';
        dropZonesContainer.innerHTML = ''; 
        feedbackModal.classList.add('hidden');

        levelItems.forEach((item, index) => {
            const el = document.createElement('div');
            el.className = `draggable-item shape ${item.shape}`;
            
            // Görünmeme hatasının çözümü: Sadece rengi atıyoruz.
            // CSS'teki clip-path zaten üçgen ve diğer şekillerin formunu veriyor.
            el.style.backgroundColor = item.color;
            el.dataset.instanceId = item.instanceId;

            // px yazılarını kaldırıp direkt sayısal değer verdik ki matematiksel işlem yapabilelim
            const sizeMap = { 'big': 100, 'medium': 80, 'small': 60 };
            const baseSize = sizeMap[item.size];
            
            el.style.width = `${baseSize}px`;

            // DÜZELTME: Şekil dikdörtgen ise yüksekliği genişliğe oranla (CSS'teki 3/2 oranına uyumlu olarak) veriyoruz.
            // Değilse (kare, daire, yıldız vb.) yükseklik ve genişlik eşit (1/1) kalıyor.
            if (item.shape === 'rectangle') {
                el.style.height = `${baseSize * (2 / 3)}px`; 
            } else {
                el.style.height = `${baseSize}px`;
            }

            el.addEventListener('mousedown', dragStart);
            el.addEventListener('touchstart', dragStart, { passive: false });
            itemsContainer.appendChild(el);

            const zone = document.createElement('div');
            zone.className = 'drop-zone';
            zone.dataset.zone = `zone-${item.instanceId}`; 
            item.targetZone = `zone-${item.instanceId}`; 
            
            dropZonesContainer.appendChild(zone);
        });
    }

    function clearGuidance() {
        document.querySelectorAll('.drop-zone').forEach(z => {
            z.classList.remove('target-flash');
            const arrow = z.querySelector('.guide-arrow');
            if (arrow) arrow.remove();
        });
    }

    function setupNextStep() {
        clearGuidance();

        if (currentIndex < levelItems.length) {
            const currentItem = levelItems[currentIndex];
            const targetZone = document.querySelector(`[data-zone="${currentItem.targetZone}"]`);

            // Ekrandaki yazıyı o anki nesnenin sesli komutuna göre güncelliyoruz.
            questionText.innerText = currentItem.text;

            if (targetZone) {
                targetZone.classList.add('target-flash');
                const arrow = document.createElement('div');
                arrow.className = 'guide-arrow';
                arrow.innerHTML = '↓';
                targetZone.appendChild(arrow);
            }

            playAudio(new Audio(currentItem.audio));
        } else {
            setTimeout(() => {
                playAudio(successAudio);
                feedbackModal.classList.remove('hidden');
            }, 500);
        }
    }

    // --- Drag Logic ---
    let activeEl = null;
    let startX, startY, initialLeft, initialTop;

    function dragStart(e) {
        activeEl = e.target.closest('.draggable-item');
        if (!activeEl || activeEl.dataset.instanceId !== levelItems[currentIndex].instanceId) return;

        const clientX = e.type.includes('touch') ? e.touches[0].clientX : e.clientX;
        const clientY = e.type.includes('touch') ? e.touches[0].clientY : e.clientY;
        const rect = activeEl.getBoundingClientRect();

        startX = clientX;
        startY = clientY;
        initialLeft = rect.left;
        initialTop = rect.top;

        activeEl.style.position = 'fixed';
        activeEl.style.zIndex = '1000';

        document.addEventListener('mousemove', dragMove);
        document.addEventListener('mouseup', dragEnd);
        document.addEventListener('touchmove', dragMove, {
            passive: false
        });
        document.addEventListener('touchend', dragEnd);
    }

    function dragMove(e) {
        if (!activeEl) return;
        const clientX = e.type.includes('touch') ? e.touches[0].clientX : e.clientX;
        const clientY = e.type.includes('touch') ? e.touches[0].clientY : e.clientY;
        activeEl.style.left = (initialLeft + (clientX - startX)) + 'px';
        activeEl.style.top = (initialTop + (clientY - startY)) + 'px';
    }

    function dragEnd(e) {
        if (!activeEl) return;
        const clientX = e.type.includes('touch') ? e.changedTouches[0].clientX : e.clientX;
        const clientY = e.type.includes('touch') ? e.changedTouches[0].clientY : e.clientY;

        activeEl.style.display = 'none';
        const dropTarget = document.elementFromPoint(clientX, clientY)?.closest('.drop-zone');
        activeEl.style.display = 'block';

        const currentTargetData = levelItems[currentIndex];

        if (dropTarget && dropTarget.dataset.zone === currentTargetData.targetZone) {
            clearGuidance();

            dropTarget.appendChild(activeEl);
            activeEl.style.position = 'static';
            activeEl.style.margin = '5px';
            currentIndex++;

            if (currentIndex < levelItems.length) {
                const randomInterim = interimAudios[Math.floor(Math.random() * interimAudios.length)];
                playAudio(randomInterim);

                setTimeout(setupNextStep, 1000);
            } else {
                setupNextStep(); 
            }
        } else {
            activeEl.style.position = 'static';
            itemsContainer.appendChild(activeEl);
        }

        activeEl = null;
        document.removeEventListener('mousemove', dragMove);
        document.removeEventListener('mouseup', dragEnd);
        document.removeEventListener('touchmove', dragMove);
        document.removeEventListener('touchend', dragEnd);
    }
});