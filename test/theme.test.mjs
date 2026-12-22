import {test} from 'node:test';
import assert from 'node:assert/strict';
import {palette} from 'campus-map-engine/src/palette.js';
import {P,setDark,isDark,dim} from 'campus-map-engine/src/map2d/theme.js';

const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
const contrast=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05);};

test('light mode is the shared palette, dark mode its own colours and the rest dimmed',()=>{
  setDark(false); assert.equal(P.plan,palette.plan); assert.equal(dim('#ffffff'),'#ffffff');
  const light=JSON.stringify(palette);
  setDark(true); assert.equal(isDark(),true); assert.equal(P.plan,palette.dark.plan);
  assert.ok(lum(P.roof.admin)<lum(palette.roof.admin)); assert.ok(lum(dim('#ffffff'))<.3); assert.equal(P.highlight,palette.highlight);
  for(const k of Object.keys(palette.plan)) assert.ok(k in palette.dark.plan,k);
  assert.equal(JSON.stringify(palette),light);       // the 3D world's colours are untouched
  setDark(false); assert.equal(P.plan,palette.plan);
});
test('text can be read in both modes',()=>{
  for(const [name,ui] of [['light',palette.ui],['dark',palette.dark.ui]]) {
    for(const c of [ui.ink,ui.soft,ui.mark]) assert.ok(contrast(c,ui.surface)>=4.5,`${name} ${c}`);
    assert.ok(contrast(ui.signInk,ui.sign)>=4.5,`${name} board`);
  }
});
