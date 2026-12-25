// The sailing course: its lessons in order, what has been passed, and the
// screen that lists them. The orders of each lesson live in lessons.ts.
export const lessons=[
  {id:'sail',title:'Rumbos y velas',about:'Suelta la vela, llénala y ajústala en ceñida y al largo.',time:'3 min'},
  {id:'gybe',title:'Trasluchar',about:'Pasa la popa por el viento con la botavara controlada.',time:'3 min'},
  {id:'beat',title:'Ceñir hasta la boya',about:'Contra el viento no se va recto: llega en zigzag.',time:'4 min'}
] as const
export type LessonId=typeof lessons[number]['id']
export const isLesson=(mode:string):mode is LessonId=>lessons.some(l=>l.id===mode)
/** The first lesson not passed yet, or nothing once the course is done. */
export const nextLesson=(passed:readonly string[])=>lessons.find(l=>!passed.includes(l.id))

const key='ria-escuela'
export function progress(store:Pick<Storage,'getItem'|'setItem'>|undefined){
  let passed:LessonId[]=[]
  try{
    const saved:unknown=JSON.parse(store?.getItem(key)??'[]')
    if(Array.isArray(saved))passed=lessons.map(l=>l.id).filter(id=>saved.includes(id))
  }catch{}
  return {
    get passed(){return passed},
    pass(id:LessonId){
      if(passed.includes(id))return
      passed=lessons.map(l=>l.id).filter(l=>l===id||passed.includes(l))
      try{store?.setItem(key,JSON.stringify(passed))}catch{}
    }
  }
}

export function installCourse(begin:(id:LessonId)=>void){
  const get=(id:string)=>document.getElementById(id)!
  const screen=get('course-screen') as HTMLDialogElement,list=get('course-list')
  let store:Storage|undefined
  try{store=localStorage}catch{}
  const marks=progress(store)
  function show(){
    const next=nextLesson(marks.passed)
    get('course-progress').textContent=next?marks.passed.length+' de '+lessons.length+' lecciones hechas':'Curso completo · Repite la que quieras'
    list.replaceChildren(...lessons.map((lesson,i)=>{
      const item=document.createElement('li'),button=document.createElement('button')
      const done=marks.passed.includes(lesson.id)
      button.type='button'
      button.dataset.lesson=lesson.id
      button.classList.toggle('done',done)
      button.classList.toggle('next',lesson===next)
      const add=(tag:string,text:string)=>{
        const el=document.createElement(tag)
        el.textContent=text
        button.append(el)
      }
      add('b',done?'✓':String(i+1))
      add('strong',lesson.title)
      add('em',done?'Hecha':lesson===next?'Empieza aquí':lesson.time)
      add('span',lesson.about)
      button.onclick=()=>{
        screen.close()
        begin(lesson.id)
      }
      item.append(button)
      return item
    }))
  }
  get('course-close').onclick=()=>screen.close()
  screen.onclick=e=>{if(e.target===screen)screen.close()}
  return {
    open(){
      show()
      if(!screen.open)screen.showModal()
    },
    pass:marks.pass,
    /** What to offer once a lesson is passed. */
    after:(id:LessonId)=>lessons[lessons.findIndex(l=>l.id===id)+1]
  }
}
