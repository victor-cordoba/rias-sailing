// Los navegadores guardan una semana los archivos de public/. Cada uno viaja con
// la huella de su contenido para que nunca se mezclen con los de otra versión.
let marks:Record<string,string>|undefined
function known(){
  if(marks)return marks
  try{
    marks=JSON.parse(document.getElementById('huellas')?.textContent||'{}') as Record<string,string>
  }catch{marks={}}
  return marks
}

export function stamped(url:string,table:Record<string,string>=known()){
  const mark=table[url.replace(/^\.\//,'')]
  return mark?url+'?v='+mark:url
}
