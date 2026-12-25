/* xf8410 博客颜色自定义：预设 + 自选，存 localStorage，三页同步 */
(function(){
  var KEY='xf8410-theme-v1';
  var PRESETS={
    '浅色':{bg:'#f6f8fa',card:'#ffffff',card2:'#eef2f6',text:'#1f2328',muted:'#59636e',border:'#d0d7de',accent:'#2563eb',accent2:'#7c3aed',header:'rgba(255,255,255,.94)'},
    '深色':{bg:'#0d1117',card:'#161b22',card2:'#1c2128',text:'#e6edf3',muted:'#8b949e',border:'#30363d',accent:'#58a6ff',accent2:'#c084fc',header:'rgba(13,17,23,.92)'},
    '粉色':{bg:'#fff5f8',card:'#ffffff',card2:'#ffe4ee',text:'#4a2436',muted:'#96657a',border:'#f3c6d8',accent:'#ec4899',accent2:'#a855f7',header:'rgba(255,245,248,.94)'},
    '蓝色':{bg:'#eff6ff',card:'#ffffff',card2:'#dbeafe',text:'#172554',muted:'#5b6b8c',border:'#bfdbfe',accent:'#0284c7',accent2:'#4f46e5',header:'rgba(239,246,255,.94)'},
    '绿色':{bg:'#f0fdf4',card:'#ffffff',card2:'#dcfce7',text:'#14532d',muted:'#5f7a68',border:'#bbf7d0',accent:'#16a34a',accent2:'#0d9488',header:'rgba(240,253,244,.94)'},
    '紫色':{bg:'#faf5ff',card:'#ffffff',card2:'#f3e8ff',text:'#3b0764',muted:'#7c6a94',border:'#e9d5ff',accent:'#9333ea',accent2:'#db2777',header:'rgba(250,245,255,.94)'},
    '米黄':{bg:'#fffbeb',card:'#fffdf5',card2:'#fef3c7',text:'#451a03',muted:'#8a7355',border:'#fde68a',accent:'#d97706',accent2:'#dc2626',header:'rgba(255,251,235,.94)'}
  };
  var FIELDS=[['bg','背景'],['card','卡片'],['text','文字'],['accent','强调色'],['accent2','第二强调色']];
  function load(){try{return JSON.parse(localStorage.getItem(KEY))||null}catch(e){return null}}
  function apply(t){
    var r=document.documentElement.style;
    Object.keys(t).forEach(function(k){r.setProperty('--'+k,t[k])});
    try{localStorage.setItem(KEY,JSON.stringify(t))}catch(e){}
    FIELDS.forEach(function(f){
      var el=document.getElementById('theme-'+f[0]);
      if(el&&/^#[0-9a-f]{6}$/i.test(t[f[0]]||''))el.value=t[f[0]];
    });
  }
  var current=load()||PRESETS['浅色'];
  apply(current);
  function hexToRgba(hex,a){
    var n=parseInt(hex.slice(1),16);
    return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+a+')';
  }
  function shade(hex,f){ /* f<1 变暗 f>1 变亮 */
    var n=parseInt(hex.slice(1),16),c=[(n>>16)&255,(n>>8)&255,n&255];
    c=c.map(function(v){v=f<1?Math.round(v*f):Math.round(v+(255-v)*(f-1));return Math.max(0,Math.min(255,v))});
    return '#'+c.map(function(v){return v.toString(16).padStart(2,'0')}).join('');
  }
  function isDark(hex){
    var n=parseInt(hex.slice(1),16);
    return (0.299*((n>>16)&255)+0.587*((n>>8)&255)+0.114*(n&255))<128;
  }
  function derive(t){ /* 自选背景/卡片后自动配边框、次级底、导航底 */
    var dark=isDark(t.bg);
    t.card2=shade(t.card,dark?1.18:0.94);
    t.border=shade(t.card,dark?1.45:0.82);
    t.muted=shade(t.text,dark?0.72:1.65);
    t.header=hexToRgba(t.bg,.94);
    return t;
  }
  document.addEventListener('DOMContentLoaded',function(){
    var btn=document.createElement('button');btn.id='themeBtn';btn.type='button';btn.textContent='🎨 颜色';
    var panel=document.createElement('div');panel.id='themePanel';
    var html='<h3>自定义博客颜色</h3><div class="theme-presets">';
    Object.keys(PRESETS).forEach(function(name){html+='<button type="button" data-preset="'+name+'">'+name+'</button>'});
    html+='</div>';
    FIELDS.forEach(function(f){
      html+='<label class="theme-row"><span>'+f[1]+'</span><input type="color" id="theme-'+f[0]+'" value="'+(current[f[0]]||'#ffffff')+'"></label>';
    });
    html+='<button type="button" id="themeReset">恢复默认浅色</button><p class="theme-tip">选好立刻生效，主页、赛道模拟器、Q版工作室三页同步，并记在这台设备浏览器里。</p>';
    panel.innerHTML=html;
    document.body.appendChild(panel);document.body.appendChild(btn);
    btn.addEventListener('click',function(){panel.classList.toggle('open')});
    panel.querySelectorAll('[data-preset]').forEach(function(b){
      b.addEventListener('click',function(){current=JSON.parse(JSON.stringify(PRESETS[b.dataset.preset]));apply(current)});
    });
    FIELDS.forEach(function(f){
      document.getElementById('theme-'+f[0]).addEventListener('input',function(e){
        current[f[0]]=e.target.value;apply(derive(current));
      });
    });
    document.getElementById('themeReset').addEventListener('click',function(){
      current=JSON.parse(JSON.stringify(PRESETS['浅色']));apply(current);
    });
  });
})();
