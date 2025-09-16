import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import multer from "multer";
import axios from "axios";
import PDFDocument from "pdfkit";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT ? Number(process.env.PORT) : 8080;
const ML_URL = process.env.ML_URL || "http://ml-service:8000";

const storage = multer.memoryStorage();
const upload = multer({ storage });

const history = [];

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

// Accept JSON payload with features and optional fileName, proxy to ML service
app.post("/api/predict", async (req, res) => {
  try {
    const { gc_content, at_content, mutation_flag, kmer_frequency, file_name } = req.body ?? {};
    if (
      typeof gc_content !== "number" ||
      typeof at_content !== "number" ||
      typeof kmer_frequency !== "number" ||
      typeof mutation_flag !== "number"
    ) {
      return res.status(400).json({ error: "Invalid payload: gc_content, at_content, kmer_frequency (numbers) and mutation_flag (0/1) are required" });
    }

    const mlResponse = await axios.post(`${ML_URL}/predict`, {
      gc_content,
      at_content,
      mutation_flag,
      kmer_frequency,
      file_name: file_name ?? null,
    });

    const result = {
      input: { gc_content, at_content, mutation_flag, kmer_frequency, file_name: file_name ?? null },
      ...mlResponse.data,
      timestamp: new Date().toISOString(),
    };

    history.push(result);
    if (history.length > 100) history.shift();

    return res.json(result);
  } catch (error) {
    const status = error?.response?.status ?? 500;
    const message = error?.response?.data ?? error?.message ?? "Internal Server Error";
    return res.status(status).json({ error: message });
  }
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Backend listening on port ${PORT}`);
});
