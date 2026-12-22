const MN={Jan:0,Feb:1,Mar:2,Apr:3,May:4,Jun:5,Jul:6,Aug:7,Sep:8,Oct:9,Nov:10,Dec:11};const MNA=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];const DK=["mon","tue","wed","thu","fri"];const DL=["Mon","Tue","Wed","Thu","Fri"];let weeks=[],curIdx=0,edits={};const TODAY=new Date();function mon0(d){var x=new Date(d),day=x.getDay(),diff=day===0?-6:1-day;x.setDate(x.getDate()+diff);x.setHours(0,0,0,0);return x;}
function pd(s,y){if(!s||s.indexOf("-")<0)return null;var p=s.split("-");return new Date(y,MN[p[1]],parseInt(p[0]));}
function wkey(d){var m=mon0(d);return m.getFullYear()+"-"+String(m.getMonth()+1).padStart(2,"0")+"-"+String(m.getDate()).padStart(2,"0");}
function getMonNum(s){var p=s.split("-");return(MN[p[1]]||0)+1;}
function esc(s){s=String(s);s=s.split("&").join("&amp;");s=s.split('"').join("&quot;");s=s.split("<").join("&lt;");s=s.split(">").join("&gt;");return s;}
function getE(idx){return edits[weeks[idx].wk]!==undefined?edits[weeks[idx].wk]:weeks[idx].entries;}
function setE(idx,e){edits[weeks[idx].wk]=e;save();}
function save(){try{localStorage.setItem("tt2025",JSON.stringify(edits));}catch(ex){}}
function load(){try{var s=localStorage.getItem("tt2025");if(s)edits=JSON.parse(s);}catch(ex){}}
function normRFS(id){
  if(!id)return"";id=id.trim();
  var m=id.match(/^RfS([0-9]{12})$/);if(m)return String(parseInt(m[1],10));
  var s=id.replace(/^[A-Za-z#\s]+/,"");
  if(/^[0-9]{4,}$/.test(s))return String(parseInt(s,10));
  var dm=id.match(/[^0-9]([0-9]{4,8})/)||id.match(/^([0-9]{4,8})/);
  return dm?dm[dm.length-1]:id.toLowerCase();
}
function computeRFSHours(){
  var log={};
  weeks.forEach(function(w,wi){
    getE(wi).forEach(function(e){
      var t=(e.type||"").toUpperCase();
      var tk=e.ticket||"";
      var isRFS=t==="RFS"||(t===""&&/^[Rr][Ff][Ss][\s#-]?[0-9]/.test(tk));
      if(!isRFS)return;
      var k=normRFS(tk);if(!k)return;
      var h=DK.reduce(function(s,k){return s+(+e[k]||0);},0);
      if(h>0)log[k]=(log[k]||0)+h;
    });
  });
  return log;
}var rfsOvr={added:[],updated:{},deleted:[]};
var dashFlt="";
var _dashEditId=null;
function saveRFSOvr(){try{localStorage.setItem("tt2025_rfs",JSON.stringify(rfsOvr));}catch(ex){}}
function loadRFSOvr(){try{var s=localStorage.getItem("tt2025_rfs");if(s){var o=JSON.parse(s);rfsOvr={added:o.added||[],updated:o.updated||{},deleted:o.deleted||[]};}}catch(ex){}}
function getEffRFS(){
  var arr=RAW.rfs.filter(function(r){return rfsOvr.deleted.indexOf(r.rfs)<0;})
    .map(function(r){var u=rfsOvr.updated[r.rfs];return u?Object.assign({},r,u):r;});
  return arr.concat(rfsOvr.added);
}
function buildWeeks(){
  var year=2025,prevM=7;
  return RAW.weeks.map(function(w,idx){
    var fd=null;
    for(var i=0;i<w.dates.length;i++){if(w.dates[i]&&w.dates[i].indexOf("-")>=0){fd=w.dates[i];break;}}
    if(fd){var mn=getMonNum(fd);if(mn<prevM&&mn<=3)year++;prevM=mn;}
    var dates=w.dates.map(function(d){return pd(d,year);});
    var SKIP=["tower lead","lead activity","off work","wam - rfs","scm - rfs","fin - rfs","customer -","for sox","sap s4 2024","rfs 23877-2026"];
    var entries=(w.entries||[]).filter(function(e){
      if(!e.ticket&&!e.desc)return false;
      var combo=((e.ticket||"")+" "+(e.desc||"")).toLowerCase();
      for(var si=0;si<SKIP.length;si++){if(combo.indexOf(SKIP[si])>=0)return false;}
      var lowers=["leave","compoff"];
      for(var si=0;si<lowers.length;si++){if((e.ticket||"").toLowerCase()===lowers[si])return true;}
      return DK.some(function(k){return +e[k]>0;})||(e.ticket&&e.ticket.length>0)||(e.desc&&e.desc.length>0);
    }).map(function(e,i){var o=Object.assign({},e);o.id="h"+idx+"_"+i;return o;});
    var monday=null;
    for(var i=0;i<dates.length;i++){if(dates[i]){monday=dates[i];break;}}
    var wk=monday?wkey(monday):"w"+idx;
    return{wk:wk,year:year,dates:dates,labels:w.dates,entries:entries,hist:true};
  });
}
function makeEmpty(monday){
  var dates=[],labels=[];
  for(var i=0;i<5;i++){var d=new Date(monday);d.setDate(monday.getDate()+i);dates.push(d);labels.push(d.getDate()+"-"+MNA[d.getMonth()]);}
  var wk=monday.getFullYear()+"-"+String(monday.getMonth()+1).padStart(2,"0")+"-"+String(monday.getDate()).padStart(2,"0");
  return{wk:wk,year:monday.getFullYear(),dates:dates,labels:labels,entries:[],hist:false};
}function init(){
  load();loadRFSOvr();loadINC();weeks=buildWeeks();
  var last=weeks[weeks.length-1];var lastMon=null;
  for(var i=0;i<last.dates.length;i++){if(last.dates[i]){lastMon=last.dates[i];break;}}
  var nxt=new Date(lastMon);nxt.setDate(nxt.getDate()+7);
  var limit=new Date(TODAY);limit.setDate(limit.getDate()+14);
  while(nxt<=limit){weeks.push(makeEmpty(new Date(nxt)));nxt.setDate(nxt.getDate()+7);}
  var todayKey=wkey(TODAY);
  curIdx=weeks.findIndex(function(w){return w.wk===todayKey;});
  if(curIdx<0)curIdx=weeks.length-2;
  renderSB();renderHist();renderWeek();
}
function renderSB(){
  var el=document.getElementById("sb-rfs");if(!el)return;
  var q=((document.getElementById("rfs-search")||{}).value||"").toLowerCase().trim();
  var acts=[],pends=[],dones=[];
  getEffRFS().forEach(function(r){
    if(!r.rfs.trim())return;
    if(q){var combo=(r.rfs+" "+r.desc+" "+r.group+" "+(r.name||"")).toLowerCase();if(combo.indexOf(q)<0)return;}
    if(r.status==="COMPLETED")dones.push({r:r});
    else if(r.status==="PENDING")pends.push({r:r});
    else acts.push({r:r});
  });
  var rfsLog=computeRFSHours();
  function card(r,isBkt){
    var fm=r.rfs.match(/^RfS([0-9]{12})$/);
    var sn=fm?String(parseInt(fm[1],10)):r.rfs.replace(/^[A-Za-z]+[-#\s]*/,"");
    var logged=rfsLog[normRFS(r.rfs)]||0;
    var totOn=parseFloat(r.totalOnshore)||0,balOn=parseFloat(r.balOnshore)||0;
    var totOff=parseFloat(r.totalOffshore)||0,balOff=parseFloat(r.balOffshore)||0;
    var done=r.status==="COMPLETED";
    var effBal=balOn>0?Math.max(0,balOn-logged):Math.max(0,totOn-logged);
    var bcOn=done?"bal-none":effBal>5?"bal-pos":effBal>0?"bal-warn":"bal-none";
    var btOn=done?"Done":(totOn>0||balOn>0)?(effBal>0?effBal+"h left":"budget used"):(logged>0?logged+"h logged":"—");
    var bcOff=done?"bal-none":balOff>5?"bal-pos":balOff>0?"bal-warn":"bal-none";
    var btOff=done?"Done":totOff>0?(balOff>0?balOff+"h left":totOff+"h total"):"—";
    var desc=(r.desc||"").substring(0,52)+((r.desc||"").length>52?"…":"");
    var isPend=r.status==="PENDING";
    var bstyle=isPend?' style="background:#fffbeb;border-color:#fcd34d"':done?' style="opacity:.65"':'';
    var h='<div class="rfs-card" data-qid="'+esc(r.rfs)+'"'+bstyle+'>';
    h+='<div class="rfs-top"><span class="rfs-num">'+esc(sn)+'</span><span class="rfs-grp">'+esc(r.group)+'</span></div>';
    if(r.rfs.trim()!==sn)h+='<div class="rfs-full-id">'+esc(r.rfs.trim())+'</div>';
    h+='<div class="rfs-desc">'+esc(desc)+'</div>';
    if(!isBkt&&(totOn||balOn||totOff||logged||done)){
      h+='<div class="rfs-meta">';
      if(totOn||balOn||logged||done)h+='<span class="bal '+bcOn+'" title="Onshore hours">&#9679; '+btOn+'</span>';
      if(totOff>0||done)h+='<span class="bal '+bcOff+'" title="Offshore hours" style="background:#f0f4ff;color:#3b5bdb">&#9651; '+btOff+'</span>';
      if(logged>0&&!done)h+='<span style="font-size:10px;color:#94a3b8;font-weight:600">'+logged+'h logged</span>';
      if(r.status)h+='<span class="schip '+(done?"s-done":"s-act")+'">'+r.status+'</span>';
      h+='</div>';
    }
    h+='</div>';return h;
  }
  var h="";
  if(acts.length){h+='<div class="sb-sec-hdr">Active &mdash; '+acts.length+'</div>';acts.forEach(function(a){h+=card(a.r,false);});}
  if(pends.length){h+='<div class="sb-sec-hdr">Pending &mdash; '+pends.length+'</div>';pends.forEach(function(p){h+=card(p.r,false);});}
  if(dones.length){h+='<div class="sb-sec-hdr">Completed &mdash; '+dones.length+'</div>';dones.forEach(function(d){h+=card(d.r,false);});}
  if(!h)h='<div style="padding:20px;text-align:center;color:#94a3b8;font-size:12px">No matches</div>';
  el.innerHTML=h;
}
function renderHist(){
  var el=document.getElementById("sb-hist");var h="";
  for(var i=weeks.length-1;i>=0;i--){
    var w=weeks[i];var ent=getE(i);
    var tot=ent.reduce(function(s,e){return s+DK.reduce(function(ss,k){return ss+(+e[k]||0);},0);},0);
    var lbl=(w.labels[0]||"")+" - "+(w.labels[4]||w.labels[3]||"");
    var isc=i===curIdx;
    h+='<div class="hist-item'+(isc?" cur":"")+'" onclick="jump('+i+')"><span class="hwk">'+lbl+" "+w.year+'</span><span class="hhrs">'+(tot>0?tot+"h":"—")+'</span></div>';
  }
  el.innerHTML=h;
}function sv(lbl,val,sub){
  return'<div class="stat"><div class="stat-lbl">'+lbl+'</div><div class="stat-val">'+val+'</div><div class="stat-sub">'+sub+'</div></div>';
}
function renderWeek(){
  var w=weeks[curIdx];var ent=getE(curIdx);
  var banner=document.getElementById("backup-banner");
  if(banner)banner.style.display=Object.keys(edits).length>0?"":"none";
  var isCurr=w.wk===wkey(TODAY);
  document.getElementById("wlabel").textContent=(w.labels[0]||"")+" - "+(w.labels[4]||w.labels[3]||"")+" "+w.year;
  document.getElementById("ts-title").textContent=isCurr?"Current Week":"Week of "+(w.labels[0]||"")+" "+w.year;
  var mb=document.getElementById("mbadge");
  mb.className="mbadge "+(isCurr?"mb-curr":"mb-hist");
  mb.textContent=isCurr?"Current":"Historical";
  for(var i=0;i<5;i++){
    var th=document.getElementById("h"+i);
    var d=w.dates[i];
    var isT=d&&d.toDateString()===TODAY.toDateString();
    th.innerHTML=DL[i]+'<br><small style="font-size:10px;font-weight:400;color:'+(isT?"#1d4ed8":"#94a3b8")+'">'+((w.labels[i]||""))+"</small>";
    th.style.background=isT?"#dbeafe":"";
    th.style.color=isT?"#1d4ed8":"";
  }
  var tot=ent.reduce(function(s,e){return s+DK.reduce(function(ss,k){return ss+(+e[k]||0);},0);},0);
  var rfsH=ent.filter(function(e){return(e.type||"").toUpperCase()==="RFS";}).reduce(function(s,e){return s+DK.reduce(function(ss,k){return ss+(+e[k]||0);},0);},0);
  var incH=ent.filter(function(e){var t=(e.type||"").toUpperCase();var tk=(e.ticket||"").toUpperCase();return t==="INC"||t.indexOf("INC")===0||tk.indexOf("INC")===0;}).reduce(function(s,e){return s+DK.reduce(function(ss,k){return ss+(+e[k]||0);},0);},0);
  document.getElementById("stats").innerHTML=sv("Total Hours",tot+"h",tot>=40?"On track":(40-tot)+"h to fill")+sv("RFS Hours",rfsH+"h","this week")+sv("Support/INC",incH+"h","this week")+sv("Entries",ent.length,"tasks");
  var db=[0,0,0,0,0];var rows="";
  ent.forEach(function(e,i){
    var hrs=DK.map(function(k){return +e[k]||0;});
    hrs.forEach(function(h,di){db[di]+=h;});
    var rt=hrs.reduce(function(a,b){return a+b;},0);
    rows+='<tr data-rowidx="'+i+'"><td class="l"><input class="tin cell" data-field="type" value="'+esc(e.type||"")+'" placeholder="RFS"></td>';
    rows+='<td><input class="tkt cell" data-field="ticket" value="'+esc(e.ticket||"")+'"></td>';
    rows+='<td><input class="dsc cell" data-field="desc" value="'+esc(e.desc||"")+'"></td>';
    hrs.forEach(function(h,di){
      rows+='<td style="text-align:center"><input class="num cell" type="number" min="0" max="24" data-field="'+DK[di]+'" value="'+(h||"")+'" placeholder="0"></td>';
    });
    rows+='<td style="text-align:center;font-weight:800;color:'+(rt>0?"#2563eb":"#94a3b8")+'">'+(rt||"—")+'</td>';
    rows+='<td><button class="delbtn" data-rowidx="'+i+'">&#10005;</button></td></tr>';
  });
  var gt=db.reduce(function(a,b){return a+b;},0);
  rows+='<tr class="tot-row"><td class="l" colspan="3" style="font-weight:800;font-size:13px;padding-left:14px">DAILY TOTAL</td>';
  db.forEach(function(h){rows+='<td style="text-align:center;font-size:14px;color:'+(h>0?"#1d4ed8":"#94a3b8")+'">'+h+'</td>';});
  rows+='<td style="text-align:center;font-size:16px;color:#1d4ed8;font-weight:900">'+gt+'</td><td></td></tr>';
  document.getElementById("tbody").innerHTML=rows;
  renderHist();
  var rfsp=document.getElementById("sb-rfs-pane");
  if(rfsp&&rfsp.style.display!=="none")renderSB();
}function ch(i,f,v){var e=JSON.parse(JSON.stringify(getE(curIdx)));e[i][f]=v;setE(curIdx,e);renderWeek();}
function del(i){if(!confirm("Delete this entry?"))return;var e=JSON.parse(JSON.stringify(getE(curIdx)));e.splice(i,1);setE(curIdx,e);renderWeek();}
function addBlankRow(){var e=JSON.parse(JSON.stringify(getE(curIdx)));e.push({id:"n"+Date.now(),type:"",ticket:"",desc:"",mon:0,tue:0,wed:0,thu:0,fri:0});setE(curIdx,e);renderWeek();}
function submitRow(){
  var type=document.getElementById("nt").value;
  var ticket=document.getElementById("nk").value.trim();
  var desc=document.getElementById("nd").value.trim();
  if(!ticket&&!desc){alert("Enter a ticket number or description.");return;}
  var entry={id:"n"+Date.now(),type:type,ticket:ticket,desc:desc,
    mon:+document.getElementById("nm").value||0,
    tue:+document.getElementById("nt2").value||0,
    wed:+document.getElementById("nw").value||0,
    thu:+document.getElementById("nth").value||0,
    fri:+document.getElementById("nf").value||0};
  var e=JSON.parse(JSON.stringify(getE(curIdx)));
  e.push(entry);setE(curIdx,e);clearBar();renderWeek();
}
function clearBar(){["nt","nk","nd","nm","nt2","nw","nth","nf"].forEach(function(id){document.getElementById(id).value="";});}
function nav(d){curIdx=Math.max(0,Math.min(weeks.length-1,curIdx+d));renderWeek();document.getElementById("ts-view").scrollTop=0;}
function jump(i){curIdx=i;showView("ts");showTab("rfs");renderWeek();document.getElementById("ts-view").scrollTop=0;}
function goToday(){var k=wkey(TODAY);var idx=weeks.findIndex(function(w){return w.wk===k;});if(idx>=0){curIdx=idx;renderWeek();}}
function showTab(t){
  var rfsp=document.getElementById("sb-rfs-pane");
  var incp=document.getElementById("sb-inc-pane");
  var hist=document.getElementById("sb-hist");
  if(rfsp)rfsp.style.display=t==="rfs"?"flex":"none";
  if(incp)incp.style.display=t==="inc"?"flex":"none";
  if(hist)hist.style.display=t==="hist"?"":"none";
  document.getElementById("t-rfs").className="sb-tab"+(t==="rfs"?" act":"");
  if(document.getElementById("t-inc"))document.getElementById("t-inc").className="sb-tab"+(t==="inc"?" act":"");
  document.getElementById("t-hist").className="sb-tab"+(t==="hist"?" act":"");
  if(t==="hist")renderHist();
  if(t==="rfs")renderSB();
  if(t==="inc")renderSBInc();
}
function renderSBInc(){
  var el=document.getElementById("sb-inc");if(!el)return;
  var q=((document.getElementById("inc-search-sb")||{}).value||"").toLowerCase().trim();
  if(incData.length===0){
    el.innerHTML='<div style="padding:20px 14px;color:#94a3b8;font-size:12px;text-align:center">No incidents imported.<br>Use the Incidents tab to import.</div>';
    return;
  }
  var list=incData.filter(function(r){
    if(!q)return true;
    return r.number.toLowerCase().indexOf(q)>=0||r.short_desc.toLowerCase().indexOf(q)>=0||(r.assigned_to||"").toLowerCase().indexOf(q)>=0;
  });
  var stateColor={"New":"#dbeafe","In Progress":"#fef3c7","On Hold":"#f1f5f9"};
  var stateTxt={"New":"#1d4ed8","In Progress":"#d97706","On Hold":"#64748b"};
  var h="";
  list.forEach(function(r){
    var sc=stateColor[r.state]||"#f1f5f9",st=stateTxt[r.state]||"#64748b";
    var desc=(r.short_desc||"").substring(0,55)+((r.short_desc||"").length>55?"…":"");
    h+='<div class="rfs-card" data-incnum="'+esc(r.number)+'" style="cursor:pointer">';
    h+='<div class="rfs-top"><span class="rfs-num" style="font-size:12px">'+esc(r.number)+'</span>';
    h+='<span style="font-size:10px;padding:2px 6px;border-radius:8px;font-weight:700;background:'+sc+';color:'+st+'">'+esc(r.state)+'</span></div>';
    h+='<div class="rfs-desc">'+esc(desc)+'</div>';
    if(r.assigned_to)h+='<div style="font-size:10px;color:#94a3b8;margin-top:3px">'+esc(r.assigned_to)+'</div>';
    h+='</div>';
  });
  el.innerHTML=h;
}
function qfill(id){
  var r=getEffRFS().find(function(x){return x.rfs===id;});
  if(!r)return;
  showView("ts");
  document.getElementById("nt").value="RFS";
  document.getElementById("nk").value=r.rfs.trim();
  document.getElementById("nd").value=(r.desc||"").trim().substring(0,70);
  var p=document.getElementById("rfs-sel-prompt");if(p)p.style.display="none";
  document.getElementById("nm").focus();
}
function exportCSV(){
  var w=weeks[curIdx];var e=getE(curIdx);
  var hdr=["Type","Ticket","Description"].concat(w.labels.filter(function(l){return l;})).concat(["Total"]);
  var csv=hdr.join(",")+"\n";
  e.forEach(function(r){
    var hrs=DK.map(function(k){return +r[k]||0;});
    var tot=hrs.reduce(function(a,b){return a+b;},0);
    var desc=(r.desc||"").split('"').join("'");
    csv+='"'+(r.type||"")+'","'+(r.ticket||"")+'","'+desc+'",'+hrs.join(",")+","+tot+"\n";
  });
  var a=document.createElement("a");
  a.href="data:text/csv;charset=utf-8,"+encodeURIComponent(csv);
  a.download="timesheet_"+w.wk+".csv";a.click();
}
function showView(v){
  document.getElementById("ts-view").style.display=v==="ts"?"flex":"none";
  document.getElementById("dash-view").style.display=v==="dash"?"flex":"none";
  document.getElementById("inc-view").style.display=v==="inc"?"flex":"none";
  document.getElementById("v-ts").className="hbtn"+(v==="ts"?" act":"");
  document.getElementById("v-dash").className="hbtn"+(v==="dash"?" act":"");
  document.getElementById("v-inc").className="hbtn"+(v==="inc"?" act":"");
  if(v==="dash")renderDash();
  if(v==="inc")renderINC();
}
function setDashFlt(f){
  dashFlt=f;
  document.querySelectorAll(".dash-flt").forEach(function(b){b.className="btn btn-g btn-sm dash-flt"+(b.dataset.flt===f?" act":"");});
  renderDash();
}
function renderDash(){
  var rfsArr=getEffRFS();
  var rfsLog=computeRFSHours();
  var q=((document.getElementById("dash-search")||{}).value||"").toLowerCase().trim();
  var totBudOn=0,totLogOn=0,totBudOff=0,nAct=0,nDone=0,nBkt=0;
  rfsArr.forEach(function(r){
    if(!r.rfs.trim())return;
    totBudOn+=parseFloat(r.totalOnshore)||0;
    totLogOn+=rfsLog[normRFS(r.rfs)]||0;
    totBudOff+=parseFloat(r.totalOffshore)||0;
    if(r.status==="COMPLETED")nDone++;else if(r.status==="PENDING")nBkt++;else nAct++;
  });
  var totRem=Math.max(0,totBudOn-totLogOn);
  document.getElementById("dash-stats").innerHTML=
    sv("Active RFS",nAct,"entries")+sv("Completed",nDone,"RFS")+sv("Pending",nBkt,"RFS")+
    sv("ON Budget",totBudOn+"h","total onshore")+sv("ON Logged",totLogOn+"h","tracked")+
    sv("ON Remaining",totRem+"h","estimated");
  var rows="";
  rfsArr.forEach(function(r){
    if(!r.rfs.trim())return;
    var combo=(r.rfs+" "+r.desc+" "+r.group+" "+(r.name||"")).toLowerCase();
    if(q&&combo.indexOf(q)<0)return;
    if(dashFlt==="active"&&(r.status==="COMPLETED"||r.status==="PENDING"))return;
    if(dashFlt==="completed"&&r.status!=="COMPLETED")return;
    if(dashFlt==="pending"&&r.status!=="PENDING")return;
    var fm=r.rfs.match(/^RfS([0-9]{12})$/);
    var sn=fm?String(parseInt(fm[1],10)):r.rfs.replace(/^[A-Za-z]+[-#\s]*/,"");
    var ton=parseFloat(r.totalOnshore)||0,bon=parseFloat(r.balOnshore)||0;
    var toff=parseFloat(r.totalOffshore)||0,boff=parseFloat(r.balOffshore)||0;
    var logged=rfsLog[normRFS(r.rfs)]||0;
    var effRem=bon>0?Math.max(0,bon-logged):Math.max(0,ton-logged);
    var done=r.status==="COMPLETED",isBkt=!!r.bucket;
    var rc=done?"#94a3b8":effRem>5?"#15803d":effRem>0?"#a16207":"#dc2626";
    var chip=done?'<span class="schip s-done">Done</span>':r.status==="PENDING"?'<span class="schip" style="background:#fef3c7;color:#d97706">Pending</span>':'<span class="schip s-act">Active</span>';
    rows+='<tr data-rfsid="'+esc(r.rfs)+'">';
    rows+='<td style="padding-left:14px"><span style="font-weight:800;color:#1d4ed8;font-size:13px;cursor:pointer;text-decoration:underline;text-underline-offset:3px" onclick="showRFSDetail(this.closest(\'tr\').dataset.rfsid)" title="View hours report">'+esc(sn)+'</span>';
    if(r.rfs.trim()!==sn)rows+='<div style="font-size:9px;color:#94a3b8;font-family:monospace;margin-top:1px">'+esc(r.rfs)+'</div>';
    rows+='</td>';
    rows+='<td><span style="font-size:10px;font-weight:700;text-transform:uppercase;color:#64748b">'+esc(r.group||"")+'</span></td>';
    rows+='<td style="font-size:12px;color:#475569;max-width:240px">'+esc((r.desc||"").substring(0,70))+((r.desc||"").length>70?"…":"")+'</td>';
    rows+='<td style="text-align:center">'+chip+'</td>';
    rows+='<td style="text-align:right;font-weight:600">'+(ton?ton+"h":"—")+'</td>';
    rows+='<td style="text-align:right;color:#2563eb;font-weight:700">'+(logged?logged+"h":"—")+'</td>';
    rows+='<td style="text-align:right;font-weight:800;color:'+rc+'">'+(ton||bon?(effRem>0?effRem+"h":"0h"):"—")+'</td>';
    rows+='<td style="text-align:right;font-weight:600">'+(toff?toff+"h":"—")+'</td>';
    rows+='<td style="text-align:right;font-weight:600">'+(boff?boff+"h":(toff?toff+"h":"—"))+'</td>';
    rows+='<td style="text-align:right;white-space:nowrap;padding-right:10px">';
    rows+='<button class="btn btn-g btn-sm" style="padding:3px 8px;font-size:11px" onclick="openRFSModal(this.closest(\'tr\').dataset.rfsid)">&#9998; Edit</button> ';
    rows+='<button class="btn btn-sm" style="padding:3px 8px;font-size:11px;background:#fee2e2;color:#dc2626;border:none;border-radius:7px;cursor:pointer;font-weight:700" onclick="deleteRFSEntry(this.closest(\'tr\').dataset.rfsid)">&#10005;</button>';
    rows+='</td></tr>';
  });
  document.getElementById("dash-tbody").innerHTML=rows||'<tr><td colspan="10" style="text-align:center;padding:24px;color:#94a3b8">No entries match</td></tr>';
}
function openRFSModal(id){
  _dashEditId=id||null;
  document.getElementById("m-title").textContent=id?"Edit RFS":"Add New RFS";
  var rfield=document.getElementById("m-rfs");
  if(id){
    var r=getEffRFS().find(function(x){return x.rfs===id;});if(!r)return;
    rfield.value=r.rfs;rfield.disabled=true;
    document.getElementById("m-grp").value=r.group||"";
    document.getElementById("m-desc").value=r.desc||"";
    document.getElementById("m-ton").value=r.totalOnshore||"";
    document.getElementById("m-bon").value=r.balOnshore||"";
    document.getElementById("m-toff").value=r.totalOffshore||"";
    document.getElementById("m-boff").value=r.balOffshore||"";
    document.getElementById("m-status").value=r.status||"";
    document.getElementById("m-bucket").checked=!!r.bucket;
  } else {
    rfield.value="";rfield.disabled=false;
    ["m-grp","m-desc","m-ton","m-bon","m-toff","m-boff"].forEach(function(fid){document.getElementById(fid).value="";});
    document.getElementById("m-status").value="";
    document.getElementById("m-bucket").checked=false;
  }
  document.getElementById("rfs-modal").style.display="flex";
}
function closeRFSModal(){document.getElementById("rfs-modal").style.display="none";_dashEditId=null;}
function showRFSDetail(id){
  var r=getEffRFS().find(function(x){return x.rfs===id;});
  if(!r)return;
  var sn=normRFS(r.rfs)||r.rfs;
  var ton=+(r.totalOnshore||0),bon=+(r.balOnshore||0),tof=+(r.totalOffshore||0),bof=+(r.balOffshore||0);
  // collect per-week breakdown
  var weekRows=[];
  weeks.forEach(function(w,wi){
    var es=getE(wi);
    var dayTots={Mon:0,Tue:0,Wed:0,Thu:0,Fri:0};
    var wTotal=0;
    es.forEach(function(e){
      var t=(e.type||"").toUpperCase();
      var tk=e.ticket||"";
      var isRFS=t==="RFS"||(t===""&&/^[Rr][Ff][Ss][\s#-]?[0-9]/.test(tk));
      if(!isRFS)return;
      if(normRFS(tk)!==normRFS(r.rfs))return;
      DK.forEach(function(d,di){
        var h=+(e[d]||0);
        var dayName=["Mon","Tue","Wed","Thu","Fri"][di];
        if(dayName)dayTots[dayName]=(dayTots[dayName]||0)+h;
        wTotal+=h;
      });
    });
    if(wTotal>0)weekRows.push({label:(w.labels&&w.labels[0]?w.labels[0]+" "+w.year:w.wk),days:dayTots,total:wTotal});
  });
  var logged=weekRows.reduce(function(s,x){return s+x.total;},0);
  var effRem=bon>0?Math.max(0,bon-logged):Math.max(0,ton-logged);
  var effRemOf=bof>0?Math.max(0,bof-logged):Math.max(0,tof-logged);
  var h='<div style="margin-bottom:16px">';
  h+='<div style="font-size:22px;font-weight:900;color:#1e293b">'+esc(sn)+'</div>';
  h+='<div style="font-size:11px;color:#94a3b8;margin-top:2px">'+esc(r.rfs)+'</div>';
  if(r.desc)h+='<div style="font-size:13px;color:#334155;margin-top:4px">'+esc(r.desc)+'</div>';
  if(r.group)h+='<div style="font-size:11px;color:#64748b;margin-top:2px">Group: '+esc(r.group)+'</div>';
  h+='</div>';
  // stats
  h+='<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:18px">';
  function sc(label,val,sub){return'<div style="background:#f8fafc;border-radius:8px;padding:12px 14px"><div style="font-size:10px;font-weight:800;color:#94a3b8;text-transform:uppercase;letter-spacing:.6px">'+label+'</div><div style="font-size:22px;font-weight:900;color:#1e293b;margin:4px 0">'+val+'<span style="font-size:13px;font-weight:600;color:#64748b">h</span></div>'+(sub?'<div style="font-size:11px;color:#64748b">'+sub+'</div>':'')+'</div>';}
  h+=sc("ON Budget",ton>0?ton:"—",bon>0?"bal: "+bon+"h":"");
  h+=sc("Logged",logged,"onshore hrs");
  h+=sc("ON Remaining",effRem,bon>0?"from bal":"from budget");
  h+=sc("OFF Budget",tof>0?tof:"—",bof>0?"bal: "+bof+"h":"");
  h+='</div>';
  if(weekRows.length===0){
    h+='<div style="text-align:center;color:#94a3b8;padding:32px;font-size:13px">No hours logged for this RFS yet.</div>';
  } else {
    h+='<table style="width:100%;border-collapse:collapse;font-size:13px">';
    h+='<thead><tr style="background:#f8fafc">';
    ['Week','Mon','Tue','Wed','Thu','Fri','Total'].forEach(function(c){
      h+='<th style="padding:8px 10px;text-align:'+(c==='Week'?'left':'center')+';font-size:11px;font-weight:800;color:#64748b;text-transform:uppercase;letter-spacing:.4px;border-bottom:2px solid #e2e8f0;white-space:nowrap">'+c+'</th>';
    });
    h+='</tr></thead><tbody>';
    weekRows.forEach(function(wr){
      h+='<tr style="border-bottom:1px solid #f1f5f9">';
      h+='<td style="padding:7px 10px;font-weight:600;color:#334155">'+esc(wr.label)+'</td>';
      ['Mon','Tue','Wed','Thu','Fri'].forEach(function(d){
        var v=wr.days[d]||0;
        h+='<td style="padding:7px 10px;text-align:center;color:'+(v>0?'#1e293b':'#cbd5e1')+'">'+(v>0?v+'h':'—')+'</td>';
      });
      h+='<td style="padding:7px 10px;text-align:center;font-weight:800;color:#1d4ed8">'+wr.total+'h</td>';
      h+='</tr>';
    });
    h+='<tr style="border-top:2px solid #e2e8f0;background:#f8fafc"><td style="padding:8px 10px;font-weight:800;color:#1e293b">Total</td>';
    ['Mon','Tue','Wed','Thu','Fri'].forEach(function(d){
      var v=weekRows.reduce(function(s,w){return s+(w.days[d]||0);},0);
      h+='<td style="padding:8px 10px;text-align:center;font-weight:700;color:'+(v>0?'#1e293b':'#cbd5e1')+'">'+(v>0?v+'h':'—')+'</td>';
    });
    h+='<td style="padding:8px 10px;text-align:center;font-weight:900;color:#1d4ed8">'+logged+'h</td></tr>';
    h+='</tbody></table>';
  }
  document.getElementById("rfs-detail-body").innerHTML=h;
  document.getElementById("rfs-detail-modal").style.display="flex";
}
function saveRFSModal(){
  var id=document.getElementById("m-rfs").value.trim();
  if(!id){alert("RFS ID is required.");return;}
  var entry={rfs:id,name:"",
    desc:document.getElementById("m-desc").value.trim(),
    group:document.getElementById("m-grp").value.trim(),
    totalOnshore:document.getElementById("m-ton").value.trim(),
    balOnshore:document.getElementById("m-bon").value.trim(),
    totalOffshore:document.getElementById("m-toff").value.trim(),
    balOffshore:document.getElementById("m-boff").value.trim(),
    status:document.getElementById("m-status").value,
    bucket:document.getElementById("m-bucket").checked
  };
  if(_dashEditId){
    var isAdded=rfsOvr.added.some(function(a){return a.rfs===_dashEditId;});
    if(isAdded){
      var ai=rfsOvr.added.findIndex(function(a){return a.rfs===_dashEditId;});
      if(ai>=0)rfsOvr.added[ai]=entry;
    } else {
      var u={};["desc","group","totalOnshore","balOnshore","totalOffshore","balOffshore","status","bucket"].forEach(function(f){u[f]=entry[f];});
      rfsOvr.updated[_dashEditId]=u;
    }
  } else {
    if(getEffRFS().some(function(x){return x.rfs===id;})){alert("An RFS with this ID already exists.");return;}
    rfsOvr.added.push(entry);
  }
  saveRFSOvr();closeRFSModal();renderDash();renderSB();
}
function deleteRFSEntry(id){
  if(!confirm("Remove "+id+" from the RFS list?\n\nThis only removes it from the dashboard view — your logged hours are not affected."))return;
  if(rfsOvr.added.some(function(a){return a.rfs===id;})){
    rfsOvr.added=rfsOvr.added.filter(function(a){return a.rfs!==id;});
  } else {
    if(rfsOvr.deleted.indexOf(id)<0)rfsOvr.deleted.push(id);
  }
  saveRFSOvr();renderDash();renderSB();
}
// ===== CSV PARSER =====
function parseCSV(text){
  var rows=[],i=0,n=text.length;
  while(i<n){
    var row=[];
    while(i<n){
      var ch=text[i];
      if(ch==='"'){
        i++;var field="";
        while(i<n){
          if(text[i]==='"'){
            if(i+1<n&&text[i+1]==='"'){field+='"';i+=2;}
            else{i++;break;}
          } else {field+=text[i];i++;}
        }
        row.push(field);
        if(i<n&&text[i]===',')i++;
        else if(i<n&&(text[i]==='\r'||text[i]==='\n'))break;
      } else {
        var start=i;
        while(i<n&&text[i]!==','&&text[i]!=='\r'&&text[i]!=='\n')i++;
        row.push(text.slice(start,i));
        if(i<n&&text[i]===',')i++;
        else break;
      }
    }
    if(i<n&&text[i]==='\r')i++;
    if(i<n&&text[i]==='\n')i++;
    if(row.length>0&&!(row.length===1&&row[0]===""))rows.push(row);
  }
  return rows;
}

// ===== INCIDENT DATA =====
var incData=[];
var incFlt="";

function loadINC(){
  try{var s=localStorage.getItem("tt2025_inc");if(s)incData=JSON.parse(s);}catch(ex){incData=[];}
}
function saveINC(){
  try{localStorage.setItem("tt2025_inc",JSON.stringify(incData));}catch(ex){}
}

function importINCCSV(text){
  var rows=parseCSV(text);
  if(rows.length<2)return{added:0,updated:0};
  var headers=rows[0].map(function(h){return h.trim().toLowerCase();});
  var fi={
    number:headers.indexOf("number"),
    opened_at:headers.indexOf("opened_at"),
    short_desc:headers.indexOf("short_description"),
    assigned_to:headers.indexOf("assigned_to"),
    priority:headers.indexOf("priority"),
    state:headers.indexOf("state"),
    made_sla:headers.indexOf("made_sla"),
    updated_on:headers.indexOf("sys_updated_on")
  };
  // CSV only contains open incidents — replace entirely (closed = absent from CSV)
  var prevNums={};incData.forEach(function(x){prevNums[x.number]=true;});
  var newData=[];
  for(var r=1;r<rows.length;r++){
    var row=rows[r];
    if(!row[fi.number])continue;
    var num=row[fi.number].trim();
    if(!num)continue;
    var pri=(row[fi.priority]||"").trim();
    var priM=pri.match(/^\d+\s*-\s*(.+)$/);
    if(priM)pri=priM[1].trim();
    newData.push({
      number:num,
      opened_at:(row[fi.opened_at]||"").trim(),
      short_desc:(row[fi.short_desc]||"").trim(),
      assigned_to:(row[fi.assigned_to]||"").trim(),
      priority:pri,
      state:(row[fi.state]||"").trim(),
      made_sla:(row[fi.made_sla]||"").trim(),
      updated_on:(row[fi.updated_on]||"").trim()
    });
  }
  var added=newData.filter(function(x){return!prevNums[x.number];}).length;
  var closed=Object.keys(prevNums).filter(function(n){return!newData.find(function(x){return x.number===n;});}).length;
  incData=newData;
  saveINC();
  return{added:added,closed:closed,total:newData.length};
}

// ===== JIRA CSV IMPORT =====
function importJiraCSV(text){
  var rows=parseCSV(text);
  if(rows.length<2)return{updated:0,added:0,skipped:0};
  var headers=rows[0].map(function(h){return h.trim().toLowerCase();});
  var fi={
    type:headers.indexOf("issue type"),
    summary:headers.indexOf("summary"),
    status:headers.indexOf("status"),
    assignee:headers.indexOf("assignee"),
    updated:headers.indexOf("updated")
  };
  var updated=0,added=0,skipped=0;
  var jiraData=[];
  for(var r=1;r<rows.length;r++){
    var row=rows[r];
    if((row[fi.type]||"").trim()!=="Epic"){skipped++;continue;}
    var summary=(row[fi.summary]||"").trim();
    var status=(row[fi.status]||"").trim();
    var jiraStatus=status==="Done"?"COMPLETED":"";
    var m=summary.match(/[Rr][Ff][Ss]\s*(?:0*)(\d{4,})/);
    if(!m){skipped++;continue;}
    var digits=m[1];
    var padded=digits.padStart(6,"0");
    var normId="RfS000000"+padded;
    jiraData.push({rfs:normId,summary:summary,status:jiraStatus});
    var effRFS=getEffRFS();
    var existing=effRFS.find(function(x){return normRFS(x.rfs)===normRFS(normId);});
    if(existing){
      if(jiraStatus==="COMPLETED"&&existing.status!=="COMPLETED"){
        var isAdded=rfsOvr.added.some(function(a){return a.rfs===existing.rfs;});
        if(isAdded){
          var ai=rfsOvr.added.findIndex(function(a){return a.rfs===existing.rfs;});
          if(ai>=0)rfsOvr.added[ai].status="COMPLETED";
        } else {
          if(!rfsOvr.updated[existing.rfs])rfsOvr.updated[existing.rfs]={};
          rfsOvr.updated[existing.rfs].status="COMPLETED";
        }
        updated++;
      } else {skipped++;}
    } else {
      rfsOvr.added.push({rfs:normId,name:"",desc:summary,group:"",totalOnshore:"",balOnshore:"",totalOffshore:"",balOffshore:"",status:jiraStatus,bucket:false});
      added++;
    }
  }
  saveRFSOvr();
  try{localStorage.setItem("tt2025_jira",JSON.stringify(jiraData));}catch(ex){}
  return{updated:updated,added:added,skipped:skipped};
}

// ===== INCIDENT RENDER =====
function setIncFlt(f){
  incFlt=f;
  document.querySelectorAll(".inc-flt").forEach(function(b){b.className="btn btn-g btn-sm inc-flt"+(b.dataset.flt===f?" act":"");});
  renderINC();
}

function renderINC(){
  var q=((document.getElementById("inc-search")||{}).value||"").toLowerCase().trim();
  var filtered=incData.filter(function(inc){
    if(incFlt&&inc.state!==incFlt)return false;
    if(q){var combo=(inc.number+" "+inc.short_desc+" "+inc.assigned_to).toLowerCase();if(combo.indexOf(q)<0)return false;}
    return true;
  });
  // stat cards
  var nTotal=incData.length,nNew=0,nInProg=0,nOnHold=0;
  incData.forEach(function(inc){
    if(inc.state==="New")nNew++;
    else if(inc.state==="In Progress")nInProg++;
    else if(inc.state==="On Hold")nOnHold++;
  });
  document.getElementById("inc-stats").innerHTML=
    sv("Total",nTotal,"incidents")+sv("New",nNew,"open")+sv("In Progress",nInProg,"active")+sv("On Hold",nOnHold,"paused");
  var rows="";
  if(incData.length===0){
    rows='<tr><td colspan="7" style="text-align:center;padding:32px;color:#94a3b8;font-size:13px">No incidents imported yet. Use Import INC button.</td></tr>';
  } else if(filtered.length===0){
    rows='<tr><td colspan="7" style="text-align:center;padding:24px;color:#94a3b8">No incidents match</td></tr>';
  } else {
    filtered.forEach(function(inc){
      var stateChip="";
      if(inc.state==="New")stateChip='<span style="background:#dbeafe;color:#1d4ed8;font-size:10px;font-weight:700;padding:2px 8px;border-radius:10px">New</span>';
      else if(inc.state==="In Progress")stateChip='<span style="background:#ffedd5;color:#ea580c;font-size:10px;font-weight:700;padding:2px 8px;border-radius:10px">In Progress</span>';
      else if(inc.state==="On Hold")stateChip='<span style="background:#f1f5f9;color:#64748b;font-size:10px;font-weight:700;padding:2px 8px;border-radius:10px">On Hold</span>';
      else stateChip='<span style="font-size:12px;color:#475569">'+esc(inc.state)+'</span>';
      var snowBase=(window.TT_CONFIG&&window.TT_CONFIG.snowBase)||"https://YOUR-INSTANCE.service-now.com";
      var url=snowBase+"/nav_to.do?uri=incident.do?number="+encodeURIComponent(inc.number);
      rows+='<tr>';
      rows+='<td style="padding-left:14px"><a href="'+url+'" target="_blank" style="font-weight:800;color:#1d4ed8;text-decoration:underline;text-underline-offset:3px;font-size:13px">'+esc(inc.number)+'</a></td>';
      rows+='<td style="max-width:260px;color:#334155">'+esc((inc.short_desc||"").substring(0,80))+((inc.short_desc||"").length>80?"…":"")+'</td>';
      rows+='<td style="color:#475569">'+esc(inc.assigned_to)+'</td>';
      rows+='<td style="color:#475569">'+esc(inc.priority)+'</td>';
      rows+='<td>'+stateChip+'</td>';
      rows+='<td style="color:#64748b;font-size:12px">'+esc(inc.opened_at)+'</td>';
      rows+='<td style="text-align:center;font-size:12px;color:'+(inc.made_sla==="true"?"#15803d":"#dc2626")+'">'+esc(inc.made_sla)+'</td>';
      rows+='</tr>';
    });
  }
  document.getElementById("inc-tbody").innerHTML=rows;
}

// ===== BACKUP / RESTORE =====
function backupAll(){
  var payload={tt2025:edits,tt2025_rfs:rfsOvr,tt2025_inc:incData};
  var a=document.createElement("a");
  a.href="data:application/json;charset=utf-8,"+encodeURIComponent(JSON.stringify(payload,null,2));
  a.download="timetracker-backup-"+TODAY.toISOString().slice(0,10)+".json";
  a.click();
  showToast("Backup saved!");
}
function restoreAll(file){
  if(!file)return;
  var reader=new FileReader();
  reader.onload=function(e){
    try{
      var d=JSON.parse(e.target.result);
      if(d.tt2025)localStorage.setItem("tt2025",JSON.stringify(d.tt2025));
      if(d.tt2025_rfs)localStorage.setItem("tt2025_rfs",JSON.stringify(d.tt2025_rfs));
      if(d.tt2025_inc)localStorage.setItem("tt2025_inc",JSON.stringify(d.tt2025_inc));
      edits={};rfsOvr={added:[],updated:{},deleted:[]};incData=[];
      init();showToast("Data restored successfully!");
    }catch(ex){alert("Invalid backup file. Please select a .json file downloaded from this app.");}
  };
  reader.readAsText(file);
}
// ===== TOAST =====
function showToast(msg){
  var t=document.createElement("div");
  t.style.cssText="position:fixed;bottom:24px;right:24px;background:#1e293b;color:#f1f5f9;padding:12px 20px;border-radius:10px;font-size:13px;font-weight:600;z-index:9999;box-shadow:0 8px 24px rgba(0,0,0,.25);transition:opacity .4s";
  t.textContent=msg;
  document.body.appendChild(t);
  setTimeout(function(){t.style.opacity="0";setTimeout(function(){if(t.parentNode)t.parentNode.removeChild(t);},400);},3000);
}

// ===== AUTOCOMPLETE =====
function updateIncAutocomplete(){
  var inp=document.getElementById("nk");
  var ac=document.getElementById("inc-autocomplete");
  if(!inp||!ac)return;
  var val=inp.value;
  if(!/^inc/i.test(val)||incData.length===0){ac.style.display="none";return;}
  var q=val.toLowerCase();
  var matches=incData.filter(function(inc){
    return inc.number.toLowerCase().indexOf(q)>=0||inc.short_desc.toLowerCase().indexOf(q)>=0;
  }).slice(0,8);
  if(matches.length===0){ac.style.display="none";return;}
  var h="";
  matches.forEach(function(inc){
    var desc=(inc.short_desc||"").substring(0,60)+((inc.short_desc||"").length>60?"…":"");
    h+='<div class="ac-item" data-num="'+esc(inc.number)+'"><span class="ac-num">'+esc(inc.number)+'</span>'+esc(desc)+'</div>';
  });
  ac.innerHTML=h;
  ac.style.display="block";
}

document.addEventListener("DOMContentLoaded",function(){
  document.getElementById("ts-table").addEventListener("change",function(ev){
    if(ev.target.classList.contains("cell")){
      var tr=ev.target.closest("tr");if(!tr)return;
      var ri=+tr.dataset.rowidx;
      var field=ev.target.dataset.field;
      var val=ev.target.type==="number"?(+ev.target.value||0):ev.target.value;
      ch(ri,field,val);
    }
  });
  document.getElementById("ts-table").addEventListener("click",function(ev){
    if(ev.target.classList.contains("delbtn")){del(+ev.target.dataset.rowidx);}
  });
  document.getElementById("sb-rfs").addEventListener("click",function(ev){
    var card=ev.target.closest("[data-qid]");
    if(card&&card.dataset.qid)qfill(card.dataset.qid);
  });
  document.getElementById("sb-inc").addEventListener("click",function(ev){
    var card=ev.target.closest("[data-incnum]");
    if(card&&card.dataset.incnum){
      document.getElementById("nk").value=card.dataset.incnum;
      document.getElementById("inc-autocomplete").style.display="none";
    }
  });
  document.getElementById("nt").addEventListener("change",function(){
    var p=document.getElementById("rfs-sel-prompt");
    var v=(this.value||"").toUpperCase();
    if(v==="RFS"){showTab("rfs");if(p)p.style.display="";}
    else if(v==="INC"||this.value.toLowerCase()==="inc"){showTab("inc");if(p)p.style.display="none";}
    else{if(p)p.style.display="none";}
  });
  document.getElementById("rfs-modal").addEventListener("click",function(ev){
    if(ev.target===this)closeRFSModal();
  });

  // INC file import
  document.getElementById("inc-file-input").addEventListener("change",function(){
    var file=this.files[0];if(!file)return;
    var self=this;
    var reader=new FileReader();
    reader.onload=function(e){
      var text=new TextDecoder("windows-1252").decode(e.target.result);
      var res=importINCCSV(text);
      var ts=document.getElementById("inc-last-import");
      if(ts)ts.textContent="Last import: "+new Date().toLocaleTimeString();
      showToast("Imported "+res.total+" open incidents ("+res.added+" new, "+res.closed+" closed/removed)");
      renderINC();
      self.value="";
    };
    reader.readAsArrayBuffer(file);
  });

  // Jira file import
  document.getElementById("jira-file-input").addEventListener("change",function(){
    var file=this.files[0];if(!file)return;
    var self=this;
    var reader=new FileReader();
    reader.onload=function(e){
      var res=importJiraCSV(e.target.result);
      showToast("Jira sync: "+res.updated+" RFS updated, "+res.added+" added");
      renderDash();renderSB();
      self.value="";
    };
    reader.readAsText(file,"UTF-8");
  });

  // Ticket autocomplete
  document.getElementById("nk").addEventListener("input",function(){
    updateIncAutocomplete();
  });
  document.getElementById("nk").addEventListener("blur",function(){
    setTimeout(function(){
      var ac=document.getElementById("inc-autocomplete");
      if(ac)ac.style.display="none";
    },180);
  });
  document.getElementById("inc-autocomplete").addEventListener("mousedown",function(ev){
    var item=ev.target.closest(".ac-item");
    if(item&&item.dataset.num){
      document.getElementById("nk").value=item.dataset.num;
      document.getElementById("inc-autocomplete").style.display="none";
    }
  });

  window.addEventListener("beforeunload",function(e){
    if(Object.keys(edits).length>0){
      e.preventDefault();
      e.returnValue="You have timesheet data saved only in this browser. Use the Backup button to save it to a file first.";
    }
  });
  init();
});