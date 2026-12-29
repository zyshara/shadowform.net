import {guildSlug} from "./kden.js";

export function characterMedia(client,secret,request=fetch) {
  const cache=new Map();
  let token,expires=0;
  return async(name,id)=>{
    const slug=guildSlug(name);
    if(!slug || !client || !secret)return {};
    const key=slug+":"+id;
    const hit=cache.get(key);
    if(hit?.expires>Date.now())return hit.value;
    const opts={signal:AbortSignal.timeout(3000),redirect:"error"};
    let value={};
    try {
      if(!token || expires<Date.now()){
        const auth=await request("https://oauth.battle.net/token",{...opts,method:"POST",
          headers:{Authorization:"Basic "+Buffer.from(client+":"+secret).toString("base64")},
          body:new URLSearchParams({grant_type:"client_credentials"})});
        if(!auth.ok)return {};
        const data=await auth.json();
        token=data.access_token;
        expires=Date.now()+Math.max(0,data.expires_in-60)*1000;
      }
      const result=await request("https://us.api.blizzard.com/profile/wow/character/"+encodeURIComponent(slug)+"/character-media?namespace=profile-forever-us&locale=en_US",
        {...opts,headers:{Authorization:"Bearer "+token}});
      if(result.status===401)token=null;
      if(result.ok){
        const data=await result.json();
        if(id && String(data.character?.id)!==id)return {};
        for(const asset of data.assets){
          if(!/^https:\/\/render\.worldofwarcraft\.com\/forever-us\//.test(asset.value))continue;
          if(asset.key==="main-raw")value.model=asset.value;
          if(asset.key==="avatar")value.avatar=asset.value;
        }
      }
    } catch { /* Rendering is optional. */ }
    if(cache.size>=400)cache.delete(cache.keys().next().value);
    cache.set(key,{value,expires:Date.now()+(value.model?3600000:60000)});
    return value;
  };
}
