/* UI MANAGER */

// Background Change Function
function changeBackground(bgValue) {
    const body = document.body;

    // 1. CSS BACKGROUND CHANGE (Web Site Appearance)
    if (bgValue === 'none') {
        body.style.backgroundImage = 'none';
    } else if (bgValue === 'bg1') {
        body.style.backgroundImage = "url('haring-bg-1.jpg')";
    } else if (bgValue === 'bg2') {
        body.style.backgroundImage = "url('haring-bg-2.jpg')";
    }

    // 2. MANAGE SAVE BUTTON AVAILABILITY
    updateSaveModeAvailability(bgValue);

    // 3. INFORM SKETCH.JS
    if (typeof setSketchBgMode === 'function') {
        setSketchBgMode(bgValue);
    }
}

// Manage Availability of Save Options
function updateSaveModeAvailability(bgValue) {
    const segRadio = document.querySelector('input[name="saveMode"][value="segmentation"]');
    const bgSelfieRadio = document.querySelector('input[name="saveMode"][value="bg_selfie"]');
    const stdRadio = document.querySelector('input[name="saveMode"][value="standard"]');
    
    // If 'none' (Camera) is selected, only allow standard save
    if (bgValue === 'none') {
        segRadio.disabled = true;
        bgSelfieRadio.disabled = true;
        stdRadio.checked = true;
        
        // Visual feedback
        segRadio.parentElement.style.opacity = "0.5";
        bgSelfieRadio.parentElement.style.opacity = "0.5";
        
        // Sketch modunu da sıfırla
        if (typeof setSketchSaveMode === 'function') {
            setSketchSaveMode('standard');
        }
    } else {
        // If a pattern is selected, enable other modes
        segRadio.disabled = false;
        bgSelfieRadio.disabled = false;
        
        segRadio.parentElement.style.opacity = "1";
        bgSelfieRadio.parentElement.style.opacity = "1";
    }
}

// Trigger Save Function
function saveWithLogos() {
    // Get currently selected save mode
    const selectedMode = document.querySelector('input[name="saveMode"]:checked').value;

    if (typeof triggerSaveSnapshot === 'function') {
        // Tell Sketch.js to prepare this specific frame next draw loop
        triggerSaveSnapshot(selectedMode);
    } else {
        console.error("sketch.js is not loaded or triggerSaveSnapshot is missing.");
    }
}

// Finalize Save (Add Logos and Download)
// This function is called by sketch.js after capturing the frame
function finalizeAndSave(pgSource, saveMode, bgImageObj) {
    let finalWidth = pgSource.width;
    let finalHeight = pgSource.height;
    
    // Eğer "Arka Planlı Selfie" seçiliyse, tuval boyutunu büyüt (Örn: 1920x1080)
    if (saveMode === 'bg_selfie') {
        finalWidth = 1920; 
        finalHeight = 1080;
    }

    // Create a new graphics buffer for final composition
    let pg = createGraphics(finalWidth, finalHeight);
    
    // --- 1. ARKA PLANI VE CANVAS'I ÇİZME ---
    
    if (saveMode === 'bg_selfie' && bgImageObj) {
        // A. Arka plan resmini tam ekran döşe
        pg.image(bgImageObj, 0, 0, finalWidth, finalHeight);
        
        // B. Kullanıcı görüntüsünü (pgSource) merkeze koy
        let cx = (finalWidth - pgSource.width) / 2;
        let cy = (finalHeight - pgSource.height) / 2;
        
        pg.push();
        pg.rectMode(CORNER);
        pg.fill(0); // Siyah çerçeve gölgesi
        pg.rect(cx + 10, cy + 10, pgSource.width, pgSource.height);
        pg.stroke(0);
        pg.strokeWeight(6);
        pg.image(pgSource, cx, cy); // Asıl görüntüyü çiz
        pg.noFill();
        pg.rect(cx, cy, pgSource.width, pgSource.height); // Çerçeve çizgisi
        pg.pop();
        
    } else {
        // Standart veya Segmentation modu: Direkt görüntüyü kullan
        pg.image(pgSource, 0, 0);
    }
    
    // --- 2. LOGOLARI ÇİZME ---
    
    let ctx = pg.drawingContext;
    let width = pg.width;
    
    // Logo Dimensions and Positioning (Top Right)
    let logoSize = 100;
    let padding = 40;
    let gap = 20;
    
    let artorithmX = width - padding - logoSize;
    let separatorX = artorithmX - (gap / 2) - 10;
    let guguX = separatorX - (gap / 2) - 10 - logoSize;
    let yPos = padding;

    // --- GUGU Logo ---
    ctx.save();
    ctx.beginPath();
    ctx.arc(guguX + logoSize / 2, yPos + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 10;
    ctx.fillStyle = 'white'; ctx.fill();
    ctx.clip();
    if (typeof imgGugu !== 'undefined' && imgGugu) {
        ctx.drawImage(imgGugu.canvas, guguX, yPos, logoSize, logoSize);
    }
    ctx.restore();

    // --- Separator Line ---
    ctx.save();
    ctx.strokeStyle = "white"; 
    ctx.lineWidth = 4; 
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 5;
    ctx.beginPath(); 
    ctx.moveTo(separatorX, yPos + 10); 
    ctx.lineTo(separatorX, yPos + logoSize - 10); 
    ctx.stroke();
    ctx.restore();

    // --- ARTORITHM Logo ---
    ctx.save();
    ctx.beginPath();
    ctx.arc(artorithmX + logoSize / 2, yPos + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 10;
    ctx.fillStyle = 'white'; ctx.fill();
    ctx.clip();
    if (typeof imgArtorithm !== 'undefined' && imgArtorithm) {
        ctx.drawImage(imgArtorithm.canvas, artorithmX, yPos, logoSize, logoSize);
    }
    ctx.restore();

    // Generate filename and save
    let timestamp = year() + nf(month(), 2) + nf(day(), 2) + "_" + nf(hour(), 2) + nf(minute(), 2) + nf(second(), 2);
    save(pg, 'haring_puppet_' + timestamp + '.png');
    pg.remove();
}

// --- YENİ EKLENEN KISIM: Radyo Butonlarını Dinle ---
// Sayfa yüklendiğinde ve kullanıcı butona bastığında sketch.js'e haber ver
document.addEventListener('DOMContentLoaded', () => {
    const saveRadios = document.querySelectorAll('input[name="saveMode"]');
    saveRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            if (typeof setSketchSaveMode === 'function') {
                setSketchSaveMode(e.target.value);
            }
        });
    });
});