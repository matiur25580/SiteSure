import {Router} from "express";
import mongoose from "mongoose";
import {z} from "zod";
import {authenticate,requireOrganization,requirePermission} from "../auth/auth.middleware.js";
import {AuditEvent} from "../audit/audit-event.model.js";
import {Membership} from "../organizations/membership.model.js";
import {Inspection} from "./inspection.model.js";
import {CorrectiveAction} from "./corrective-action.model.js";
import {canTransitionInspection,canTransitionCorrectiveAction,inspectionIsComplete,type InspectionStatus,type CorrectiveActionStatus} from "./inspection-workflow.js";
export const inspectionRouter=Router();
const types=["workplace","fire_safety","equipment","electrical","housekeeping","ppe","custom"] as const;
const checklistSchema=z.array(z.object({key:z.string().trim().min(1).max(60),label:z.string().trim().min(2).max(240),result:z.enum(["pending","pass","fail","not_applicable"]).default("pending"),notes:z.string().trim().max(1000).default("")}).strict()).min(1).max(50).superRefine((items,ctx)=>{if(new Set(items.map(i=>i.key)).size!==items.length)ctx.addIssue({code:"custom",message:"Checklist keys must be unique"});});
const createSchema=z.object({title:z.string().trim().min(4).max(160),inspectionType:z.enum(types),siteLocation:z.string().trim().min(2).max(240),checklist:checklistSchema}).strict();
const updateSchema=z.object({title:z.string().trim().min(4).max(160).optional(),siteLocation:z.string().trim().min(2).max(240).optional(),checklist:checklistSchema.optional()}).strict().refine(v=>Object.keys(v).length>0);
const actionUpdateSchema=z.object({status:z.enum(["in_progress","ready_for_verification","closed"]),assignedTo:z.string().refine(mongoose.isValidObjectId).nullable().optional(),dueAt:z.string().datetime().optional(),completionNote:z.string().trim().max(2000).optional()}).strict();
const reviewSchema=z.object({reviewNote:z.string().trim().min(3).max(2000)}).strict();
export function inspectionRouterFactory(){return inspectionRouter;}
inspectionRouter.use(authenticate);
inspectionRouter.get("/:organizationId/inspections",requireOrganization,requirePermission("safety:read"),async(req,res,next)=>{try{
 const page=Math.max(1,Number(req.query.page)||1),limit=Math.min(100,Math.max(1,Number(req.query.limit)||25)),filter:Record<string,unknown>={organizationId:req.organizationMembership!.organizationId};
 if(typeof req.query.status==="string"&&["draft","submitted","reviewed"].includes(req.query.status))filter.status=req.query.status;
 if(typeof req.query.search==="string"&&req.query.search.trim()){const term=req.query.search.trim().slice(0,80).replace(/[.*+?^${}()|[\]\\]/g,"\\$&");filter.$or=[{reference:new RegExp(term,"i")},{title:new RegExp(term,"i")},{siteLocation:new RegExp(term,"i")}];}
 const [items,total]=await Promise.all([Inspection.find(filter).sort({createdAt:-1}).skip((page-1)*limit).limit(limit).populate("inspectorId","fullName email").lean(),Inspection.countDocuments(filter)]);
 res.json({items,page,limit,total,pages:Math.ceil(total/limit)});
 }catch(e){next(e);}});
inspectionRouter.post("/:organizationId/inspections",requireOrganization,requirePermission("inspections:manage"),async(req,res,next)=>{try{
 const parsed=createSchema.safeParse(req.body);if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",details:parsed.error.flatten()}});return;}
 const org=req.organizationMembership!.organizationId,reference=`INS-${new Date().getUTCFullYear()}-${new mongoose.Types.ObjectId().toString().slice(-6).toUpperCase()}`;
 const inspection=await Inspection.create({...parsed.data,organizationId:org,reference,inspectorId:req.auth!.userId,status:"draft"});
 await AuditEvent.create({organizationId:org,actorUserId:req.auth!.userId,action:"inspection.created",targetType:"inspection",targetId:inspection.id,metadata:{reference,inspectionType:inspection.inspectionType,checklistCount:inspection.checklist.length},ipAddress:req.ip});
 res.status(201).json({inspection});
 }catch(e){next(e);}});
inspectionRouter.get("/:organizationId/inspections/:inspectionId",requireOrganization,requirePermission("safety:read"),async(req,res,next)=>{try{
 if(!mongoose.isValidObjectId(req.params.inspectionId)){res.status(400).json({error:{code:"INVALID_INSPECTION_ID",message:"Inspection ID is invalid."}});return;}
 const inspection=await Inspection.findOne({_id:req.params.inspectionId,organizationId:req.organizationMembership!.organizationId}).populate("inspectorId","fullName email").populate("reviewedBy","fullName email").lean();
 if(!inspection){res.status(404).json({error:{code:"INSPECTION_NOT_FOUND",message:"Inspection was not found."}});return;}
 const actions=await CorrectiveAction.find({organizationId:req.organizationMembership!.organizationId,inspectionId:inspection._id}).populate("assignedTo","fullName email").lean();
 res.json({inspection,correctiveActions:actions});
 }catch(e){next(e);}});
