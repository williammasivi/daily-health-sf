import React,{useCallback,useEffect,useMemo,useState} from "react";
import axios from "axios";
import {MapContainer,TileLayer,Marker,Popup,useMap} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import mainConfig from "../config/main.config";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
 iconRetinaUrl:"https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
 iconUrl:"https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
 shadowUrl:"https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png"
});
const categories=[
 {value:"",label:"Toutes les structures"},{value:"HOSPITAL",label:"Hôpitaux"},{value:"HEALTH_CENTER",label:"Centres de santé"},
 {value:"CLINIC",label:"Cliniques"},{value:"PHARMACY",label:"Pharmacies"},{value:"LABORATORY",label:"Laboratoires"},
 {value:"MATERNITY",label:"Maternités"},{value:"EMERGENCY",label:"Urgences"},{value:"OTHER",label:"Autres services"}
];
const labels={HOSPITAL:"Hôpital",HEALTH_CENTER:"Centre de santé",CLINIC:"Clinique",PHARMACY:"Pharmacie",LABORATORY:"Laboratoire",MATERNITY:"Maternité",EMERGENCY:"Service d’urgence",OTHER:"Autre service"};
const emptyForm={name:"",type:"HOSPITAL",country:"République démocratique du Congo",province:"",city:"",address:"",latitude:"",longitude:"",phone:"",email:"",website:"",openingHours:"",services:""};
const api=()=>axios.create({baseURL:mainConfig.BACKEND_URL.replace(/\/$/,""),headers:{Authorization:`Bearer ${localStorage.getItem("token")||""}`}});
function Recenter({center}){const map=useMap();useEffect(()=>{if(center)map.flyTo(center,13,{duration:.8});},[center,map]);return null;}
function FacilityMap({facilities,center,userLocation}){
 return <MapContainer center={center||[0,20]} zoom={center?12:3} scrollWheelZoom className="h-full w-full">
  <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>
  <Recenter center={center}/>
  {userLocation&&<Marker position={userLocation}><Popup>Votre position (sur cet appareil)</Popup></Marker>}
  {facilities.map(item=><Marker key={item.facilityId} position={[item.latitude,item.longitude]}>
   <Popup><div className="min-w-44"><strong>{item.name}</strong><p>{labels[item.type]||item.type} · {item.city}</p><p>{item.address}</p>{item.phone&&<p>{item.phone}</p>}<span className="text-xs text-emerald-700">Établissement vérifié</span><br/><a target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${item.latitude}&mlon=${item.longitude}#map=16/${item.latitude}/${item.longitude}`}>Voir sur OpenStreetMap</a></div></Popup>
  </Marker>)}
 </MapContainer>;
}
export default function PharmacyLocator(){
 const [facilities,setFacilities]=useState([]),[query,setQuery]=useState(""),[city,setCity]=useState(""),[type,setType]=useState("");
 const [center,setCenter]=useState(null),[userLocation,setUserLocation]=useState(null),[loading,setLoading]=useState(false);
 const [error,setError]=useState(""),[notice,setNotice]=useState(""),[showForm,setShowForm]=useState(false),[form,setForm]=useState(emptyForm),[saving,setSaving]=useState(false),[editingId,setEditingId]=useState(null);
 const isAdmin=localStorage.getItem("userRole")==="ADMIN";
 const [pending,setPending]=useState([]),[reviewing,setReviewing]=useState(""),[mine,setMine]=useState([]);
 const loadFacilities=useCallback(async()=>{
  setLoading(true);setError("");
  try{const response=await api().get("/api/health-facilities",{params:{q:query.trim()||undefined,city:city.trim()||undefined,type:type||undefined}});
   setFacilities(response.data.facilities||[]);
  }catch(err){setError(err.response?.data?.message||"Impossible de charger les établissements. Vérifiez votre connexion.");}
  finally{setLoading(false);}
 },[query,city,type]);
 useEffect(()=>{loadFacilities();api().get("/api/health-facilities/mine").then(response=>setMine(response.data.facilities||[])).catch(()=>setMine([]));},[loadFacilities]);
 useEffect(()=>{
  if(!isAdmin)return;
  api().get("/api/health-facilities/pending").then(response=>setPending(response.data.facilities||[])).catch(()=>setPending([]));
 },[isAdmin]);
 const reviewFacility=async(facilityId,verification)=>{
  setReviewing(facilityId);setError("");setNotice("");
  try{
   const response=await api().patch(`/api/health-facilities/${facilityId}/verification`,{verification});
   setNotice(response.data.message);setPending(items=>items.filter(item=>item.facilityId!==facilityId));
   if(verification==="VERIFIED")await loadFacilities();
  }catch(err){setError(err.response?.data?.message||"La vérification a échoué.");}
  finally{setReviewing("");}
 };
 const locateMe=()=>{
  setError("");setNotice("");
  if(!navigator.geolocation){setError("La géolocalisation n'est pas prise en charge par cet appareil.");return;}
  setNotice("Autorisez la localisation dans la fenêtre de votre téléphone.");
  navigator.geolocation.getCurrentPosition(position=>{
   const coords=[position.coords.latitude,position.coords.longitude];setUserLocation(coords);setCenter(coords);
   setForm(old=>({...old,latitude:String(coords[0]),longitude:String(coords[1])}));setNotice("Votre position a été obtenue. Les établissements vérifiés autour de vous s'afficheront lorsqu'ils seront disponibles dans l'annuaire.");
  },err=>{setError(err.code===1?"Autorisation GPS refusée. Vous pouvez rechercher une ville manuellement.":"Position indisponible. Essayez la recherche par ville.");setNotice("");},{enableHighAccuracy:true,timeout:12000,maximumAge:60000});
 };
 const searchCity=async()=>{
  if(!city.trim()){setError("Saisissez d'abord une ville.");return;}
  setError("");setNotice("Recherche de la ville…");
  try{const response=await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(city.trim())}`,{headers:{"Accept-Language":"fr"}});
   if(!response.ok)throw new Error();const data=await response.json();
   if(!data.length){setNotice("");setError("Ville introuvable. Essayez un autre nom.");return;}
   const coords=[Number(data[0].lat),Number(data[0].lon)];setCenter(coords);setUserLocation(null);setNotice(`Carte centrée sur ${city.trim()}.`);
  }catch{setNotice("");setError("La recherche de ville est momentanément indisponible.");}
 };
 const saveFacility=async event=>{
  event.preventDefault();setSaving(true);setError("");setNotice("");
  const payload={...form,latitude:Number(form.latitude),longitude:Number(form.longitude),services:form.services.split(",").map(x=>x.trim()).filter(Boolean)};
  try{const response=editingId?await api().put(`/api/health-facilities/${editingId}`,payload):await api().post("/api/health-facilities",payload);setNotice(response.data.message||"Proposition envoyée.");setForm(emptyForm);setEditingId(null);setShowForm(false);await loadFacilities();const mineResponse=await api().get("/api/health-facilities/mine");setMine(mineResponse.data.facilities||[]);}
  catch(err){setError(err.response?.data?.message||"Impossible d'enregistrer cette proposition.");}
  finally{setSaving(false);}
 };
 const editFacility=item=>{setEditingId(item.facilityId);setForm({...emptyForm,...item,services:(item.services||[]).join(", "),latitude:String(item.latitude),longitude:String(item.longitude)});setShowForm(true);setError("");setNotice("");window.scrollTo({top:document.body.scrollHeight,behavior:"smooth"});};
 const deleteFacility=async item=>{if(!window.confirm("Supprimer cette proposition en attente ?"))return;setError("");setNotice("");try{await api().delete(`/api/health-facilities/${item.facilityId}`);setNotice("Proposition supprimée.");setMine(items=>items.filter(x=>x.facilityId!==item.facilityId));await loadFacilities();}catch(err){setError(err.response?.data?.message||"La suppression a échoué.");}};
 const counts=useMemo(()=>facilities.length,[facilities]);
 const update=(key,value)=>setForm(old=>({...old,[key]:value}));
 return <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-8">
  <div className="mx-auto max-w-7xl">
   <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-blue-600">Réseau sanitaire</p><h1 className="mt-2 text-3xl font-extrabold text-slate-800">Trouver un service de santé</h1><p className="mt-2 text-base text-slate-600">Recherchez les hôpitaux, centres de santé, cliniques et autres services sanitaires.</p></div><button onClick={()=>setShowForm(v=>!v)} className="rounded-xl bg-blue-700 px-4 py-3 font-semibold text-white hover:bg-blue-800">{showForm?"Fermer le formulaire":"Proposer un établissement"}</button></div>
   {error&&<div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
   {notice&&<div role="status" className="mb-4 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">{notice}</div>}
   <section className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
    <div className="grid grid-cols-1 gap-3 md:grid-cols-[1.2fr_1fr_1fr_auto_auto]">
     <input value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>e.key==="Enter"&&loadFacilities()} placeholder="Nom, adresse ou service" className="rounded-lg border border-slate-300 px-3 py-3 text-sm"/>
     <input value={city} onChange={e=>setCity(e.target.value)} onKeyDown={e=>e.key==="Enter"&&searchCity()} placeholder="Ville (ex. Goma, Butembo)" className="rounded-lg border border-slate-300 px-3 py-3 text-sm"/>
     <select value={type} onChange={e=>setType(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-3 text-sm">{categories.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}</select>
     <button onClick={()=>{loadFacilities();if(city.trim())searchCity();}} className="rounded-lg bg-slate-800 px-4 py-3 text-sm font-semibold text-white">Rechercher</button>
     <button onClick={locateMe} className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-800">Autour de moi</button>
    </div>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500"><span>{loading?"Chargement…":`${counts} établissement(s) vérifié(s) dans les résultats`}</span><span>La position GPS n'est demandée que lorsque vous appuyez sur « Autour de moi ».</span></div>
   </section>
   <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(300px,.8fr)]">
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><h2 className="font-bold text-slate-800">Carte des établissements vérifiés</h2><span className="text-xs text-slate-500">OpenStreetMap</span></div><div className="h-[430px] w-full"><FacilityMap facilities={facilities} center={center} userLocation={userLocation}/></div></section>
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><h2 className="mb-3 font-bold text-slate-800">Établissements trouvés</h2>
     {loading?<p className="py-8 text-center text-sm text-slate-500">Chargement des établissements…</p>:facilities.length===0?<div className="rounded-xl bg-slate-50 p-5 text-center"><p className="font-semibold text-slate-700">Aucun établissement vérifié trouvé</p><p className="mt-2 text-sm text-slate-500">Essayez une autre ville ou catégorie. Vous pouvez aussi proposer une structure pour vérification.</p></div>:
      <div className="max-h-[390px] space-y-3 overflow-y-auto">{facilities.map(item=><article key={item.facilityId} className="rounded-xl border border-slate-200 p-3"><div className="flex items-start justify-between gap-2"><div><h3 className="font-bold text-slate-800">{item.name}</h3><p className="mt-1 text-xs text-blue-700">{labels[item.type]||item.type}</p></div><span className="shrink-0 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">Vérifié</span></div><p className="mt-2 text-sm text-slate-600">{item.address}, {item.city}</p>{item.phone&&<p className="mt-1 text-sm text-slate-600">{item.phone}</p>}{item.services?.length>0&&<p className="mt-1 text-xs text-slate-500">{item.services.join(" · ")}</p>}<a className="mt-3 inline-block text-sm font-semibold text-blue-700 underline" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${item.latitude}&mlon=${item.longitude}#map=16/${item.latitude}/${item.longitude}`}>Voir sur OpenStreetMap</a>{item.createdBy===localStorage.getItem("id")&&item.verification==="PENDING"&&<div className="mt-3 flex gap-2"><button onClick={()=>editFacility(item)} className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700">Modifier</button><button onClick={()=>deleteFacility(item)} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">Supprimer</button></div>}</article>)}</div>}
    </section>
   </div>
   {mine.length>0&&<section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-3 font-bold text-slate-800">Mes propositions d'établissements</h2><div className="space-y-3">{mine.map(item=><article key={item.facilityId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"><div><strong>{item.name}</strong><p className="text-sm text-slate-600">{labels[item.type]||item.type} · {item.city}</p><span className="text-xs font-semibold text-amber-700">{item.verification==="PENDING"?"En attente de vérification":item.verification==="VERIFIED"?"Vérifié":"Refusé"}</span></div>{item.verification==="PENDING"&&<div className="flex gap-2"><button onClick={()=>editFacility(item)} className="rounded-lg border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-700">Modifier</button><button onClick={()=>deleteFacility(item)} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700">Supprimer</button></div>}</article>)}</div></section>}{isAdmin&&<section className="mt-5 rounded-2xl border border-amber-200 bg-white p-5 shadow-sm"><div className="mb-3 flex items-center justify-between"><h2 className="font-bold text-slate-800">Vérification des propositions</h2><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">{pending.length} en attente</span></div>{pending.length===0?<p className="text-sm text-slate-500">Aucune proposition à vérifier.</p>:<div className="space-y-3">{pending.map(item=><article key={item.facilityId} className="rounded-xl border border-slate-200 p-3"><strong>{item.name}</strong><p className="mt-1 text-sm text-slate-600">{labels[item.type]||item.type} · {item.address}, {item.city}, {item.country}</p><p className="mt-1 text-xs text-slate-500">GPS : {item.latitude}, {item.longitude}</p><div className="mt-3 flex gap-2"><button disabled={!!reviewing} onClick={()=>reviewFacility(item.facilityId,"VERIFIED")} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{reviewing===item.facilityId?"Traitement…":"Vérifier et publier"}</button><button disabled={!!reviewing} onClick={()=>reviewFacility(item.facilityId,"REJECTED")} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 disabled:opacity-50">Refuser</button></div></article>)}</div>}</section>}
   {showForm&&<section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-xl font-bold text-slate-800">{editingId?"Modifier ma proposition":"Proposer un établissement sanitaire"}</h2><p className="mb-4 mt-1 text-sm text-slate-600">Les informations soumises restent en attente et ne seront pas affichées publiquement avant vérification.</p>
    <form onSubmit={saveFacility} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
     <label className="text-sm font-semibold text-slate-700">Nom de la structure<input required maxLength="160" value={form.name} onChange={e=>update("name",e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-3 font-normal"/></label>
     <label className="text-sm font-semibold text-slate-700">Catégorie<select value={form.type} onChange={e=>update("type",e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-3 font-normal">{categories.filter(x=>x.value).map(x=><option key={x.value} value={x.value}>{x.label}</option>)}</select></label>
     <label className="text-sm font-semibold text-slate-700">Pays<input required value={form.country} onChange={e=>update("country",e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-3 font-normal"/></label>
     <label className="text-sm font-semibold text-slate-700">Province / région<input value={form.province} onChange={e=>update("province",e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-3 font-normal"/></label>
     <label className="text-sm font-semibold text-slate-700">Ville<input required value={form.city} onChange={e=>update("city",e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-3 font-normal"/></label>
     <label className="text-sm font-semibold text-slate-700">Adresse complète<input required value={form.address} onChange={e=>update("address",e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-3 font-normal"/></label>
     <label className="text-sm font-semibold text-slate-700">Latitude<input required type="number" step="any" min="-90" max="90" value={form.latitude} onChange={e=>update("latitude",e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-3 font-normal"/></label>
     <label className="text-sm font-semibold text-slate-700">Longitude<input required type="number" step="any" min="-180" max="180" value={form.longitude} onChange={e=>update("longitude",e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-3 font-normal"/></label>
     <div className="flex items-end"><button type="button" onClick={locateMe} className="w-full rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm font-semibold text-blue-800">Utiliser ma position GPS</button></div>
     <label className="text-sm font-semibold text-slate-700">Téléphone<input value={form.phone} onChange={e=>update("phone",e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-3 font-normal"/></label>
     <label className="text-sm font-semibold text-slate-700">E-mail<input type="email" value={form.email} onChange={e=>update("email",e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-3 font-normal"/></label>
     <label className="text-sm font-semibold text-slate-700">Site web<input value={form.website} onChange={e=>update("website",e.target.value)} placeholder="https://" className="mt-1 w-full rounded-lg border border-slate-300 p-3 font-normal"/></label>
     <label className="text-sm font-semibold text-slate-700">Horaires<input value={form.openingHours} onChange={e=>update("openingHours",e.target.value)} placeholder="Ex. Lun–Sam, 8h–17h" className="mt-1 w-full rounded-lg border border-slate-300 p-3 font-normal"/></label>
     <label className="text-sm font-semibold text-slate-700 sm:col-span-2 lg:col-span-3">Services proposés (séparés par des virgules)<input value={form.services} onChange={e=>update("services",e.target.value)} placeholder="Consultation, maternité, laboratoire…" className="mt-1 w-full rounded-lg border border-slate-300 p-3 font-normal"/></label>
     <div className="flex flex-wrap gap-3 sm:col-span-2 lg:col-span-3"><button disabled={saving} className="rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white disabled:opacity-50">{saving?"Enregistrement…":editingId?"Enregistrer les modifications":"Envoyer pour vérification"}</button><button type="button" onClick={()=>{setShowForm(false);setEditingId(null);setForm(emptyForm);}} className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-slate-700">Annuler</button></div>
    </form>
   </section>}
   <p className="mt-5 text-xs leading-5 text-slate-500">Les établissements affichés sont ceux dont les informations ont été vérifiées. Une carte ou une coordonnée GPS ne garantit pas qu'un service est ouvert ou disponible en urgence. En cas d'urgence, contactez directement les services compétents.</p>
  </div>
 </main>;
}
