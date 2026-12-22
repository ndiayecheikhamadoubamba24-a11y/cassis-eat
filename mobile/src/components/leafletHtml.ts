import type { Prison } from '@cassis/shared';
import { commandeOuverte } from '@cassis/shared';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Page Leaflet 1.9.4 autonome affichant les établissements. */
export function leafletHtml(prisons: Prison[], position?: { lat: number; lng: number } | null) {
  const pins = prisons.map((p) => ({ id: p.id, lat: p.latitude, lng: p.longitude, nom: esc(p.nom), ville: esc(p.ville), ouvert: commandeOuverte(p.heure_limite_commande), limite: p.heure_limite_commande }));
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>html,body,#m{height:100%;margin:0;font-family:sans-serif}
.pin{width:36px;height:36px;border-radius:50%;border:2px solid #fff;box-shadow:0 2px 6px #0005;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700}
.o{background:linear-gradient(135deg,#566A35,#3C4A24)}.f{background:#718096}
.pop b{display:block;margin-bottom:2px}.pop button{margin-top:6px;background:#EC781E;color:#fff;border:0;border-radius:8px;padding:6px 10px;font-weight:700}</style></head>
<body><div id="m"></div><script>
var pins=${JSON.stringify(pins)};var me=${JSON.stringify(position ?? null)};
var map=L.map('m',{zoomControl:false}).setView([14.6928,-17.4467],10);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© OpenStreetMap'}).addTo(map);
var b=[];pins.forEach(function(p){var ic=L.divIcon({className:'',html:'<div class="pin '+(p.ouvert?'o':'f')+'">⌂</div>',iconSize:[36,36],iconAnchor:[18,18]});
var m=L.marker([p.lat,p.lng],{icon:ic}).addTo(map);b.push([p.lat,p.lng]);
m.bindPopup('<div class="pop"><b>'+p.nom+'</b>'+p.ville+'<br>'+(p.ouvert?'Commandes jusqu\\'à '+p.limite:'Fermé pour aujourd\\'hui')+(p.ouvert?'<br><button onclick="choisir('+p.id+')">Commander ici</button>':'')+'</div>');});
if(me){L.circleMarker([me.lat,me.lng],{radius:8,color:'#fff',weight:2,fillColor:'#1DA1F2',fillOpacity:1}).addTo(map);b.push([me.lat,me.lng]);}
if(b.length)map.fitBounds(b,{padding:[30,30]});
function choisir(id){var msg=JSON.stringify({type:'prison',id:id});if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(msg);else window.parent.postMessage(msg,'*');}
</script></body></html>`;
}
