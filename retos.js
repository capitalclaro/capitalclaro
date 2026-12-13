(function(){
  "use strict";
  var K="cc-retos-v1",db={};
  try{db=JSON.parse(localStorage.getItem(K)||"{}")||{}}catch(e){db={}}
  function save(){try{localStorage.setItem(K,JSON.stringify(db))}catch(e){}}
  document.querySelectorAll(".rt").forEach(function(box){
    var id=box.dataset.id,labels=[],i;
    if(box.dataset.steps){labels=box.dataset.steps.split("|")}
    else{for(i=1;i<=+box.dataset.total;i++)labels.push(box.dataset.pref+" "+i+(box.dataset.suffix||""))}
    var sec=box.closest(".reto"),bar=sec.querySelector(".rt-bar"),fill=bar.querySelector("i"),est=sec.querySelector(".rt-est");
    var done=Array.isArray(db[id])?db[id]:[];
    function upd(){
      var c=box.querySelectorAll("input:checked").length,t=labels.length,p=Math.round(c/t*100);
      fill.style.width=p+"%";bar.setAttribute("aria-valuenow",p);
      est.textContent=c+" de "+t+(c===t?" · ¡Reto completado!":"");
    }
    labels.forEach(function(txt,i){
      var l=document.createElement("label"),cb=document.createElement("input");
      cb.type="checkbox";cb.checked=done.indexOf(i)>-1;
      cb.addEventListener("change",function(){
        var a=[];box.querySelectorAll("input").forEach(function(x,j){if(x.checked)a.push(j)});
        db[id]=a;save();upd();
      });
      l.appendChild(cb);l.appendChild(document.createTextNode(" "+txt));box.appendChild(l);
    });
    sec.querySelector(".rt-reset").addEventListener("click",function(){
      if(!window.confirm("¿Reiniciar este reto? Se borrarán las casillas marcadas."))return;
      box.querySelectorAll("input").forEach(function(x){x.checked=false});
      db[id]=[];save();upd();
    });
    upd();
  });
})();