inspectionRouter.patch("/:organizationId/inspections/:inspectionId",requireOrganization,requirePermission("inspections:manage"),async(req,res,next)=>{try{
 const parsed=updateSchema.safeParse(req.body);if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",details:parsed.error.flatten()}});return;}
 const org=req.organizationMembership!.organizationId,inspection=await Inspection.findOne({_id:req.params.inspectionId,organizationId:org});
 if(!inspection){res.status(404).json({error:{code:"INSPECTION_NOT_FOUND",message:"Inspection was not found."}});return;}
 if(inspection.status!=="draft"){res.status(409).json({error:{code:"INSPECTION_LOCKED",message:"Only draft inspections can be edited."}});return;}
 Object.assign(inspection,parsed.data);await inspection.save();
 await AuditEvent.create({organizationId:org,actorUserId:req.auth!.userId,action:"inspection.updated",targetType:"inspection",targetId:inspection.id,metadata:{reference:inspection.reference},ipAddress:req.ip});
 res.json({inspection});
 }catch(e){next(e);}});
inspectionRouter.post("/:organizationId/inspections/:inspectionId/submit",requireOrganization,requirePermission("inspections:manage"),async(req,res,next)=>{try{
 const org=req.organizationMembership!.organizationId,inspection=await Inspection.findOne({_id:req.params.inspectionId,organizationId:org});
 if(!inspection){res.status(404).json({error:{code:"INSPECTION_NOT_FOUND",message:"Inspection was not found."}});return;}
 if(inspection.status==="draft"&&!inspectionIsComplete(inspection.checklist)){res.status(422).json({error:{code:"CHECKLIST_INCOMPLETE",message:"Every checklist item must be marked pass, fail or not applicable."}});return;}
 if(inspection.status!=="draft"&&inspection.status!=="submitted"){res.status(409).json({error:{code:"INVALID_INSPECTION_TRANSITION",message:"Only draft or already-submitted inspections can be submitted."}});return;}
 const now=new Date(),failures=inspection.checklist.filter(item=>item.result==="fail");
 let updated=inspection,transitioned=false;
 if(inspection.status==="draft"){
  const changed=await Inspection.findOneAndUpdate({_id:inspection._id,organizationId:org,status:"draft"},{$set:{status:"submitted",submittedAt:now}},{new:true});
  if(!changed){const latest=await Inspection.findOne({_id:inspection._id,organizationId:org});if(latest?.status!=="submitted"){res.status(409).json({error:{code:"CONCURRENT_INSPECTION_UPDATE",message:"Inspection changed during submission. Reload and retry."}});return;}updated=latest;}else{updated=changed;transitioned=true;}
 }
 const actions=[];
 for(const item of failures){const reference=`CA-${new Date().getUTCFullYear()}-${new mongoose.Types.ObjectId().toString().slice(-6).toUpperCase()}`;
  const action=await CorrectiveAction.findOneAndUpdate({organizationId:org,inspectionId:inspection._id,findingKey:item.key},{$setOnInsert:{organizationId:org,reference,inspectionId:inspection._id,findingKey:item.key,description:item.notes.trim()||item.label,siteLocation:inspection.siteLocation,priority:"medium",dueAt:new Date((inspection.submittedAt??now).getTime()+7*86400000),status:"open"}},{new:true,upsert:true,setDefaultsOnInsert:true});
  actions.push(action);
 }
 if(transitioned)await AuditEvent.create({organizationId:org,actorUserId:req.auth!.userId,action:"inspection.submitted",targetType:"inspection",targetId:inspection.id,metadata:{reference:inspection.reference,failedChecks:failures.length,correctiveActionsCreated:actions.length},ipAddress:req.ip});
 res.json({inspection:updated,correctiveActions:actions});
 }catch(e){next(e);}});
inspectionRouter.patch("/:organizationId/inspections/:inspectionId/review",requireOrganization,requirePermission("inspections:manage"),async(req,res,next)=>{try{
 const parsed=reviewSchema.safeParse(req.body);if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",details:parsed.error.flatten()}});return;}
 const org=req.organizationMembership!.organizationId,updated=await Inspection.findOneAndUpdate({_id:req.params.inspectionId,organizationId:org,status:"submitted"},{$set:{status:"reviewed",reviewedBy:req.auth!.userId,reviewedAt:new Date(),reviewNote:parsed.data.reviewNote}},{new:true});
 if(!updated){res.status(409).json({error:{code:"INSPECTION_NOT_REVIEWABLE",message:"Inspection is missing or is not awaiting review."}});return;}
 await AuditEvent.create({organizationId:org,actorUserId:req.auth!.userId,action:"inspection.reviewed",targetType:"inspection",targetId:updated.id,metadata:{reference:updated.reference,reviewNote:parsed.data.reviewNote},ipAddress:req.ip});
 res.json({inspection:updated});
 }catch(e){next(e);}});
