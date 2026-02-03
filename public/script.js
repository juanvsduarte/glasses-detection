const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const statusDiv = document.getElementById("status");

canvas.width = 640;
canvas.height = 480;

let lastSend = 0;

const faceMesh = new FaceMesh({
    locateFile: file =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`
});

faceMesh.setOptions({
    maxNumFaces: 1,
    refineLandmarks: true
});

// Carregar modelo MobileNet
let mobilenetModel = null;
mobilenet.load().then(model => {
    console.log("MobileNet carregado!");
    mobilenetModel = model;
});

let lastAiCheck = 0;
let aiHasGlasses = false;

faceMesh.onResults(async results => {

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    let hasFace = false;
    let hasGlasses = false;

    if (results.multiFaceLandmarks.length > 0) {

        hasFace = true;

        const landmarks = results.multiFaceLandmarks[0];

        // Desenhar pontos de referência
        drawPoint(landmarks[33]);
        drawPoint(landmarks[263]);
        drawPoint(landmarks[1]);

        // --- DETECÇÃO VIA AI (MobileNet) ---
        // Executar apenas a cada 1 segundo para não travar
        const now = Date.now();
        if (now - lastAiCheck > 1000 && mobilenetModel) {
            lastAiCheck = now;
            aiHasGlasses = await detectGlassesAI(landmarks);
        }
        
        hasGlasses = aiHasGlasses;

        statusDiv.innerText = hasGlasses
            ? `EPI DETECTADO ✅ (Seguro)`
            : "⚠️ SEM EPI (Perigo)";
            
        // Visualizar ROI da AI
        drawAiRoi(landmarks);
    }
    else {
        statusDiv.innerText = "Nenhum rosto detectado";
    }

    sendToBackend(hasFace, hasGlasses);
});

async function detectGlassesAI(landmarks) {
    // Definir ROI para AI (Olhos + Nariz + Testa)
    // Precisamos de uma imagem que pareça "alguém de óculos" ou "óculos"
    
    const top = landmarks[10];      // Testa
    const bottom = landmarks[1];    // Ponta do nariz
    const left = landmarks[234];    // Bochecha esq
    const right = landmarks[454];   // Bochecha dir

    if (!top || !bottom || !left || !right) return false;

    const x1 = Math.floor(left.x * canvas.width);
    const x2 = Math.floor(right.x * canvas.width);
    const y1 = Math.floor(top.y * canvas.height);
    const y2 = Math.floor(bottom.y * canvas.height);

    const width = x2 - x1;
    const height = y2 - y1;

    // Margem de segurança
    if (width <= 0 || height <= 0) return false;

    try {
        // Extrair imagem da região do rosto
        // Criar canvas temporário
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = width;
        tempCanvas.height = height;
        const tempCtx = tempCanvas.getContext('2d');
        
        // Desenhar vídeo cropado
        tempCtx.drawImage(video, x1, y1, width, height, 0, 0, width, height);

        // Classificar com MobileNet
        const predictions = await mobilenetModel.classify(tempCanvas);
        
        console.log("AI Predictions:", predictions);

        // Verificar se alguma das top 3 classes é relacionada a óculos
        const glassesKeywords = ['sunglasses', 'sunglass', 'spectacles', 'eyeglasses', 'shades', 'goggles'];
        
        const found = predictions.some(p => 
            glassesKeywords.some(keyword => p.className.toLowerCase().includes(keyword))
        );

        return found;

    } catch (e) {
        console.error("Erro AI:", e);
        return false;
    }
}

function drawAiRoi(landmarks) {
    const top = landmarks[10];
    const bottom = landmarks[1];
    const left = landmarks[234];
    const right = landmarks[454];
    
    if (!top || !bottom || !left || !right) return;

    const x = Math.floor(left.x * canvas.width);
    const y = Math.floor(top.y * canvas.height);
    const w = Math.floor((right.x - left.x) * canvas.width);
    const h = Math.floor((bottom.y - top.y) * canvas.height);

    ctx.strokeStyle = "blue";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = "blue";
    ctx.fillText("AI Vision Area", x, y - 5);
}

// Função antiga removida/substituída pela AI
function drawPoint(p) {
    ctx.beginPath();
    ctx.arc(p.x * canvas.width, p.y * canvas.height, 4, 0, 2 * Math.PI);
    ctx.fill();
}

function sendToBackend(hasFace, hasGlasses) {

    const now = Date.now();

    if (now - lastSend < 2000) return;

    lastSend = now;

    fetch("/api/detection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            hasFace,
            hasGlasses
        })
    });
}

const camera = new Camera(video, {
    onFrame: async () => {
        await faceMesh.send({ image: video });
    },
    width: 640,
    height: 480
});

camera.start();
