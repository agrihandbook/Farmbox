/* ===== Farm Box round 3 (inside the app): step chips you can click, Skip on optional steps,
   delete an unfinished setup, and an "Unfinished setup" card on the dashboard ===== */
var OPTIONAL_STEPS={'var':1,loc:1,land:1,pick:1};
function draftOpen(){return !!(F.br&&!F.done)}
function draftConfirm(){return !!(S.ui&&S.ui.draftDel)}
function draftAsk(on){S.ui=S.ui||{};S.ui.draftDel=on?1:0}
function draftDelete(){
 var e=farmById(S.active);
 if(e&&!(e.f&&e.f.done))S.farms=(S.farms||[]).filter(function(x){return x.id!==e.id});
 var nx=(S.farms||[])[0];
 if(nx){S.active=nx.id;farmApply(nx)}
 else{S.active='';F=fBlank();fSave()}
 draftAsk(false);save();
}
function draftConfirmRow(){
 return '<div class="fbx-draft-ask"><span>Delete this unfinished setup? Anything already entered for it is removed too.</span>'+
  '<button class="fbx-btn sm" data-act="sdelok">Yes, delete</button><button class="fbx-btn ghost sm" data-act="sdelno">Keep it</button></div>';
}

var _setupView=VIEWS.setup;
VIEWS.setup=function(){
 var h=_setupView();
 if(!curSeg()&&!curBr())return h;
 var steps=stepList();
 F.reach=Math.min(Math.max(F.reach||0,F.step),steps.length-1);
 /* step chips: earlier steps, and later ones already reached, open with a click */
 h=h.replace(/<div class="fbx-st([^"]*)"><i>(\d+)<\/i>([^<]*)<\/div>/g,function(m,cls,n,label){
  var i=+n-1,go=i!==F.step&&i<=F.reach;
  return '<button type="button" class="fbx-st'+cls+(go?' fbx-st-go':'')+'"'+(go?' data-act="sjump" data-v="'+i+'" title="Go to '+label+'"':' disabled')+'><i>'+n+'</i>'+label+'</button>';
 });
 var k=steps[F.step];
 var skip=OPTIONAL_STEPS[k]?'<button class="fbx-btn ghost fbx-skip" data-act="sskip">'+(F.step>=steps.length-1?'Skip and save':'Skip')+'</button>':'';
 h=h.replace('<div class="fbx-wzfoot"><button class="fbx-back" data-act="sback">&larr; Back</button>',
  '<div class="fbx-wzfoot"><button class="fbx-back" data-act="sback">&larr; Back</button><span class="fbx-wzgap"></span>'+skip);
 if(!F.done){
  var del=draftConfirm()?draftConfirmRow():'<button class="fbx-linkbtn" data-act="sdel">Delete this setup</button>';
  h=h.replace('<p class="fbx-saved">','<div class="fbx-draftbar">'+del+'</div><p class="fbx-saved">');
 }
 return h;
};

var _dashView=VIEWS.dash;
VIEWS.dash=function(){
 var h=_dashView();
 if(!draftOpen())return h;
 var steps=stepList(),st=Math.min(F.step,steps.length-1);
 var c='<div class="fbx-card fbx-draft"><p class="fbx-eyebrow">Unfinished setup</p>'+
  '<h3 class="fbx-h2" style="margin:3px 0 2px">'+esc((F.name||'').trim()||farmDefaultName(F))+'</h3>'+
  '<p class="fbx-hint" style="margin:0 0 10px">'+esc(summaryLine())+' Next: step '+(st+1)+' of '+steps.length+', '+esc(stepLabel(steps[st],st))+'.</p>';
 c+=draftConfirm()?draftConfirmRow():'<div class="fbx-flex fbx-draft-btns"><button class="fbx-btn sm" data-act="dcont">Continue</button><button class="fbx-btn ghost sm" data-act="dedit">Edit from the start</button><button class="fbx-btn ghost sm" data-act="sdel">Delete</button></div>';
 c+='</div>';
 return c+h;
};

root.addEventListener('click',function(ev){
 var t=ev.target.closest('[data-act]');if(!t)return;
 var a=t.getAttribute('data-act'),v=t.getAttribute('data-v');
 /* a new choice early on changes the steps after it, so they have to be visited again */
 if(a==='sbr'||a==='sseg'||a==='sitem'||a==='svar'||a==='sreset'){F.reach=F.step;fSave();if(tab==='setup')render();return}
 if(a==='sjump'){var i=+v,sl=stepList();if(i>=0&&i<sl.length&&i<=(F.reach||0)){F.step=i;fSave();render();var c=body.querySelector('.fbx-prog');if(c&&c.getBoundingClientRect().top<0)c.scrollIntoView({block:'start'})}return}
 if(a==='sskip'){
  var steps=stepList(),k=steps[F.step];
  if(!OPTIONAL_STEPS[k])return;
  if(F.step>=steps.length-1){F.done=true;fSave();farmCommit();tab='dash';render();toast('Farm saved');return}
  F.step++;F.reach=Math.max(F.reach||0,F.step);fSave();render();return;
 }
 if(a==='sdel'){draftAsk(true);render();return}
 if(a==='sdelno'){draftAsk(false);render();return}
 if(a==='sdelok'){draftDelete();tab='dash';render();toast('Setup deleted');return}
 if(a==='dcont'){tab='setup';render();window.scrollTo(0,0);return}
 if(a==='dedit'){F.step=0;fSave();tab='setup';render();window.scrollTo(0,0);return}
 if(a==='fedit'){
  if(v&&v!==S.active){farmStash();var e=farmById(v);if(!e)return;S.active=e.id;farmApply(e);save()}
  F.step=0;fSave();tab='setup';render();window.scrollTo(0,0);return;
 }
});