inspectionRouter.get("/:organizationId/corrective-actions",requireOrganization,requirePermission("corrective-actions:read"),async(req,res,next)=>{try{
 const page=Math.max(1,Number(req.query.page)||1),limit=Math.min(100,Math.max(1,Number(req.query.limit)||25)),filter:Record<string,unknown>={organizationId:req.organizationMembership!.organizationId};
 if(req.organizationMembership!.role==="worker")filter.assignedTo=req.auth!.userId;
 if(typeof req.query.status==="string"&&["open","in_progress","ready_for_verification","closed"].includes(req.query.status))filter.status=req.query.status;
 if(typeof req.query.priority==="string"&&["low","medium","high","critical"].includes(req.query.priority))filter.priority=req.query.priority;
 const [items,total]=await Promise.all([CorrectiveAction.find(filter).sort({dueAt:1,createdAt:-1}).skip((page-1)*limit).limit(limit).populate("assignedTo","fullName email").populate("inspectionId","reference title").lean(),CorrectiveAction.countDocuments(filter)]);
 res.json({items,page,limit,total,pages:Math.ceil(total/limit)});
 }catch(e){next(e);}});
inspectionRouter.patch("/:organizationId/corrective-actions/:actionId",requireOrganization,requirePermission("corrective-actions:update"),async(req,res,next)=>{try{
 const parsed=actionUpdateSchema.safeParse(req.body);if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",details:parsed.error.flatten()}});return;}
 const org=req.organizationMembership!.organizationId,action=await CorrectiveAction.findOne({_id:req.params.actionId,organizationId:org});
 if(!action){res.status(404).json({error:{code:"CORRECTIVE_ACTION_NOT_FOUND",message:"Corrective action was not found."}});return;}
 if(req.organizationMembership!.role==="worker"&&action.assignedTo?.toString()!==req.auth!.userId.toString()){res.status(403).json({error:{code:"ACTION_NOT_ASSIGNED",message:"Workers can update only actions assigned to them."}});return;}
 const target=parsed.data.status as CorrectiveActionStatus,from=action.status as CorrectiveActionStatus;
 if(!canTransitionCorrectiveAction(from,target)){res.status(409).json({error:{code:"INVALID_ACTION_TRANSITION",message:`Cannot move action from ${from} to ${target}.`}});return;}
 if(parsed.data.assignedTo!==undefined){if(req.organizationMembership!.role==="worker"){res.status(403).json({error:{code:"ASSIGNMENT_FORBIDDEN",message:"Workers cannot reassign corrective actions."}});return;}
 if(parsed.data.assignedTo&&!await Membership.exists({organizationId:org,userId:parsed.data.assignedTo,status:"active"})){res.status(400).json({error:{code:"INVALID_ASSIGNEE",message:"Assignee must be an active organization member."}});return;}action.assignedTo=parsed.data.assignedTo?new mongoose.Types.ObjectId(parsed.data.assignedTo):null;}
 if(parsed.data.dueAt){if(req.organizationMembership!.role==="worker"){res.status(403).json({error:{code:"DUE_DATE_FORBIDDEN",message:"Workers cannot change action due dates."}});return;}const date=new Date(parsed.data.dueAt);if(date<=new Date()){res.status(400).json({error:{code:"INVALID_DUE_DATE",message:"Due date must be in the future."}});return;}action.dueAt=date;}
 if(target==="ready_for_verification"){if(!parsed.data.completionNote?.trim()){res.status(400).json({error:{code:"COMPLETION_NOTE_REQUIRED",message:"A completion note is required before verification."}});return;}action.completionNote=parsed.data.completionNote;action.completedAt=new Date();}
 if(target==="closed"){if(!["owner","admin","safety_manager"].includes(req.organizationMembership!.role)){res.status(403).json({error:{code:"VERIFICATION_FORBIDDEN",message:"Only safety leaders can independently verify closure."}});return;}if(!action.completionNote){res.status(409).json({error:{code:"COMPLETION_MISSING",message:"Action must be submitted for verification before closure."}});return;}action.verifiedBy=req.auth!.userId;action.verifiedAt=new Date();}
 action.status=target;await action.save();
 await AuditEvent.create({organizationId:org,actorUserId:req.auth!.userId,action:`corrective_action.${target}`,targetType:"corrective_action",targetId:action.id,metadata:{reference:action.reference,from,to:target,assignedTo:action.assignedTo?.toString()??null},ipAddress:req.ip});
 res.json({correctiveAction:action});
 }catch(e){next(e);}});
