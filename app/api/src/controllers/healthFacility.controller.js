import client from "../client.js";
const types = new Set(["HOSPITAL","HEALTH_CENTER","CLINIC","PHARMACY","LABORATORY","MATERNITY","EMERGENCY","OTHER"]);
function validate(body = {}) {
 const name=typeof body.name==="string"?body.name.trim():"", type=typeof body.type==="string"?body.type:"";
 const country=typeof body.country==="string"?body.country.trim():"", province=typeof body.province==="string"?body.province.trim():"";
 const city=typeof body.city==="string"?body.city.trim():"", address=typeof body.address==="string"?body.address.trim():"";
 const latitude=Number(body.latitude), longitude=Number(body.longitude);
 const phone=typeof body.phone==="string"?body.phone.trim():"", email=typeof body.email==="string"?body.email.trim():"";
 const website=typeof body.website==="string"?body.website.trim():"", openingHours=typeof body.openingHours==="string"?body.openingHours.trim():"";
 const services=Array.isArray(body.services)?body.services.filter(x=>typeof x==="string").map(x=>x.trim()).filter(Boolean).slice(0,30):[];
 if(name.length<2||name.length>160)return{error:"Le nom doit contenir entre 2 et 160 caractères."};
 if(!types.has(type))return{error:"Choisissez une catégorie valide."};
 if(!country||country.length>80||!city||city.length>100||!address||address.length>220)return{error:"Le pays, la ville et l'adresse sont obligatoires."};
 if(!Number.isFinite(latitude)||latitude < -90||latitude>90||!Number.isFinite(longitude)||longitude < -180||longitude>180)return{error:"Les coordonnées GPS sont invalides."};
 if(phone.length>40||email.length>160||website.length>200||openingHours.length>240)return{error:"Une information de contact est trop longue."};
 if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return{error:"Adresse e-mail invalide."};
 if(website&&!/^https?:\/\//i.test(website))return{error:"Le site web doit commencer par http:// ou https://."};
 return{data:{name,type,country,province:province||null,city,address,latitude,longitude,phone:phone||null,email:email||null,website:website||null,openingHours:openingHours||null,services}};
}
export default class HealthFacilityController {
 static async count(req,res){
  try{
   const count=await client.healthFacility.count({where:{verification:"VERIFIED"}});
   return res.status(200).json({count});
  }catch(error){console.error("Verified facility count failed:",error);return res.status(503).json({message:"Impossible de compter les établissements vérifiés."});}
 }
 static async list(req,res){
  try{
   const q=String(req.query.q||"").trim().slice(0,100), city=String(req.query.city||"").trim().slice(0,100), type=String(req.query.type||"");
   const where={verification:"VERIFIED",...(city?{city:{contains:city,mode:"insensitive"}}:{}),...(types.has(type)?{type}:{}),
    ...(q?{OR:[{name:{contains:q,mode:"insensitive"}},{address:{contains:q,mode:"insensitive"}},{services:{has:q}}]}:{})};
   const facilities=await client.healthFacility.findMany({where,orderBy:[{city:"asc"},{name:"asc"}],take:250,
    select:{facilityId:true,name:true,type:true,country:true,province:true,city:true,address:true,latitude:true,longitude:true,phone:true,email:true,website:true,services:true,openingHours:true,verification:true,createdBy:true}});
   return res.status(200).json({facilities});
  }catch(error){console.error("Health facility list failed:",error);return res.status(503).json({message:"Impossible de charger les établissements pour le moment."});}
 }
 static async mine(req,res){
  try{
   const facilities=await client.healthFacility.findMany({where:{createdBy:req.auth.userId},orderBy:{createdAt:"desc"},take:100,
    select:{facilityId:true,name:true,type:true,country:true,province:true,city:true,address:true,latitude:true,longitude:true,phone:true,email:true,website:true,services:true,openingHours:true,verification:true,createdBy:true}});
   return res.status(200).json({facilities});
  }catch(error){console.error("My facilities list failed:",error);return res.status(503).json({message:"Impossible de charger vos propositions."});}
 }

 static async pending(req,res){
  try{
   const facilities=await client.healthFacility.findMany({where:{verification:"PENDING"},orderBy:{createdAt:"asc"},take:200,
    select:{facilityId:true,name:true,type:true,country:true,province:true,city:true,address:true,latitude:true,longitude:true,phone:true,email:true,website:true,services:true,openingHours:true,createdAt:true}});
   return res.status(200).json({facilities});
  }catch(error){console.error("Pending facility review failed:",error);return res.status(503).json({message:"Impossible de charger les propositions."});}
 }
 static async setVerification(req,res){
  const verification=String(req.body?.verification||"");
  if(!["VERIFIED","REJECTED"].includes(verification))return res.status(400).json({message:"Statut de vérification invalide."});
  try{
   const result=await client.healthFacility.updateMany({where:{facilityId:req.params.facilityId,verification:"PENDING"},data:{verification}});
   if(!result.count)return res.status(404).json({message:"Proposition introuvable ou déjà traitée."});
   return res.status(200).json({message:verification==="VERIFIED"?"Établissement vérifié et publié.":"Proposition refusée."});
  }catch(error){console.error("Facility verification failed:",error);return res.status(503).json({message:"La vérification a échoué."});}
 }
 static async update(req,res){
  const parsed=validate(req.body);if(parsed.error)return res.status(400).json({message:parsed.error});
  try{
   const result=await client.healthFacility.updateMany({
    where:{facilityId:req.params.facilityId,createdBy:req.auth.userId},
    data:{...parsed.data,verification:"PENDING"}
   });
   if(!result.count)return res.status(404).json({message:"Établissement introuvable ou vous ne pouvez pas le modifier."});
   const facility=await client.healthFacility.findFirst({where:{facilityId:req.params.facilityId,createdBy:req.auth.userId},select:{facilityId:true,name:true,verification:true}});
   return res.status(200).json({message:"Modifications enregistrées. L'établissement repasse en attente de vérification.",facility});
  }catch(error){console.error("Health facility update failed:",error);return res.status(503).json({message:"La modification a échoué."});}
 }
 static async remove(req,res){
  try{
   const result=await client.healthFacility.deleteMany({where:{facilityId:req.params.facilityId,createdBy:req.auth.userId,verification:"PENDING"}});
   if(!result.count)return res.status(404).json({message:"Seules vos propositions en attente peuvent être supprimées."});
   return res.status(204).send();
  }catch(error){console.error("Health facility deletion failed:",error);return res.status(503).json({message:"La suppression a échoué."});}
 }

 static async create(req,res){
  const parsed=validate(req.body);if(parsed.error)return res.status(400).json({message:parsed.error});
  try{
   const facility=await client.$transaction(async (tx) => {
    const created=await tx.healthFacility.create({data:{...parsed.data,createdBy:req.auth.userId},select:{facilityId:true,name:true,type:true,city:true,verification:true}});
    await tx.facilityMember.create({data:{facilityId:created.facilityId,userId:req.auth.userId,role:"OWNER"}});
    return created;
   });
   return res.status(201).json({message:"Proposition enregistrée. Vous êtes propriétaire de cet espace d'établissement. Elle sera visible publiquement après vérification.",facility});
  }catch(error){console.error("Health facility creation failed:",error);return res.status(503).json({message:"L'enregistrement a échoué. Réessayez."});}
 }
}