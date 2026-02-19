export default function handler(req, res) {
  // Configuração de CORS para permitir requisições do frontend
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  // Responder imediatamente a requisições OPTIONS (Preflight)
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method === 'POST') {
    const { hasFace, hasGlasses } = req.body;
    
    // Logs aparecerão no dashboard da Vercel em "Function Logs"
    console.log("--- NOVO REGISTRO ---");
    console.log("Data:", new Date().toISOString());
    console.log("Rosto Detectado:", hasFace);
    console.log("EPI (Óculos):", hasGlasses ? "SIM" : "NÃO");
    console.log("---------------------");
    
    res.status(200).json({ 
        status: "ok",
        received: { hasFace, hasGlasses }
    });
  } else {
    res.status(405).json({ error: "Method not allowed" });
  }
}