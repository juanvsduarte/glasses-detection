const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

app.post("/api/detection", (req, res) => {

    const { hasFace, hasGlasses } = req.body;

    console.log("Detectado:");
    console.log("Rosto:", hasFace);
    console.log("Óculos:", hasGlasses);

    res.json({
        status: "ok"
    });
});

const PORT = 3000;

app.listen(PORT, () => {
    console.log("Servidor rodando em http://localhost:3000");
});
