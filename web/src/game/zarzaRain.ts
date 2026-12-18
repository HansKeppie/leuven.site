// Centimetre-scale water on both pitches of the roof lantern. Project
// distance onto the glass, then give each 55 cm bay its own downhill
// channels. Integer cycles meet the shared twelve-second rain clock.
export const roofRain = /* glsl */ `
uniform float uPaneTime, uPaneRain;
float roofSeed(float key){
  float n=fract(key*.1031);
  n*=n+33.33;
  return fract((n+n)*n);
}
vec2 onGlass(vec2 pane, float pixel){
  float paneID=floor(pane.y);
  float channels=fract(pane.y)*9.;
  float lane=floor(channels);
  float key=17.*paneID+lane+971.;
  float seed=roofSeed(key);
  float phase=fract(uPaneTime*(1.+floor(seed*4.))/12.+roofSeed(key+53.));
  float path=.027+.012*sin(14.*pane.x+key)+.003*sin(33.*pane.x-key);
  float x=fract(channels)*.0611-path;
  float run=min(1.546,1.83*phase*(.47+.53*phase));
  float offset=run-pane.x;
  float speed=smoothstep(.04,1.39,run);
  float head=length(vec2(x,offset*(1.-.53*speed)));
  float flow=smoothstep(.0,.24,uPaneRain-.55*seed)*(1.-smoothstep(.9,.999,phase));
  float wake=flow*smoothstep(-.008,.01,offset)*(1.-smoothstep(.0,.16+.566*seed,offset));
  float ribbon=wake*(1.-smoothstep(.001,.0035+pixel,abs(x)));
  // A small pinned bead in each cell joins the flowing one. The
  // emptied cell fills again as the tail of the stream clears it.
  float cell=floor(pane.x*13.);
  float spot=key+cell*41.;
  float speck=roofSeed(spot);
  float size=roofSeed(spot+621.);
  float cluster=roofSeed(paneID*17.+floor(lane*.5)+floor(cell*.25)*37.);
  float wet=smoothstep(.22,.91,.72*cluster+.64*roofSeed(spot+67.));
  float dx=(fract(channels)-.18-.64*speck)*.0611;
  float dy=(fract(pane.x*13.)-.18-.62*roofSeed(spot+97.))*.07692;
  float pin=length(vec2(dx,dy));
  float radius=.001+.009*size*size*uPaneRain;
  float joined=1.-smoothstep(.004,.018,abs(x));
  float drop=(1.-smoothstep(radius*.5,radius+pixel,pin))*wet*(1.-wake*joined);
  float bead=flow*(1.-smoothstep(.004,.009+.003*seed+pixel,head));
  float edge=smoothstep(1.502,1.558,pane.x+sin(21.*channels)*.006+.012*ribbon);
  float meniscus=1.-abs(2.*edge-1.);
  float film=max(max(drop,bead),max(ribbon*.62,meniscus*.6));
  float glint=max(drop*smoothstep(-.004,.003,dx-dy),bead*smoothstep(-.008,.004,x-offset*.47));
  glint=max(glint,max(ribbon*smoothstep(-.003,.003,x)*.58,.57*meniscus));
  return vec2(film,glint)*uPaneRain*(1.-smoothstep(.008,.025,pixel));
}
// Broad patches of moving light filtered by the same falling water.
// The two drifting waves complete their periods at the clock boundary.
float roofLight(vec2 p){
  float cycle=uPaneTime*.523598776;
  float line=sin(p.x*23.-cycle*3.+1.47*sin(14.*p.y-cycle));
  float bend=sin(p.y*18.+1.54*sin(p.x*11.+cycle*2.));
  return uPaneRain*(.094*smoothstep(.83,1.86,line+bend)-.024);
}
`;
