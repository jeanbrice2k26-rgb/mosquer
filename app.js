"use strict";

const $ = (selector, root=document) => root.querySelector(selector);
const STORAGE_KEY = "mosquee40_demo_settings_v2";
const DEFAULTS = {
  announcement: "Que la paix et la miséricorde d’Allah soient sur vous. Retrouvez ici les informations utiles de la mosquée et de la communauté.",
  prayers: [
    {name:"Fajr",time:"05:00"},
    {name:"Dhuhr",time:"13:00"},
    {name:"Asr",time:"16:00"},
    {name:"Maghrib",time:"18:30"},
    {name:"Isha",time:"20:00"}
  ]
};
let settings = loadSettings();
let toastTimer;

function loadSettings(){
  try{
    const saved=JSON.parse(localStorage.getItem(STORAGE_KEY));
    if(!saved || !Array.isArray(saved.prayers)) return structuredClone(DEFAULTS);
    return {
      announcement: typeof saved.announcement==="string" ? saved.announcement : DEFAULTS.announcement,
      prayers: saved.prayers.filter(p=>p && /^\d{2}:\d{2}$/.test(p.time) && typeof p.name==="string").slice(0,5)
    };
  }catch{return structuredClone(DEFAULTS);}
}
function saveSettings(){
  try{localStorage.setItem(STORAGE_KEY,JSON.stringify(settings));return true;}
  catch{return false;}
}
function showToast(message){
  const node=$("#toast");
  node.textContent=message;
  node.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>node.classList.remove("show"),3500);
}
function formatDate(date){
  return new Intl.DateTimeFormat("fr-FR",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(date);
}
function minutesOf(time){
  const [hours,minutes]=time.split(":").map(Number);
  return hours*60+minutes;
}
function renderPrayers(){
  const list=$("#prayerList");
  list.replaceChildren();
  const now=new Date();
  const current=now.getHours()*60+now.getMinutes();
  const upcoming=settings.prayers
    .map((prayer,index)=>({...prayer,index,minutes:minutesOf(prayer.time)}))
    .filter(p=>p.minutes>current)
    .sort((a,b)=>a.minutes-b.minutes)[0];
  settings.prayers.forEach((prayer,index)=>{
    const card=document.createElement("article");
    card.className="prayer-card"+(upcoming && upcoming.index===index?" is-next":"");
    const name=document.createElement("span");
    name.textContent=prayer.name;
    const time=document.createElement("strong");
    time.textContent=prayer.time;
    card.append(name,time);
    list.append(card);
  });
  $("#todayLabel").textContent=formatDate(now);
  if(upcoming){
    const remaining=upcoming.minutes-current;
    $("#nextPrayer").textContent="Prochain horaire indicatif : "+upcoming.name+" dans "+Math.floor(remaining/60)+" h "+String(remaining%60).padStart(2,"0")+" min.";
  }else{
    $("#nextPrayer").textContent="Les horaires du jour sont passés. Consultez le prochain planning officiel de la mosquée.";
  }
}
function renderAnnouncement(){
  $("#announcement").textContent=settings.announcement;
}
function renderEditor(){
  $("#announcementInput").value=settings.announcement;
  const editor=$("#prayerEditor");
  editor.replaceChildren();
  settings.prayers.forEach((prayer,index)=>{
    const row=document.createElement("div");
    row.className="editor-row";
    const time=document.createElement("input");
    time.type="time";time.value=prayer.time;time.setAttribute("aria-label","Heure de "+prayer.name);
    const name=document.createElement("input");
    name.type="text";name.maxLength=30;name.value=prayer.name;name.setAttribute("aria-label","Nom de la prière");
    row.append(time,name);editor.append(row);
  });
}
function refresh(){
  renderAnnouncement();
  renderPrayers();
}
$("#menuToggle").addEventListener("click",()=>{
  const nav=$("#mainNav");
  const open=nav.classList.toggle("open");
  $("#menuToggle").setAttribute("aria-expanded",String(open));
});
$("#mainNav").addEventListener("click",event=>{
  if(event.target.closest("a")){
    $("#mainNav").classList.remove("open");
    $("#menuToggle").setAttribute("aria-expanded","false");
  }
});
$("#openAdmin").addEventListener("click",()=>{
  renderEditor();
  $("#adminDialog").showModal();
});
$("#saveSettings").addEventListener("click",()=>{
  const rows=[...$("#prayerEditor").querySelectorAll(".editor-row")];
  const prayers=rows.map(row=>({time:row.children[0].value,name:row.children[1].value.trim()}));
  if(prayers.some(p=>!p.time || !p.name)){
    $("#adminMessage").textContent="Renseignez un nom et une heure pour chaque prière.";
    return;
  }
  const times=prayers.map(p=>p.time);
  if(new Set(times).size!==times.length){
    $("#adminMessage").textContent="Deux prières ne peuvent pas avoir la même heure.";
    return;
  }
  settings={announcement:$("#announcementInput").value.trim()||DEFAULTS.announcement,prayers};
  if(!saveSettings()){
    $("#adminMessage").textContent="Enregistrement impossible sur cet appareil.";
    return;
  }
  refresh();
  $("#adminMessage").textContent="Réglages enregistrés sur cet appareil uniquement.";
});
$("#resetSettings").addEventListener("click",()=>{
  settings=structuredClone(DEFAULTS);
  saveSettings();refresh();renderEditor();
  $("#adminMessage").textContent="Réglages de démonstration réinitialisés.";
});
$("#supportForm").addEventListener("submit",event=>{
  event.preventDefault();
  const amount=Number($("#donAmount").value);
  if(!Number.isSafeInteger(amount)||amount<100){
    $("#supportMessage").textContent="Saisissez un montant valide d'au moins 100 FCFA.";
    return;
  }
  const formatted=new Intl.NumberFormat("fr-FR").format(amount);
  $("#supportMessage").textContent="Simulation enregistrée : "+formatted+" FCFA via "+$("#donMethod").value+". Aucun paiement n'a été effectué et aucune donnée bancaire n'a été collectée.";
  event.target.reset();
});
$("#notifyButton").addEventListener("click",async()=>{
  if(!("Notification" in window)){
    showToast("Les notifications ne sont pas prises en charge par ce navigateur.");
    return;
  }
  if(!window.isSecureContext){
    showToast("Les notifications nécessitent une connexion HTTPS.");
    return;
  }
  try{
    const permission=await Notification.requestPermission();
    showToast(permission==="granted"?"Autorisation accordée. Les rappels nécessitent que la page reste ouverte.":"Autorisation de notification non accordée.");
  }catch{
    showToast("Impossible d'activer les notifications sur cet appareil.");
  }
});
$("#year").textContent=new Date().getFullYear();
refresh();
setInterval(renderPrayers,60000);
