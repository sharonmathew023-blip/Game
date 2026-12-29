// Shared hero-name check for the menu form. Spaces and Malayalam names are valid.
export function validateHeroName(raw){
  const name=String(raw??'').trim().replace(/\s+/g,' ');
  if(!name)return {ok:false,name:'',message:'ENTER YOUR NAME'};
  return {ok:true,name,message:''};
}
