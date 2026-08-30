const form=document.getElementById('chatForm');
const input=document.getElementById('chatInput');
const messages=document.getElementById('messages');
const isArabic=document.documentElement.lang==='ar';
if(form&&input&&messages){form.addEventListener('submit',event=>{event.preventDefault();const text=input.value.trim();if(!text)return;add(text,'user');input.value='';setTimeout(()=>add(isArabic?'وصلتني رسالتك 👋 دي حاليًا تجربة شكلية، لكن قريب نور بوت هيقدر يرد عليك بالـAI بشكل حقيقي. 🤖':'I got your message 👋 This is currently a demo, but NourBot will soon reply with real AI. 🤖','bot'),500)});}
function add(text,type){const message=document.createElement('div');message.className='msg '+type;message.textContent=text;messages.appendChild(message);messages.scrollTop=messages.scrollHeight;}
