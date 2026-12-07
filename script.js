const form=document.getElementById('chatForm');
const input=document.getElementById('chatInput');
const messages=document.getElementById('messages');
const isArabic=document.documentElement.lang==='ar';
const history=[];
let busy=false;
const WA='https://wa.me/201153620095';
const errText=isArabic?'حصلت مشكلة صغيرة عندي 😅 كلمنا على واتساب وهنرد عليك فورًا: '+WA:'Something went wrong on my side 😅 Message us on WhatsApp and we will reply right away: '+WA;
if(form&&input&&messages){form.addEventListener('submit',async event=>{
  event.preventDefault();
  const text=input.value.trim();
  if(!text||busy)return;
  busy=true;
  add(text,'user');input.value='';
  history.push({role:'user',content:text});
  const typing=add('...','bot');
  try{
    const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:history.slice(-10)})});
    const d=await r.json();
    if(!r.ok||!d.reply)throw new Error('x');
    setText(typing,d.reply);
    history.push({role:'assistant',content:d.reply});
  }catch(e){
    setText(typing,errText);
    history.pop();
  }
  busy=false;
});}
function add(text,type){const message=document.createElement('div');message.className='msg '+type;setText(message,text);messages.appendChild(message);messages.scrollTop=messages.scrollHeight;return message;}
function setText(el,text){
  el.textContent='';
  const parts=String(text).split(/(https?:\/\/[^\s]+)/g);
  parts.forEach(p=>{
    if(/^https?:\/\//.test(p)){const a=document.createElement('a');a.href=p;a.target='_blank';a.rel='noopener';a.textContent=p;a.style.color='inherit';a.style.textDecoration='underline';el.appendChild(a);}
    else el.appendChild(document.createTextNode(p));
  });
  messages.scrollTop=messages.scrollHeight;
}


/* Meta pixel (Nexlova) */
(function () {
  if (window.__nexlovaMetaPixel) return;
  window.__nexlovaMetaPixel = 1;
  var s = document.createElement('script');
  s.async = true;
  s.src = '/meta-track.js';
  (document.head || document.documentElement).appendChild(s);
})();
