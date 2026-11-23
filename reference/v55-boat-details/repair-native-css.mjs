import fs from 'node:fs';
import crypto from 'node:crypto';
import postcss from 'postcss';
const root='/home/ubuntu/qichome';
const read=p=>fs.readFileSync(root+'/'+p,'utf8');
const write=(p,s)=>fs.writeFileSync(root+'/'+p,s);
const oldHref='/qic-pages/boat-flow-native.6d646525718c.css';
const old=read('client/public'+oldHref);
const scope='main[data-local-boat-native][data-product-id="boat-flow-details"]';
const sourceFile='reference/v50-boat-marina/assets/en-chunk-vendors.8b7ac95a.css';
const source=postcss.parse(read(sourceFile));
const structural=postcss.parse(read('reference/v55-boat-details/policy-start-date-calendar/source-vcalendar-runtime.css'));
const addition=postcss.root();
function append(rule,prefix){
 const copy=rule.clone();copy.selector=copy.selector.split(',').map(s=>prefix+' '+s.trim()).join(',');
 copy.walkDecls(d=>d.value=d.value.replace(/\bIzmir\b/g,'BoatMarinaIzmir'));
 if(rule.parent.type==='atrule'){const media=rule.parent.clone({nodes:[]});media.append(copy);addition.append(media);}else addition.append(copy);
}
// The CSS-in-JS dependency is parsed as text only. No Source JavaScript is executed.
const runtimeSelectors=new Set(['.vc-arrow','.vc-arrow.is-disabled','.vc-arrows-container']);
structural.walkRules(r=>{if(runtimeSelectors.has(r.selector))append(r,scope);});
let finalPane=false;
source.walkRules(r=>{
 if(r.selector==='.uppercase'){append(r,scope);return;}
 if(r.selector==='.vc-pane-container'&&r.toString().includes('width:100%'))finalPane=true;
 if(['.vc-container','.vc-pane-container','.vc-pane','.vc-weeks .vc-day'].includes(r.selector)){
  // Keep source order, including late width/position/height resets omitted in the first extraction.
  append(r,scope);
 }
});
if(!finalPane)throw Error('missing declared late pane reset');
const suffix='\n/* v55 exact late Source calendar dependencies and uppercase; all prior bytes immutable. */\n'+addition.toString()+'\n';
const css=old+suffix;
if(/https?:\/\/|@import/.test(suffix))throw Error('unexpected external asset');
const hash=crypto.createHash('sha256').update(css).digest('hex');
const href='/qic-pages/boat-flow-native.'+hash.slice(0,12)+'.css';
const target='client/public'+href;if(fs.existsSync(root+'/'+target)&&read(target)!==css)throw Error('hash collision');write(target,css);
const p='client/src/lib/original-flow-pages.json',registry=JSON.parse(read(p));let updated=0;
for(const c of registry.captures)if(c.productId==='boat'){if(c.styleHref!==oldHref)throw Error('unexpected active style');c.styleHref=href;updated++;}
if(updated!==36)throw Error('unexpected boat capture count');write(p,JSON.stringify(registry,null,2)+'\n');
const receipt={sourceFile,oldHref,styleHref:href,oldBytes:Buffer.byteLength(old),cssBytes:Buffer.byteLength(css),sha256:hash,updated,sourceRuleCount:addition.nodes.length,exactPreviousPrefix:true};
write('reference/v55-boat-details/css-repair-receipt.json',JSON.stringify(receipt,null,2)+'\n');
write('reference/v55-boat-details/native-calendar-dependency-repair.css',addition.toString()+'\n');
console.log(JSON.stringify(receipt));
