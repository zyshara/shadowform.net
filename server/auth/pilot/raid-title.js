// Format for display only. Keep the name and icon separate in edit forms.
export function raidTitle({title,icon}){
  let name=String(title || "").trim();
  const prefix=icon || name.match(/^\p{Extended_Pictographic}\uFE0F?/u)?.[0] || "🌺";
  while(name.startsWith(prefix))name=name.slice(prefix.length).replace(/^\uFE0F/,"").trimStart();
  return name ? prefix+" "+name : prefix;
}
