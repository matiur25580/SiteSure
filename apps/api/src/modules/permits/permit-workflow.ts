export type PermitStatus="draft"|"submitted"|"approved"|"rejected"|"active"|"suspended"|"completed"|"cancelled";
const transitions:Record<PermitStatus,PermitStatus[]>={draft:["submitted","cancelled"],submitted:["approved","rejected","cancelled"],approved:["active","cancelled"],rejected:["draft","cancelled"],active:["suspended","completed"],suspended:["active","cancelled"],completed:[],cancelled:[]};
export function canTransitionPermit(from:PermitStatus,to:PermitStatus):boolean{return transitions[from]?.includes(to)??false;}
export function assertPermitWindow(startAt:Date,endAt:Date,now=new Date()):void{
 if(Number.isNaN(startAt.getTime())||Number.isNaN(endAt.getTime())||endAt<=startAt)throw new Error("Permit end time must be after its start time");
 if(endAt.getTime()-startAt.getTime()>7*24*60*60*1000)throw new Error("A permit cannot exceed a seven-day validity window");
 if(startAt<new Date(now.getTime()-5*60*1000))throw new Error("Permit start time cannot be in the past");
}
