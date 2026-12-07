export type InspectionStatus="draft"|"submitted"|"reviewed";
export type CorrectiveActionStatus="open"|"in_progress"|"ready_for_verification"|"closed";
const inspectionTransitions:Record<InspectionStatus,InspectionStatus[]>={draft:["submitted"],submitted:["reviewed"],reviewed:[]};
const actionTransitions:Record<CorrectiveActionStatus,CorrectiveActionStatus[]>={open:["in_progress"],in_progress:["ready_for_verification"],ready_for_verification:["closed"],closed:[]};
export function canTransitionInspection(from:InspectionStatus,to:InspectionStatus){return inspectionTransitions[from]?.includes(to)??false;}
export function canTransitionCorrectiveAction(from:CorrectiveActionStatus,to:CorrectiveActionStatus){return actionTransitions[from]?.includes(to)??false;}
export function inspectionIsComplete(checklist:Array<{result:string}>){return checklist.length>0&&checklist.every(item=>["pass","fail","not_applicable"].includes(item.result));}
