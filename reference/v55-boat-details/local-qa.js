window.v55BoatQA=async function(phase,locale){
 const checks=[],frames=[];const check=(name,pass,detail)=>checks.push({name,pass:!!pass,...(detail?{detail}:{})});
 const pause=ms=>new Promise(r=>setTimeout(r,ms));
 const wait=async fn=>{for(let i=0;i<130;i++){if(fn())return;await pause(60);}throw Error('local-ready '+phase+' '+locale);};
 const frame=()=>{const f=document.createElement('iframe');f.style.cssText=`position:fixed;left:-20000px;top:0;width:${phase==='desktop'?1280:375}px;height:1000px;border:0`;document.body.append(f);frames.push(f);return f;};
 const ready=async(f,step,lang=locale)=>{await wait(()=>f.contentDocument?.querySelector(`main[data-original-flow-locale="${lang}"]${step==='boat-speed'?'[data-product-id="boat-flow-speed"]':`[data-local-boat-detail-route="${step}"]`}`)&&f.contentWindow.location.pathname===`/${lang}/boat-yacht-insurance/${step}`&&f.contentDocument.querySelector('link[data-original-flow-style="boat"]')?.sheet);await f.contentDocument.fonts.ready;await pause(70);};
 const set=(f,key,value)=>{const i=f.contentDocument.querySelector(`[data-local-boat-field="${key}"]`)??f.contentDocument.querySelector('[data-local-speed-input]');i.focus();i.value=value;i.dispatchEvent(new f.contentWindow.Event('input',{bubbles:true}));return i;};
 const submit=f=>{const form=f.contentDocument.querySelector('form[data-local-boat-field-form]')??f.contentDocument.querySelector('form.boxForm_step8')??f.contentDocument.querySelector('form.boxForm_step5');form.requestSubmit();};
 const steps=['boat-name','boat-registration','boat-chassis','boat-port','boat-engine','boat-capacity','boat-number-engines','user-startdate','user-name','user-id','user-email','plan-select','plan-tpl-commercialtype','tpl-quote'];
 try{
 if(phase==='surfaces'||phase==='desktop'){
  const f=frame();
  for(const step of steps){
   f.src=`/${locale}/boat-yacht-insurance/${step}`;await ready(f,step);const d=f.contentDocument,w=f.contentWindow,m=d.querySelector('main'),h=m.querySelector('h1');
   check(step+' native title/shell',!!h?.textContent.trim()&&m.dataset.productId==='boat-flow-details'&&m.dataset.localBoatDetailRoute===step&&!d.querySelector('.qic-original-flow-badge'));
   check(step+' loaded CSS/no overflow',d.documentElement.scrollWidth<=(phase==='desktop'?1280:375)&&d.querySelector('link[data-original-flow-style="boat"]').href.includes('boat-flow-native.')&&!w.performance.getEntriesByType('resource').some(e=>/qic\.online/.test(e.name)));
   for(const i of m.querySelectorAll('form[data-local-boat-field-form] input.mainInp'))check(step+' enabled field '+i.dataset.localBoatField,!i.disabled&&w.getComputedStyle(i).height===(i.classList.contains('bigMainInp')?'80px':'56px'));
   if(['plan-select','plan-tpl-commercialtype','tpl-quote'].includes(step))check(step+' no progress',!m.querySelector('.progress'));
   if(step==='boat-port')check('six local flag direct chips',m.querySelectorAll('.col-2.port-flag .chip').length===6&&[...m.querySelectorAll('.port-flag img')].every(i=>i.complete&&i.naturalWidth===44));
   if(step==='boat-engine'||step==='plan-tpl-commercialtype')check(step+' two direct native chips',m.querySelectorAll('.col-2-bg>.chip').length===2&&!m.querySelector('.radio_group'));
   if(step==='boat-number-engines')check('actual native counter/no clear',!!m.querySelector('.num-input .plus')&&!!m.querySelector('.num-input .minus')&&!m.querySelector('form .clearInput'));
   if(step==='user-startdate')check('native calendar 7 weekdays/date disabled',m.querySelectorAll('.vc-weekday').length===7&&m.querySelectorAll('.vc-day-content.is-disabled').length>0&&!!m.querySelector('[data-local-boat-calendar-proceed]'));
   if(step==='user-id')check('public masked QID guide loaded',!![...m.querySelectorAll('.info-vt img')].find(i=>i.complete&&i.naturalWidth===427));
   if(step==='plan-select')check('native two cards/nine benefits/top-bottom controls',m.querySelectorAll('.comparePlans_item').length===2&&m.querySelectorAll('.comparePlans_content>div').length===18&&m.querySelectorAll('[data-local-boat-plan]').length===4);
   if(step==='tpl-quote')check('reference quote LOCAL/550 qualification',m.textContent.includes('LOCAL')&&m.textContent.includes('550')&&m.textContent.includes(locale==='ar'?'مرجع':'reference'));
  }
 }
 if(phase==='flow'){
  const f=frame();f.src=`/${locale}/boat-yacht-insurance/boat-speed`;await ready(f,'boat-speed');const w=f.contentWindow;let pushes=0;const push=w.history.pushState;w.history.pushState=function(...args){pushes++;return push.apply(this,args);};
  const advance=async(before,step)=>{await ready(f,step);check('sent next once '+step,pushes===before+1);};
  let before=pushes;set(f,'speed','0').dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));await advance(before,'boat-name');
  submit(f);check('name empty required',!!f.contentDocument.querySelector('.placeholder-container.error'));
  set(f,'name','   ');submit(f);check('name whitespace invalid',!!f.contentDocument.querySelector('.placeholder-container.error'));
  before=pushes;set(f,'name','LOCAL TEST VESSEL');submit(f);await advance(before,'boat-registration');
  set(f,'registration','12');submit(f);check('registration min3',!!f.contentDocument.querySelector('.placeholder-container.error'));
  before=pushes;set(f,'registration','١٢٣٤٥٦');check('registration mask5',f.contentDocument.querySelector('[data-local-boat-field]').value==='12345');submit(f);await advance(before,'boat-chassis');
  before=pushes;const c=set(f,'chassis','a1');check('chassis CSS only/no17rule',c.value==='a1'&&w.getComputedStyle(c).textTransform==='uppercase');submit(f);await advance(before,'boat-port');
  before=pushes;f.contentDocument.querySelector('[data-local-boat-choice="0"]').dispatchEvent(new w.KeyboardEvent('keydown',{key:' ',bubbles:true,cancelable:true}));await advance(before,'boat-engine');
  before=pushes;f.contentDocument.querySelector('[data-local-boat-choice="0"]').dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));await advance(before,'boat-capacity');
  const cap=set(f,'capacity','12345');check('capacity source grouping',cap.value==='12,345');before=pushes;submit(f);await advance(before,'boat-number-engines');
  const eng=set(f,'engines','0');f.contentDocument.querySelector('.num-input .minus').dispatchEvent(new w.MouseEvent('mousedown',{bubbles:true,cancelable:true}));check('counter clamps0/no check icon',eng.value==='0'&&!eng.classList.contains('acceptInp'));before=pushes;submit(f);await advance(before,'user-startdate');
  before=pushes;f.contentDocument.querySelector('[data-local-boat-calendar-proceed]').click();await advance(before,'user-name');
  const first=set(f,'firstName','LOCAL');set(f,'firstName','LOCAL1');check('name input gate retains previous',first.value==='LOCAL');set(f,'lastName','TEST');before=pushes;submit(f);await advance(before,'user-id');
  set(f,'qid','11111111111');submit(f);check('QID lead2or3',!!f.contentDocument.querySelector('.placeholder-container.error'));before=pushes;set(f,'qid','21111111111');submit(f);await advance(before,'user-email');
  set(f,'email','bad');submit(f);check('email source validation',!!f.contentDocument.querySelector('.placeholder-container.error'));
  const email=set(f,'email','local@example.invalid');check('email privacy',email.hasAttribute('data-private')&&email.autocomplete==='off');const consent=f.contentDocument.querySelector('#acceptCheck');consent.checked=false;consent.dispatchEvent(new w.Event('change',{bubbles:true}));before=pushes;submit(f);await advance(before,'plan-select');
  f.contentDocument.querySelector('[data-local-boat-plan="comprehensive"]').click();await pause(100);check('comprehensive honest separate boundary',w.location.pathname.endsWith('/plan-select')&&!!f.contentDocument.querySelector('.qic-original-flow-status'));
  before=pushes;f.contentDocument.querySelector('[data-local-boat-plan="tpl"]').click();await advance(before,'plan-tpl-commercialtype');before=pushes;f.contentDocument.querySelector('[data-local-boat-choice="0"]').click();await advance(before,'tpl-quote');
  const q=f.contentDocument.querySelector('[data-local-boat-quote]');check('typed local quote/private/not original identity',q.textContent.includes('LOCAL TEST VESSEL')&&q.textContent.includes('LOCAL')&&q.textContent.includes('550')&&q.textContent.includes(locale==='ar'?'مرجع':'reference')&&q.querySelector('[data-private]'));
  check('no source or provider resources',!w.performance.getEntriesByType('resource').some(e=>/qic\.online/.test(e.name)));
  const other=locale==='ar'?'en':'ar';f.contentDocument.querySelector('.qic-original-flow-plans-language a').click();await ready(f,'tpl-quote',other);check('language quote clears typed values',!f.contentDocument.querySelector('[data-local-boat-quote]').textContent.includes('LOCAL TEST VESSEL'));
  const old=f.contentDocument;w.location.reload();await wait(()=>f.contentDocument!==old);await ready(f,'tpl-quote',other);check('reload remains private empty reference',!f.contentDocument.querySelector('[data-local-boat-quote]').textContent.includes('LOCAL TEST VESSEL'));
 }
 }catch(e){check('QA execution',false,String(e));}finally{frames.forEach(f=>f.remove());}
 const result={phase,locale,total:checks.length,passed:checks.filter(c=>c.pass).length,failed:checks.filter(c=>!c.pass),checks};return result;
};
