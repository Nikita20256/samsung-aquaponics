#pragma once

// All assets are served by the ESP32 and work before it has internet access.
constexpr char setupPageStart[] PROGMEM = R"HTML(
<!doctype html>
<html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Настройка устройства · Fish &amp; Greens</title>
<style>
:root{color-scheme:light;--ink:#122a27;--deep:#0b2528;--green:#00694f;--gold:#ffcc55;--line:#c5d6cc;font:16px/1.5 system-ui,sans-serif}
*,*::before,*::after{box-sizing:border-box}
body{margin:0;color:var(--ink);background:radial-gradient(ellipse at 85% 0%,#d1e5d7,transparent 58%),#edf2e8;min-height:100vh}
header{background:var(--deep);color:var(--gold);padding:16px max(20px,calc((100vw - 760px)/2));font-weight:750;font-size:1.13rem}
main{width:min(760px,calc(100% - 32px));margin:28px auto 40px;padding:clamp(18px,5vw,36px);background:#fffdf6;border:1px solid var(--line);border-radius:16px}
h1,h2{font-family:Georgia,serif;line-height:1.15;margin:0 0 14px}h1{font-size:clamp(1.9rem,6vw,2.7rem)}h2{font-size:1.55rem}
p{margin:0 0 16px}.status{background:var(--deep);color:#fff;padding:12px 16px;border-radius:8px;min-height:48px}
section{padding:18px 0;border-bottom:1px solid var(--line)}label{display:block;font-weight:650;margin-top:12px}
input:not([type=checkbox]),button{font:inherit;border-radius:7px;min-height:44px}
input:not([type=checkbox]){display:block;width:100%;margin-top:5px;border:1px solid #81978c;background:#fff;color:var(--ink);padding:8px 10px}
button{border:1px solid transparent;padding:8px 16px;cursor:pointer;font-weight:700}
button:disabled{opacity:.55;cursor:wait}.primary{background:var(--green);color:white;margin-top:20px;width:100%}
.networks{display:grid;gap:6px;max-height:17rem;overflow:auto;margin-top:8px}
.networks:empty{display:none}
.network-choice{background:#fff;color:var(--ink);border-color:var(--line);text-align:left;overflow-wrap:anywhere}
.network-choice[aria-pressed=true]{background:#e2f1e7;border-color:var(--green)}
.secondary{background:var(--deep);color:var(--gold);margin-top:10px}
:focus-visible{outline:3px solid #a36900;outline-offset:2px}.hint{display:block;color:#446159;font-size:.875rem;margin:6px 0 0}
.columns{display:grid;grid-template-columns:1fr 8rem;gap:14px}
@media(max-width:420px){.columns{grid-template-columns:1fr;gap:0}main{margin-top:16px}}
</style></head>
<body><header>Fish &amp; Greens</header><main>
<h1>Настройка устройства</h1>
<p id="status" class="status" role="status">
)HTML";

constexpr char setupPageEnd[] PROGMEM = R"HTML(
<button class="primary" type="submit">Подключить и сохранить</button>
</form></main>
<script>
const statusText=document.getElementById('status');
const networks=document.getElementById('networks');
const ssidInput=document.getElementById('ssid');
const scanButton=document.getElementById('scan');
const scanStatus=document.getElementById('scan-status');
const joinButton=document.querySelector('button[type=submit]');
let sending=false;
function markSelectedNetwork(){
  for(const button of networks.children){
    button.setAttribute('aria-pressed',String(button.value===ssidInput.value));
  }
}
function showNetworks(names){
  networks.replaceChildren();
  for(const name of names){
    const button=document.createElement('button');
    button.type='button';
    button.className='network-choice';
    button.value=name;
    button.textContent=name;
    button.addEventListener('click',()=>{
      ssidInput.value=name;
      markSelectedNetwork();
      scanStatus.textContent='Выбрана сеть: '+name;
    });
    networks.append(button);
  }
  markSelectedNetwork();
}
ssidInput.addEventListener('input',markSelectedNetwork);
async function scan(){
  scanButton.disabled=true;
  scanStatus.textContent='Ищем сети 2,4 ГГц…';
  try{
    let url='/scan?refresh=1';
    for(let i=0;i<45;i++){
      const res=await fetch(url,{cache:'no-store'});
      url='/scan';
      if(res.status===202){await new Promise(r=>setTimeout(r,700));continue;}
      if(!res.ok) throw Error();
      const names=await res.json();
      showNetworks(names);
      scanStatus.textContent=names.length?'Сетей найдено: '+names.length:'Сети не найдены. Можно ввести имя вручную.';
      return;
    }
    throw Error();
  }catch{
    scanStatus.textContent='Поиск не завершился. Повторите поиск или введите имя сети.';
  }finally{scanButton.disabled=false;}
}
scanButton.addEventListener('click',scan);
async function updateStatus(){
  try{
    const res=await fetch('/status',{cache:'no-store'});
    if(res.ok){
      statusText.textContent=await res.text();
      if(!sending) joinButton.disabled=res.headers.get('X-Connecting')==='1';
    }
  }catch{}
  setTimeout(updateStatus,2000);
}
document.querySelector('form').addEventListener('submit',async event=>{
  event.preventDefault();
  sending=true;
  joinButton.disabled=true;
  try{
    const params=new URLSearchParams(new FormData(event.target));
    params.set('async','1');
    const res=await fetch('/wifi',{method:'POST',body:params});
    const result=await res.text();
    statusText.textContent=result;
    if(res.ok){
      document.getElementById('wifi-password').value='';
      document.getElementById('mqtt-password').value='';
      document.getElementById('open-network').checked=false;
    }
  }catch{statusText.textContent='Если телефон отключился, снова подключитесь к Aquapon-Setup.';}
  finally{sending=false;}
});
scan();
updateStatus();
</script></body></html>
)HTML";
