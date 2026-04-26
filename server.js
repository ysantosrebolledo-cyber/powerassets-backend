import express from "express";
import cors from "cors";
import jwt from "jsonwebtoken";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = process.env.PORT || 3000;
const SECRET = "powerassets_demo_secret";

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
const upload = multer({ dest: path.join(__dirname, "uploads") });

const users = [
  { id: 1, username: "admin", email: "admin@pa.cl", password: "1234", role: "admin", name: "Administrador PowerAssets" },
  { id: 2, username: "supervisor", email: "supervisor@pa.cl", password: "1234", role: "supervisor", name: "Supervisor O&M" },
  { id: 3, username: "tecnico", email: "tec@pa.cl", password: "1234", role: "tecnico", name: "Técnico Terreno" },
  { id: 4, username: "super", email: "super@pak.cl", password: "12345", role: "superuser", name: "Superusuario PowerAssets" },
  { id: 5, username: "cliente", email: "cliente@pa.cl", password: "1234", role: "cliente", name: "Cliente Demo" }
];
let parques = [{ id: 1, nombre: "PMGD Chinchorro", cliente: "Cliente Demo", ubicacion: "Arica", potencia: "9 MW" }];
let activos = [
  { id: 1, parque_id: 1, nombre: "Piranómetro MET-01", marca: "Kipp & Zonen", modelo: "SMP10", serial: "CH-0731", tipo: "Estación Meteorológica" },
  { id: 2, parque_id: 1, nombre: "Inversor INV-01", marca: "Sungrow", modelo: "SG250HX", serial: "INV-0001", tipo: "Inversor" }
];
let ots = [{ id: 262902, codigo: "WO 26-262902", activo_id: 1, parque_id: 1, tipo: "PM", prioridad: "Alta", estado: "pendiente", tecnico_id: 3, titulo: "Mantenimiento preventivo piranómetro", avance: 72, fotos: [], checklist: [] }];

function auth(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(403).json({ error: "Token requerido" });
  try { req.user = jwt.verify(token, SECRET); next(); }
  catch { res.status(403).json({ error: "Token inválido" }); }
}

app.get("/", (req, res) => res.json({ ok: true, app: "PowerAssets CMMS Demo", port: PORT }));
app.post("/login", (req, res) => {
  const { email, password } = req.body;
  const user = users.find(u => (u.email === email || u.username === email) && u.password === password);
  if (!user) return res.status(401).json({ error: "Credenciales inválidas" });
  const { password: _, ...safeUser } = user;
  const token = jwt.sign(safeUser, SECRET, { expiresIn: "8h" });
  res.json({ token, user: safeUser, role: user.role });
});
app.get("/me", auth, (req, res) => res.json(req.user));
app.get("/parques", auth, (req, res) => res.json(parques));
app.post("/parques", auth, (req, res) => { const parque = { id: Date.now(), ...req.body }; parques.push(parque); res.json(parque); });
app.get("/activos", auth, (req, res) => res.json(activos));
app.post("/activos", auth, (req, res) => { const activo = { id: Date.now(), ...req.body }; activos.push(activo); res.json(activo); });
app.get("/ots", auth, (req, res) => res.json(ots));
app.post("/ots", auth, (req, res) => { const ot = { id: Date.now(), codigo: `WO-${Date.now()}`, estado: "pendiente", avance: 0, fotos: [], checklist: [], ...req.body }; ots.push(ot); res.json(ot); });
app.put("/ots/:id", auth, (req, res) => { const id = Number(req.params.id); const idx = ots.findIndex(o => Number(o.id) === id); if (idx === -1) return res.status(404).json({ error: "OT no encontrada" }); ots[idx] = { ...ots[idx], ...req.body }; res.json(ots[idx]); });
app.post("/upload", auth, upload.single("file"), (req, res) => { if (!req.file) return res.status(400).json({ error: "Archivo requerido" }); res.json({ file: req.file.filename, original: req.file.originalname, url: `/uploads/${req.file.filename}` }); });
app.listen(PORT, () => console.log(`🔥 PowerAssets API funcionando en http://localhost:${PORT}`));
