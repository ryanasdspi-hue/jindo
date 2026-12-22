/* JindoBase • 4.58-inch display. See DISPLAY.md for the only allowed states.
   Use the same artwork for Canvas, 3D textures and film. */
(function(global){
  'use strict';
  const modes=Object.freeze(['smile','charging','emergency']);
  function resolve(s={}){
    if (s.emergency===true) return 'emergency';
    if (s.charging===true) return 'charging';
    return 'smile';
  }
  // Each bar covers 20 percentage points. Five bars indicates the top band.
  function cells(n){
    if (!Number.isFinite(n)||n<0||n>100) return null;
    return Math.ceil(n/20) || 0;
  }
  function draw(canvas,s={},seconds=0){
    const mode=resolve(s), c=canvas.getContext('2d'), w=canvas.width,h=canvas.height;
    c.save();
    c.setTransform(1,0,0,1,0,0);
    c.globalAlpha=1;c.globalCompositeOperation='source-over';
    c.fillStyle='#000';c.fillRect(0,0,w,h);
    const fit=Math.min(w/960,h/320);
    // The active panel is offset from the shell axis, per the G280 LCD UV.
    c.translate(w/2-30.46*fit,h/2+17.6*fit);c.scale(fit,fit);
    c.lineCap=c.lineJoin='round';
    function line(pts,color,weight,closed=false){
      c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);
      if(closed)c.closePath();
      if(weight){c.strokeStyle=color;c.lineWidth=weight;c.stroke()}
      else{c.fillStyle=color;c.fill()}
    }
    function box(x,y,w,h,r,col,stroke=0){
      c.beginPath();c.roundRect(x,y,w,h,r);
      if(stroke){c.lineWidth=stroke;c.strokeStyle=col;c.stroke()}
      else{c.fillStyle=col;c.fill()}
    }
    if(mode==='smile'){
      const u=s.waiting===true&&Number.isFinite(seconds)?Math.sin(seconds*Math.PI/2.4):0;
      // Retain the smile used in the film. Waiting moves it by at most 5 px.
      c.translate(30.46,-.1-5*u);
      for(const sign of [-1,1]){
        c.save();c.scale(sign,1);c.translate(175,0);
        c.beginPath();c.moveTo(-60,-10);c.bezierCurveTo(-37,-76,37,-76,60,-10);
        c.strokeStyle='#60decc';c.lineWidth=30;c.stroke();
        c.lineCap='butt';
        for (let x of [78,104])line([[x,45],[x+13,71]],'#f678b2',10);
        c.restore();
      }
      c.fillStyle='#f678b2';c.beginPath();c.ellipse(0,20.5,46.4,48.7,0,0,Math.PI);c.fill();
      c.fillStyle='#fce2ee';c.beginPath();c.ellipse(0,52.7,22.5,9,0,0,Math.PI*2);c.fill();
    }else if(mode==='charging'){
      const n=cells(s.battery);
      line([[-284,-104],[-367,13],[-309,13],[-333,100],[-232,-25],[-292,-25],[-262,-104]],'#ffd470',0,true);
      box(-182,-92,493,184,34,'#b3ffea',12);box(327,-31,20,62,9,'#b3ffea');
      if(n===null){
        for(const x of [-28,44,116])box(x,-7,42,14,7,'#c1e1dc');
      } else {
        for(let i=0;i<5;i++)box(-159+i*92,-68,79,136,13,i<n?'#6cf0bc':'#29454c');
      }
    }else{
      // Stroke lettering keeps the word legible without a font dependency.
      const red='#ff4d42',snow='#fff8f4';
      line([[-353,-88],[-421,48],[-285,48]],red,23,true);
      line([[-353,-34],[-353,-3]],snow,15);box(-361,13,16,16,8,snow);
      const glyph={
        E:[[[58,0],[0,0],[0,100],[58,100]],[[0,48],[47,48]]],
        M:[[[0,100],[0,0],[33,57],[66,0],[66,100]]],
        R:[[[0,100],[0,0],[40,0],[57,12],[57,38],[40,51],[0,51]],[[29,51],[61,100]]],
        G:[[[58,12],[43,0],[16,0],[0,16],[0,84],[16,100],[43,100],[59,86],[59,55],[36,55]]],
        N:[[[0,100],[0,0],[59,100],[59,0]]],
        C:[[[59,14],[44,0],[15,0],[0,17],[0,83],[15,100],[44,100],[59,86]]],
        Y:[[[0,0],[31,51],[62,0]],[[31,51],[31,100]]]
      };
      c.save();c.translate(-239,-61);c.scale(.88,1.1);
      for (const ch of 'EMERGENCY'){for(const pts of glyph[ch])line(pts,snow,16);c.translate(86,0)}
      c.restore();box(-246,81,677,13,6,red);
    }
    c.restore();return mode;
  }
  const api=Object.freeze({modes,resolve,cells,draw});
  global.JindoDisplay=api;
  if(typeof module!=='undefined' && module.exports)module.exports=api;
})(globalThis);
