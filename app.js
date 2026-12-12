"use strict";
const $ = s => document.querySelector(s);
const PASS = "admin40"; // À CHANGER avant la mise en ligne

const st = {
  g(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } },
  s(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const DEF = [
  { t: "05:00", n: "Fajr" },
  { t: "13:00", n: "Dhuhr" },
  { t: "16:00", n: "Asr" },
  { t: "18:30", n: "Maghrib (iftar)" }
];
let rem = st.g("rem", DEF);
let dons = st.g("dons", []);
let ann = st.g("ann", "Bienvenue à la Mosquée du 40. Que la paix soit sur vous.");
let method = "Wave";

const fcfa = n => n.toLocaleString("fr-FR") + " FCFA";
const toast = m => {
  const e = $("#toast");
  e.textContent = m;
  e.classList.add("show");
  setTimeout(() => e.classList.remove("show"), 8000);
};

/* ---------- Affichage public ---------- */
function render() {
  $("#annonce").textContent = ann;
  const ul = $("#remList");
  ul.textContent = "";
  rem.forEach(r => {
    const li = document.createElement("li");
    const b = document.createElement("b");
    const s = document.createElement("span");
    b.textContent = r.t;
    s.textContent = r.n;
    li.append(b, s);
    ul.append(li);
  });
}

function nextRem() {
  const now = new Date();
  let best = null;
  rem.forEach(r => {
    const [h, m] = r.t.split(":").map(Number);
    const d = new Date(now);
    d.setHours(h, m, 0, 0);
    if (d <= now) d.setDate(d.getDate() + 1);
    if (!best || d < best.d) best = { d, n: r.n };
  });
  return best;
}

function tick() {
  const now = new Date();
  const nx = nextRem();
  if (nx) {
    const diff = nx.d - now;
    const h = Math.floor(diff / 36e5);
    const m = Math.floor((diff % 36e5) / 6e4);
    $("#next").textContent = `Prochain rappel : ${nx.n} dans ${h} h ${String(m).padStart(2, "0")} min`;
  }
  const hm = now.toTimeString().slice(0, 5);
  const key = now.toDateString() + hm;
  const hit = rem.find(r => r.t === hm);
  if (hit && st.g("last", "") !== key) {
    st.s("last", key);
    const msg = `Rappel : c'est l'heure de ${hit.n} (${hit.t}).`;
    toast(msg);
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("Mosquée du 40", { body: msg });
    }
  }
}

$("#notif").onclick = async () => {
  if (!("Notification" in window)) { toast("Ce navigateur ne gère pas les notifications."); return; }
  const p = await Notification.requestPermission();
  toast(p === "granted" ? "Notifications activées." : "Notifications refusées par le navigateur.");
};

/* ---------- Dons (fictifs) ---------- */
document.querySelectorAll(".pay button").forEach(b => {
  b.onclick = () => {
    method = b.dataset.m;
    document.querySelectorAll(".pay button").forEach(x => x.classList.toggle("on", x === b));
  };
});

$("#donForm").addEventListener("submit", e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const a = parseInt(f.get("montant"), 10);
  if (!(a >= 100)) { $("#donMsg").textContent = "Le montant minimum est de 100 FCFA."; return; }
  dons.push({
    nom: String(f.get("nom")).trim() || "Anonyme",
    tel: String(f.get("tel")).trim(),
    montant: a,
    mode: method,
    date: new Date().toLocaleString("fr-FR")
  });
  st.s("dons", dons);
  e.target.reset();
  $("#donMsg").textContent = `Merci ! Don fictif de ${fcfa(a)} par ${method} enregistré. Aucun argent n'a été débité.`;
});

/* ---------- Administration ---------- */
const dlg = $("#adminDlg");

function showAdmin() {
  const ok = sessionStorage.getItem("adm") === "1";
  $("#login").hidden = ok;
  $("#panel").hidden = !ok;
  if (ok) fillPanel();
}

function fillDons() {
  const tb = $("#donBody");
  tb.textContent = "";
  let tot = 0;
  dons.slice().reverse().forEach(d => {
    tot += d.montant;
    const tr = document.createElement("tr");
    [d.date, d.nom, d.mode, fcfa(d.montant)].forEach(v => {
      const td = document.createElement("td");
      td.textContent = v;
      tr.append(td);
    });
    tb.append(tr);
  });
  $("#total").textContent = fcfa(tot);
}

function fillPanel() {
  $("#annIn").value = ann;
  const box = $("#remIn");
  box.textContent = "";
  rem.forEach(r => {
    const row = document.createElement("div");
    row.className = "row";
    const t = document.createElement("input");
    t.type = "time";
    t.value = r.t;
    t.setAttribute("aria-label", "Heure");
    const n = document.createElement("input");
    n.value = r.n;
    n.setAttribute("aria-label", "Nom du rappel");
    row.append(t, n);
    box.append(row);
  });
  fillDons();
}

$("#adminBtn").onclick = () => { dlg.showModal(); showAdmin(); };
$("#closeDlg").onclick = () => dlg.close();

$("#loginForm").onsubmit = e => {
  e.preventDefault();
  if ($("#pw").value === PASS) {
    sessionStorage.setItem("adm", "1");
    $("#pw").value = "";
    $("#loginMsg").textContent = "";
    showAdmin();
  } else {
    $("#loginMsg").textContent = "Mot de passe incorrect. Réessayez.";
  }
};

$("#save").onclick = () => {
  ann = $("#annIn").value.trim() || ann;
  rem = [...document.querySelectorAll("#remIn .row")].map(r => ({
    t: r.children[0].value || "00:00",
    n: r.children[1].value.trim() || "Prière"
  }));
  st.s("ann", ann);
  st.s("rem", rem);
  render();
  tick();
  $("#saveMsg").textContent = "Modifications enregistrées.";
};

$("#clearDons").onclick = () => { dons = []; st.s("dons", dons); fillDons(); };
$("#logout").onclick = () => { sessionStorage.removeItem("adm"); showAdmin(); };

/* ---------- Démarrage ---------- */
$("#yr").textContent = new Date().getFullYear();
render();
tick();
setInterval(tick, 20000);
