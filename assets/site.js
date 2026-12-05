document.addEventListener('DOMContentLoaded',()=>{const toggle=document.querySelector('.mobile-toggle');const nav=document.querySelector('.nav-links');if(toggle&&nav){toggle.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',open?'true':'false');toggle.textContent=open?'✕':'☰'})}document.querySelectorAll('[data-whatsapp-form]').forEach(form=>form.addEventListener('submit',e=>{e.preventDefault();const data=new FormData(form);const lines=['Hello Teetop Orb Tech Academy, I would like to make an enquiry.'];for(const [key,val] of data.entries()){if(String(val).trim())lines.push(key+': '+val)}const url='https://wa.me/2349061195469?text='+encodeURIComponent(lines.join('\n'));window.open(url,'_blank','noopener');}));document.querySelectorAll('[data-current-year]').forEach(el=>el.textContent=new Date().getFullYear());});

/* Pre-fill programme enquiries opened from programme cards. */
document.addEventListener('DOMContentLoaded', () => {
  const requested = new URLSearchParams(window.location.search).get('programme');
  const select = document.getElementById('programme-select');
  if (!requested || !select) return;
  const normalize = value => String(value || '').trim().toLowerCase().replace(/&/g, 'and').replace(/\s+/g, ' ');
  const wanted = normalize(requested);
  const options = Array.from(select.options);
  const match = options.find(option => normalize(option.textContent) === wanted)
    || options.find(option => normalize(option.textContent).includes(wanted))
    || options.find(option => wanted.includes(normalize(option.textContent)));
  if (match) select.value = match.value;
});
