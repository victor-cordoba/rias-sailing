// Con un dedo en la caña, el móvil no convierte el toque de otro dedo en «click».
// El botón responde al levantar cualquier dedo que se haya posado en él.
type Touch=Pick<PointerEvent,'pointerId'|'clientX'|'clientY'>
export function press(button:HTMLElement,action:()=>void,slack=18){
  let finger:number|undefined,answered=false
  button.onpointerdown=(e:Touch)=>{
    if(finger!==undefined)return
    finger=e.pointerId
    answered=false
    button.setPointerCapture(finger)
  }
  button.onpointercancel=(e:Touch)=>{if(finger===e.pointerId)finger=undefined}
  button.onpointerup=(e:Touch)=>{
    if(finger!==e.pointerId)return
    finger=undefined
    const r=button.getBoundingClientRect()
    if(e.clientX<r.left-slack||e.clientX>r.right+slack||e.clientY<r.top-slack||e.clientY>r.bottom+slack)return
    answered=true
    action()
  }
  // Teclado y lector de pantalla llegan solo como «click». El de un toque ya
  // atendido se descarta, por mucho que tarde en llegar.
  button.onclick=e=>{
    if(e.detail!==0&&answered)answered=false
    else action()
  }
}
