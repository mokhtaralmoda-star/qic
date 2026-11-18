import fs from 'node:fs';
import postcss from 'postcss';
const source = postcss.parse(fs.readFileSync('client/public/qic-pages/business-ar.css','utf8'));
function keep(container) {
  for (const node of [...(container.nodes ?? [])]) {
    if (node.type === 'rule') {
      if (!node.selector.includes('data-v-7664716b')) node.remove();
      else node.selector = node.selector.replaceAll('main[data-product-id="business"]', 'main:is([data-product-id="business"],[data-product-id="visitors"])');
    } else if (node.type === 'atrule' && ['media','supports','layer'].includes(node.name)) {
      keep(node); if (!node.nodes?.length) node.remove();
    } else node.remove();
  }
}
keep(source);
const output = '/* Native public DSModal frame, scoped to source-matched product dialogs only. */\n'+source.toString().trim()+'\n';
if (!output.includes('.ds-modal__inner')) throw Error('No native modal styles found');
fs.writeFileSync('client/src/lib/source-ui/native-modal-frame.css',output);
console.log('Native frame bytes',Buffer.byteLength(output));
