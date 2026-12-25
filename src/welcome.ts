/** Seconds the "you are back" notice stays once the player can see it. */
export const welcomeSeconds=6

/**
 * The notice that greets a restored voyage. It shows once, counts real time
 * from the first frame the player can read it, and never comes back by itself.
 * A voyage restored on hold keeps it until the clock runs: it says how to go on.
 */
export function createWelcome(){
  let due=false,held=false,since=-1
  return {
    /** A voyage was restored. `waiting` when it comes back paused. */
    greet(waiting=false){due=true;held=waiting;since=-1},
    /** A fresh start has nothing to announce. */
    clear(){due=false},
    /** Whether to show it this frame. `covered` while a screen hides the notices. */
    shown(now:number,paused:boolean,covered=false){
      if(!due||covered)return false
      if(held){
        if(paused)return true
        return due=false
      }
      if(since<0)since=now
      if(now-since<welcomeSeconds*1000)return true
      return due=false
    }
  }
}
