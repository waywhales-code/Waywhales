/* A perspective camera, analytical translucent ellipsoids and an articulated
   triangle mesh. All scene geometry is in the same three-dimensional space. */
(() => {
  "use strict";
  const TAU = Math.PI * 2;
  const camera = 7.6;
  const startYaw = -.36, startPitch = .11;
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const unit = a => { const length=Math.hypot(...a)||1; return a.map(x=>x/length); };
  const rgba = (c,a) => "rgba("+c.join(",")+","+a+")";

  // Semiaxes, optical tint of each shell, from the figure to the exterior.
  const shells=[
    [.37,1.19,.25,[180,181,235]], [.48,1.29,.34,[139,165,241]],
    [.60,1.39,.42,[213,137,188]], [.75,1.48,.54,[248,188,119]],
    [.89,1.59,.66,[216,130,165]], [1.01,1.70,.76,[132,129,231]],
    [1.14,1.80,.87,[129,170,237]], [1.26,1.91,.96,[227,181,109]],
    [1.39,2.01,1.06,[240,212,175]]
  ].map(([x,y,z,c])=>({x,y,z,c,ix:1/(x*x),iy:1/(y*y),iz:1/(z*z)}));

  const rot = (cy,sy,cp,sp,p) => {
    const z=-sy*p[0]+cy*p[2];
    return [cy*p[0]+sy*p[2],cp*p[1]-sp*z,sp*p[1]+cp*z];
  };
  const spherePoint = (s, lon, lat) => [s.x*Math.cos(lat)*Math.cos(lon),s.y*Math.sin(lat),s.z*Math.cos(lat)*Math.sin(lon)];

  // Cross-sections are elliptical anatomically shaped lofts, not flat sprites.
  function sculpture() {
    const faces=[];
    function loft(rings, segments=14, sculpt) {
      const row = rings.map(([y,wx,wz,x=0,z=0],r)=>Array.from({length:segments},(_,j)=>{
        const t=TAU*j/segments;
        const p=[x+wx*Math.sin(t),y,z+wz*Math.cos(t)];
        if(sculpt)sculpt(p,t,r);
        return p;
      }));
      const normals=row.map((ring,i)=>ring.map((p,j)=>{
        const before=ring[(j+segments-1)%segments],after=ring[(j+1)%segments];
        const high=row[Math.min(i+1,row.length-1)][j],low=row[Math.max(0,i-1)][j];
        const e=after.map((n,k)=>n-before[k]),f=high.map((n,k)=>n-low[k]);
        return unit([e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]]);
      }));
      for(let i=1;i<row.length;i++)for(let j=0;j<segments;j++){
        const k=(j+1)%segments, a=row[i-1][j], b=row[i-1][k], c=row[i][k], d=row[i][j];
        const vn=[normals[i-1][j],normals[i-1][k],normals[i][k],normals[i][j]];
        const n=unit(vn.reduce((acc,p)=>acc.map((v,k)=>v+p[k]),[0,0,0]));
        faces.push({v:[a,b,c,d],n,vn});
      }
    }
    loft([
      [-.20,.12,.105,0,-.013],[-.145,.192,.14,0,-.016],[-.05,.216,.151],
      [.07,.205,.135],[.19,.178,.117],[.30,.185,.126],[.43,.223,.15],
      [.55,.250,.165],[.63,.245,.14],[.695,.207,.116],[.732,.108,.096],
      [.77,.071,.074],[.83,.065,.069],[.858,.079,.075,0,.007]
    ],24,(p,t,r)=>{
      const front=Math.max(0,Math.cos(t));
      if(r===6||r===7)p[2]+=.012*Math.sin(t*2)**2*front;
      if(r>5&&r<10)p[1]+=.008*Math.sin(t);
    });
    loft([
      [.79,.035,.063,0,.027],[.81,.064,.082,0,.025],[.84,.086,.096,0,.015],
      [.88,.101,.106,0,.007],[.93,.105,.113],[.975,.108,.112],
      [1.019,.107,.116,0,-.005],[1.062,.097,.109,0,-.013],
      [1.097,.079,.087,0,-.012],[1.119,.043,.053,0,-.012],[1.127,.002,.003,0,-.012]
    ],28,(p,t,r)=>{
      const angle=Math.atan2(Math.sin(t),Math.cos(t));
      const nose=Math.exp(-angle*angle*16);
      if(r===3)p[2]+=.039*nose;
      if(r===4)p[2]+=.026*nose-.008*Math.exp(-((Math.abs(angle)-.55)**2)*14);
      if(r===5)p[2]+=.013*Math.max(0,Math.cos(t));
    });
    for(const side of [-1,1]){
      const arm=[
        [-.209,.011,.018,.331,.040],[-.19,.031,.023,.337,.044],[-.148,.041,.032,.337,.038],
        [-.08,.039,.037,.341,.025],[-.024,.033,.036,.348,.016],[.055,.043,.043,.353,.003],
        [.15,.056,.055,.352,-.01],[.24,.053,.058,.332,-.018],[.316,.047,.052,.316,-.022],
        [.402,.061,.071,.308,-.017],[.512,.071,.078,.286,-.001],
        [.601,.083,.086,.256,.003],[.655,.076,.073,.237,0],[.69,.035,.047,.212,0]
      ];
      loft(arm.map(([y,rx,rz,x,z])=>[y,rx,rz,x*side,z+(side===1?.018:0)]),12);
      const thumb=[[-.157,.006,.007,.302,.061],[-.13,.016,.018,.304,.062],[-.088,.020,.025,.309,.050],[-.064,.014,.021,.325,.043]];
      loft(thumb.map(([y,rx,rz,x,z])=>[y,rx,rz,side*x,z]),9);
      const leg=[
        [-1.125,.057,.116,.122,.070],[-1.103,.068,.140,.124,.068],
        [-1.06,.061,.1,.131,.034],[-.997,.044,.055,.133,-.012],[-.894,.049,.059,.139,-.030],
        [-.78,.067,.078,.145,-.033],[-.693,.072,.089,.148,-.025],
        [-.616,.059,.067,.14,-.003],[-.562,.067,.076,.139,.016],[-.51,.075,.08,.139,.014],
        [-.412,.085,.097,.147,.002],[-.291,.1,.114,.137,-.006],[-.179,.111,.13,.117,-.014],
        [-.09,.109,.123,.103,-.022],[-.035,.069,.089,.095,-.025]
      ];
      loft(leg.map(([y,rx,rz,x,z])=>[y,rx,rz,side*x,z+side*.025]),16);
    }
    return faces;
  }

  function createAura3D(canvas, callbacks={}) {
    if(!canvas || !canvas.getContext)return null;
    const ctx=canvas.getContext("2d",{alpha:true});
    const buffer=document.createElement("canvas"), shellCtx=buffer.getContext("2d",{alpha:true});
    if(!ctx||!shellCtx)return null;
    const body=sculpture();
    let yaw=startYaw,pitch=startPitch,zoom=1,selected=null;
    let width=1,height=1,dpr=1,cx=0,cy=0,scale=1,cosY=1,sinY=0,cosP=1,sinP=0;
    let animation=0,settle=0,moving=false,visible=true;
    let markers=[], layerHits=[], pointer=null, moved=false, pinch=null;
    let lastScale;
    const fingers=new Map();
    const screen=p=>{
      const c=rot(cosY,sinY,cosP,sinP,p), f=scale*camera/(camera-c[2]);
      return [cx+c[0]*f,cy-c[1]*f,c[2]];
    };
    const clampScale=v=>clamp(v,.8,1.8);
    const issue=()=>{
      if(!visible||animation)return;
      animation=requestAnimationFrame(()=>{animation=0;draw();});
    };
    function interact(){
      moving=true;
      clearTimeout(settle);
      settle=setTimeout(()=>{moving=false;issue();},110);
      issue();
    }

    // Cast the camera ray against each quadric. Rim lighting combines the
    // normal/view angle, two directional reflectors and an interference sheen.
    function translucentField() {
      const target = Math.min(moving?180:385,Math.ceil(width*dpr));
      const W=target,H=Math.max(1,Math.round(target*height/width));
      if(buffer.width!==W||buffer.height!==H){buffer.width=W;buffer.height=H;}
      const image=shellCtx.createImageData(W,H),pix=image.data;
      const ox=-sinY*cosP*camera, oy=sinP*camera, oz=cosY*cosP*camera;
      const inv=width/W/scale;
      const setup=shells.slice(1).map(s=>({s,C:ox*ox*s.ix+oy*oy*s.iy+oz*oz*s.iz-1}));
      for(let y=0;y<H;y++){
        const py=(cy-(y+.5)*width/W)/scale/camera;
        for(let x=0;x<W;x++){
          const px=((x+.5)-cx*W/width)*inv/camera;
          const z1=-sinP*py-cosP;
          const dx=cosY*px-sinY*z1,dy=cosP*py-sinP,dz=sinY*px+cosY*z1;
          let r=0,g=0,b=0,a=0;
          for(let k=0;k<8;k++){
            const item=setup[k],s=item.s;
            const A=dx*dx*s.ix+dy*dy*s.iy+dz*dz*s.iz;
            const B=ox*dx*s.ix+oy*dy*s.iy+oz*dz*s.iz;
            const disc=B*B-A*item.C;
            if(disc<=0)continue;
            const root=Math.sqrt(disc),t=(-B-root)/A;
            const wx=ox+t*dx,wy=oy+t*dy,wz=oz+t*dz;
            const u=wx*s.ix,v=wy*s.iy,w=wz*s.iz;
            const invN=1/Math.sqrt(u*u+v*v+w*w);
            const view=clamp(root*invN,0,1);
            const rim=1-view, r2=rim*rim, r4=r2*r2;
            const nx=(cosY*u+sinY*w)*invN;
            const nz0=(-sinY*u+cosY*w)*invN;
            const ny=cosP*v*invN-sinP*nz0;
            const nz=sinP*v*invN+cosP*nz0;
            const l=Math.max(0,-nx*.56+ny*.68+nz*.47);
            const gloss=Math.max(0,-nx*.64+ny*.47+nz*.61);
            const gl4=gloss*gloss*gloss*gloss, gl16=gl4*gl4*gl4*gl4;
            const accent=selected?.type==="band"&&selected.index===k+1;
            const alpha=clamp(.016+.040*l*l+.074*gl16 + (.37+.46*l+(accent?.27:0))*r4,.012,.94);
            const warm=(ny+nx*.8)*.5;
            const gain=.51+.52*l+.37*r2+(accent?.19:0);
            const pearly=(r4*.16+gl16*.17)*255;
            const cr=s.c[0]*gain+pearly+warm*8,cg=s.c[1]*gain+pearly,cb=s.c[2]*gain+pearly-warm*16;
            r=r*(1-alpha)+cr*alpha;g=g*(1-alpha)+cg*alpha;b=b*(1-alpha)+cb*alpha;
            a=a+alpha*(1-a);
          }
          if(a>.003){const j=(y*W+x)*4;pix[j]=r/a;pix[j+1]=g/a;pix[j+2]=b/a;pix[j+3]=255*a;}
        }
      }
      shellCtx.putImageData(image,0,0);
    }
    function line3D(points,color,weight=1) {
      if(points.length<2)return;
      ctx.beginPath();
      points.forEach((v,i)=>{const a=screen(v);if(i)ctx.lineTo(a[0],a[1]);else ctx.moveTo(a[0],a[1]);});
      ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.stroke();
    }
    function halo(x,y,rx,ry,rgb,alpha) {
      ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
      const gradient=ctx.createRadialGradient(0,0,0,0,0,1);
      gradient.addColorStop(0,rgba(rgb,alpha));gradient.addColorStop(.4,rgba(rgb,alpha*.50));
      gradient.addColorStop(1,rgba(rgb,0));ctx.fillStyle=gradient;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }

    function drawBody(){
      const solids=body.map(face=>{
        const pts=face.v.map(screen), n=rot(cosY,sinY,cosP,sinP,face.n);
        return {pts,n,vn:face.vn,z:pts.reduce((v,p)=>v+p[2],0)/4};
      }).filter(face=>face.n[2]>-.13).sort((a,b)=>a.z-b.z);
      const lift=selected?.type==="band"&&selected.index===0?22:0;
      function lit(normal) {
        const n=rot(cosY,sinY,cosP,sinP,normal);
        const left=Math.max(0,-.59*n[0]+.69*n[1]+.40*n[2]);
        const right=Math.max(0,.63*n[0]+.11*n[1]+.38*n[2]);
        const edge=(1-Math.max(0,n[2]))**2;
        const spec=Math.max(0,-n[0]*.5+n[1]*.45+n[2]*.74)**8;
        const r=48+left*122+right*62+edge*33+lift+spec*36;
        const g=49+left*111+right*38+edge*29+lift+spec*32;
        const b=73+left*126+right*38+edge*37+lift+spec*32;
        return [r+g+b,"rgb("+Math.round(r)+","+Math.round(g)+","+Math.round(b)+")"];
      }
      for(const {pts,vn} of solids){
        const samples=vn.map(lit);
        let lo=0,hi=0;
        for(let i=1;i<4;i++){if(samples[i][0]<samples[lo][0])lo=i;if(samples[i][0]>samples[hi][0])hi=i;}
        let paint=samples[lo][1];
        if(!moving&&hi!==lo && samples[hi][0]-samples[lo][0]>2){
          const gradient=ctx.createLinearGradient(pts[lo][0],pts[lo][1],pts[hi][0],pts[hi][1]);
          gradient.addColorStop(0,samples[lo][1]);gradient.addColorStop(1,samples[hi][1]);paint=gradient;
        }
        ctx.fillStyle=paint;ctx.strokeStyle=paint;ctx.lineWidth=.54;
        ctx.beginPath();pts.forEach((p,i)=>{if(i)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1]);});
        ctx.closePath();ctx.fill();ctx.stroke();
      }
    }
    const orbits=[];
    [2,4,6,8].forEach((band,n)=>{
      const s=shells[band];
      for(let j=0;j<4;j++){
        const points=[];
        for(let m=0;m<=88;m++){
          const t=TAU*m/88,phase=j*1.72+n*.77;
          const latitude=(j-1.6)*.44 + .17*Math.sin(t*2+phase)+.26*Math.cos(t-phase);
          points.push(spherePoint(s,t,latitude));
        }orbits.push({points,band,major:j===2,width:j===2?1:.64});
      }
      for(let j=0;j<3;j++){
        const points=[];
        const longitude=j*TAU/3+.36*n;
        for(let m=0;m<=56;m++){
          const lat=-1.42+2.84*m/56;
          points.push(spherePoint(s,longitude+.44*Math.sin(lat*2+n*.4),lat));
        }orbits.push({points,band,major:false,width:.7});
      }
    });
    for(const band of [4,7]){
      const s=shells[band];
      for(let j=0;j<5;j++){
        const points=[];
        for(let m=0;m<68;m++){
          const t=m/67,lon=-.24+t*3.94+band*.22;
          const lat=-.77+.53*Math.sin(lon*1.42+.4)+(.012*j)*Math.sin(t*Math.PI);
          points.push(spherePoint(s,lon,lat));
        }
        orbits.push({points,band,major:j===2,width:j===2?1.12:.45});
      }
    }
    function drawOrbits(front){
      for(const o of orbits){
        const color=shells[o.band].c;
        const strong=selected?.type==="band"&&selected.index===o.band;
        const a=strong?.59:front?(o.major?.32:.17):.07;
        ctx.lineWidth=o.width*(width<400?.84:1);ctx.strokeStyle=rgba(color,a);
        ctx.beginPath();let pen=false;
        for(const v of o.points){
          const p=screen(v);
          if((p[2]>=0)!==front){pen=false;continue;}
          if(!pen)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);pen=true;
        }
        ctx.stroke();
      }
    }
    function ground(){
      const s=shells[8],center=screen([0,-2.015,0]);
      halo(center[0],center[1],scale*.99,scale*.085,[172,129,169],.20);
      for(const radius of [.37,.65,.93]){
        const points=[];
        for(let i=0;i<80;i++){const t=TAU*i/79;points.push([Math.cos(t)*radius,-s.y,Math.sin(t)*radius*.85]);}
        line3D(points,"rgba(218,190,154,.25)",.72);
      }
    }
    let seed=139377;
    const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
    const dust=Array.from({length:170},()=>{
      const b=2+Math.floor(rand()*7), lon=rand()*TAU, lat=Math.asin(rand()*2-1);
      return {p:spherePoint(shells[b],lon,lat),size:.38+rand()*.63,c:shells[b].c};
    });
    // Semantic marker placements have real longitude and latitude. Camera
    // turns reveal the far side instead of moving a flat symbol horizontally.
    const marks=[
      [6,2.87,.42],[7,1.07,.91],[5,.32,-.02],[8,2.42,-.50],
      [4,-.14,-.49],[7,3.54,.18],[6,-.63,-.69],[7,2.46,.92],
      [5,.77,.24],[8,-1.34,.04],[4,2.89,-.29],[6,1.82,-.91],
      [6,.60,-.40],[8,1.69,.53],[7,-2.76,.66]
    ].map(([b,lon,lat],i)=>({p:spherePoint(shells[b],lon,lat),b,i}));
    function roundLine(points){
      ctx.beginPath();points.forEach(([x,y],j)=>{if(j)ctx.lineTo(x,y);else ctx.moveTo(x,y);});ctx.stroke();
    }
    function smallCircle(x,y,r){ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.stroke();}
    function drawGlyph(id){
      // Original signs drawn at unit radius. Their forms parallel the atlas.
      switch(id){
        case 0:ctx.beginPath();ctx.moveTo(-.64,-.18);ctx.bezierCurveTo(-.62,-.64,-.09,-.78,0,-.35);ctx.bezierCurveTo(.29,-.88,.81,-.44,.58,-.06);ctx.lineTo(0,.61);ctx.closePath();ctx.stroke();break;
        case 1:for(const y of [-.42,0,.42])roundLine([[-.62,y],[.59,y]]);break;
        case 2:smallCircle(-.29,.04,.39);smallCircle(.31,-.02,.37);break;
        case 3:smallCircle(-.23,-.33,.23);smallCircle(.30,-.20,.20);roundLine([[-.62,.49],[-.48,.06],[-.10,-.01],[.15,.42]]);roundLine([[.14,.02],[.46,.07],[.61,.49]]);break;
        case 4:roundLine([[-.66,.08],[-.37,.08],[-.16,-.48],[.08,.57],[.31,-.14],[.63,-.14]]);break;
        case 5:ctx.beginPath();ctx.moveTo(-.73,0);ctx.quadraticCurveTo(0,-.85,.73,0);ctx.quadraticCurveTo(0,.85,-.73,0);ctx.stroke();smallCircle(0,0,.17);break;
        case 6:roundLine([[0,-.7],[.55,.08],[.14,.59],[-.49,.31],[0,-.7]]);break;
        case 7:roundLine([[-.45,-.58],[.45,.58],[-.52,.04],[.61,-.3],[-.45,-.58]]);break;
        case 8:roundLine([[-.58,.44],[.58,-.45]]);smallCircle(-.43,.33,.23);smallCircle(.42,-.31,.23);break;
        case 9:for(const [x,y] of [[0,-.42],[-.42,.34],[.42,.34]])smallCircle(x,y,.20);roundLine([[-.43,.32],[0,-.4],[.44,.32],[-.43,.32]]);break;
        case 10:ctx.beginPath();ctx.arc(0,0,.49,-2.4,1.47);ctx.stroke();smallCircle(-.13,-.1,.12);break;
        case 11:ctx.beginPath();ctx.ellipse(0,0,.53,.26,-.67,0,TAU);ctx.stroke();roundLine([[-.48,.51],[.41,-.43]]);break;
        case 12:smallCircle(-.18,-.34,.25);ctx.beginPath();ctx.moveTo(-.55,.60);ctx.quadraticCurveTo(-.46,0,-.13,-.02);ctx.quadraticCurveTo(.14,-.07,.26,.38);ctx.stroke();ctx.beginPath();ctx.arc(.16,.10,.55,-1.64,.97);ctx.stroke();break;
        case 13:roundLine([[0,-.62],[.15,-.13],[.59,.07],[.12,.22],[0,.66],[-.16,.19],[-.61,.04],[-.15,-.13],[0,-.62]]);break;
        default:roundLine([[.15,-.68],[-.42,.06],[-.04,.04],[-.17,.65],[.52,-.18],[.13,-.15],[.15,-.68]]);
      }
    }
    function drawMarks(front){
      const picks=marks.map(o=>({...o,s:screen(o.p)})).sort((a,b)=>a.s[2]-b.s[2]);
      for(const m of picks){
        if((m.s[2]>.03)!==front)continue;
        const selectedMark=selected?.type==="topic"&&selected.index===m.i;
        // Don't draw a rear glyph through the opaque central sculpture.
        if(!front && Math.abs(m.s[0]-cx)<scale*.31 && Math.abs(m.s[1]-cy)<scale*1.12)continue;
        const r=(width<400?8.3:10.4)*(front?1:.78)*(selectedMark?1.26:1);
        let color=shells[m.b].c;
        if(selectedMark)color=[255,228,167];
        const opacity=selectedMark?1:front?.93:.42;
        ctx.save();ctx.translate(m.s[0],m.s[1]);ctx.globalAlpha=opacity;
        if(selectedMark){ctx.shadowBlur=10;ctx.shadowColor=rgba(color,.7);}
        ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fillStyle=front?"rgba(18,16,34,.88)":"rgba(22,19,37,.58)";ctx.fill();
        ctx.lineWidth=1;ctx.strokeStyle=rgba(color,.95);ctx.stroke();ctx.shadowBlur=0;
        ctx.scale(r*.9,r*.9);ctx.lineWidth=.105;ctx.lineJoin="round";ctx.lineCap="round";ctx.strokeStyle=rgba(color,1);drawGlyph(m.i);ctx.restore();
        markers.push({x:m.s[0],y:m.s[1],r:Math.max(r+3,front?12:9),z:m.s[2],i:m.i});
      }
    }
    function dustPass(front){
      for(const d of dust){
        const p=screen(d.p);
        if((p[2]>=0)!==front)continue;
        ctx.fillStyle=rgba(d.c,front?.62:.22);ctx.beginPath();ctx.arc(p[0],p[1],d.size,0,TAU);ctx.fill();
      }
    }
    function contours(){
      // The limb is the locus of points whose normals are perpendicular to a
      // camera ray. In ellipsoid-normalized space it is a circle on a plane.
      const eye=[-sinY*cosP*camera,sinP*camera,cosY*cosP*camera];
      layerHits=shells.map((s,band)=>{
        const v=[eye[0]/s.x,eye[1]/s.y,eye[2]/s.z], n=unit(v), q=v.reduce((a,x)=>a+x*x,0);
        const h=[v[0]/q,v[1]/q,v[2]/q],rad=Math.sqrt(1-1/q);
        const u=unit([n[2],0,-n[0]]);
        const w=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]];
        const pts=[];
        for(let i=0;i<=100;i++){const a=TAU*i/100,c=Math.cos(a)*rad,e=Math.sin(a)*rad;
          pts.push(screen([(h[0]+u[0]*c+w[0]*e)*s.x,(h[1]+u[1]*c+w[1]*e)*s.y,(h[2]+u[2]*c+w[2]*e)*s.z]));
        }
        const on=selected?.type==="band"&&selected.index===band;
        if(band>0){
          ctx.beginPath();pts.forEach(([x,y],i)=>{if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});
          ctx.lineWidth=on?2.3:band===8?1.2:.69;
          ctx.strokeStyle=rgba(s.c,on?.98:band===8?.77:.43);ctx.stroke();
        }
        return pts;
      });
    }
    function draw(){
      const r=canvas.getBoundingClientRect();
      width=Math.round(r.width);height=Math.round(r.height);
      if(width<8||height<8)return;
      if(lastScale!==zoom){lastScale=zoom;callbacks.onScale?.(zoom);}
      dpr=Math.min(window.devicePixelRatio||1,2);
      const W=Math.round(width*dpr),H=Math.round(height*dpr);
      if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
      scale=Math.min(width*.305,height*.216)*zoom;
      cx=width*.5;cy=height*.486;
      cosY=Math.cos(yaw);sinY=Math.sin(yaw);cosP=Math.cos(pitch);sinP=Math.sin(pitch);
      halo(cx,cy,scale*1.73,scale*2.35,[104,83,151],.22);
      halo(cx-scale*.22,cy-scale*1.20,scale*1.04,scale*1.18,[121,109,174],.16);
      ground();translucentField();
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality=moving?"low":"high";
      ctx.drawImage(buffer,0,0,width,height);
      markers=[];drawOrbits(false);dustPass(false);drawMarks(false);
      halo(cx,cy,scale*.53,scale*1.32,[166,150,219],.27);
      drawBody();drawOrbits(true);contours();dustPass(true);drawMarks(true);
    }

    function hit(e){
      const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
      for(let i=markers.length-1;i>=0;i--){
        const m=markers[i];if(Math.hypot(x-m.x,y-m.y)<m.r)return ["topic",m.i];
      }
      let nearest=null,dist=Infinity;
      for(let band=0;band<layerHits.length;band++){
        const pts=layerHits[band];
        for(let i=1;i<pts.length;i++){
          const a=pts[i-1],b=pts[i],vx=b[0]-a[0],vy=b[1]-a[1],dx=x-a[0],dy=y-a[1];
          const t=clamp((dx*vx+dy*vy)/(vx*vx+vy*vy||1),0,1),d=(dx-t*vx)**2+(dy-t*vy)**2;
          if(d<dist){dist=d;nearest=band;}
        }
      }
      if(Math.abs(x-cx)<scale*.35 && Math.abs(y-cy)<scale*1.13) return ["band",0];
      return nearest!==null && dist<(scale*.20)**2?["band",nearest]:null;
    }
    function pick(e){const target=hit(e);if(target)callbacks.onPick?.(...target,e);else callbacks.onLeave?.();}
    function hover(e){const target=hit(e);if(target)callbacks.onHover?.(...target,e);else callbacks.onLeave?.();}
    const gap=()=>{const [a,b]=[...fingers.values()];return Math.hypot(a.x-b.x,a.y-b.y);};
    canvas.style.touchAction="pan-y";canvas.style.cursor="grab";
    canvas.addEventListener("pointerdown",e=>{
      if(e.button!==0 && e.pointerType==="mouse")return;
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(fingers.size===1){pointer={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch};moved=false;}
      else if(fingers.size===2){pinch={size:gap(),zoom};moved=true;pointer=null;}
      try{canvas.setPointerCapture(e.pointerId);}catch{}
    });
    canvas.addEventListener("pointermove",e=>{
      if(!fingers.has(e.pointerId)){if(e.pointerType==="mouse")hover(e);return;}
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(pinch&&fingers.size===2){zoom=clampScale(pinch.zoom*gap()/Math.max(1,pinch.size));interact();return;}
      if(!pointer||pointer.id!==e.pointerId)return;
      const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
      if(!moved&&Math.hypot(dx,dy)>4){moved=true;callbacks.onLeave?.();canvas.style.cursor="grabbing";}
      if(moved){yaw=pointer.yaw+dx*.012;pitch=clamp(pointer.pitch+dy*.007,-.88,.88);interact();}
    });
    function pointerEnd(e,cancel){
      if(!fingers.has(e.pointerId))return;
      if(!cancel && !moved && pointer?.id===e.pointerId)pick(e);
      fingers.delete(e.pointerId);if(fingers.size<2)pinch=null;
      if(!fingers.size){pointer=null;canvas.style.cursor="grab";moved=false;}
    }
    canvas.addEventListener("pointerup",e=>pointerEnd(e,false));
    canvas.addEventListener("pointercancel",e=>pointerEnd(e,true));
    canvas.addEventListener("pointerleave",()=>{if(!fingers.size)callbacks.onLeave?.();});
    canvas.addEventListener("dblclick",()=>reset());
    canvas.addEventListener("wheel",e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();zoom=clampScale(zoom*Math.exp(-e.deltaY*.008));interact();}},{passive:false});
    function reset(){yaw=startYaw;pitch=startPitch;zoom=1;selected=null;interact();}
    canvas.addEventListener("keydown",e=>{
      if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","+","-","="].includes(e.key))return;
      e.preventDefault();
      if(e.key==="Home"){reset();return;}
      if(e.key==="ArrowLeft")yaw-=.24;
      if(e.key==="ArrowRight")yaw+=.24;
      if(e.key==="ArrowUp")pitch=clamp(pitch-.12,-.88,.88);
      if(e.key==="ArrowDown")pitch=clamp(pitch+.12,-.88,.88);
      if(e.key==="+"||e.key==="=")zoom=clampScale(zoom+.15);
      if(e.key==="-")zoom=clampScale(zoom-.15);
      interact();
    });
    if(window.ResizeObserver)new ResizeObserver(issue).observe(canvas);
    else window.addEventListener("resize",issue);
    if(window.IntersectionObserver)new IntersectionObserver(items=>{
      visible=items[0].isIntersecting;if(visible)issue();
    },{rootMargin:"150px"}).observe(canvas);
    issue();
    return {
      setScale(value){zoom=clampScale(Number(value)||1);interact();},
      reset,turn(radians){yaw+=Number(radians)||0;interact();},
      setSelection(type,index){
        if(type===selected?.type && index===selected?.index)return;
        if(!type&&!selected)return;
        selected=type?{type,index}:null;issue();
      },
      render:issue
    };
  }
  window.createAura3D=createAura3D;
})();
