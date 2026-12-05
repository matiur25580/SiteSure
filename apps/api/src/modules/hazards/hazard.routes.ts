import {Router} from "express";
import mongoose from "mongoose";
import {z} from "zod";
import {authenticate,requireOrganization,requirePermission} from "../auth/auth.middleware.js";
import {AuditEvent} from "../audit/audit-event.model.js";
import {Hazard} from "./hazard.model.js";
import {calculateRiskScore} from "./risk-scoring.js";
export const hazardRouter=Router();
const categories=["working_at_height","machinery","electrical","chemical","fire","manual_handling","slips_trips_falls","environmental","other"] as const;
const createSchema=z.object({title:z.string().trim().min(4).max(160),description:z.string().trim().min(10).max(4000),category:z.enum(categories),location:z.string().trim().min(2).max(240),severity:z.number().int().min(1).max(5),likelihood:z.number().int().min(1).max(5),dueAt:z.string().datetime().optional()});
const updateSchema=z.object({status:z.enum(["triaged","in_progress","resolved","closed"]).optional(),assignedTo:z.string().refine(mongoose.isValidObjectId).nullable().optional(),correctiveAction:z.string().trim().max(3000).optional(),dueAt:z.string().datetime().nullable().optional()}).refine(v=>Object.keys(v).length>0);
const transitions:Record<string,string[]>={reported:["triaged"],triaged:["in_progress","resolved"],in_progress:["resolved"],resolved:["closed","in_progress"],closed:[]};
hazardRouter.use(authenticate);
hazardRouter.get("/:organizationId/hazards",requireOrganization,requirePermission("safety:read"),async(req,res,next)=>{
 try{
  const page=Math.max(1,Number(req.query.page)||1);const limit=Math.min(100,Math.max(1,Number(req.query.limit)||20));
  const filter:Record<string,unknown>={organizationId:req.organizationMembership!.organizationId};
  if(typeof req.query.status==="string")filter.status=req.query.status;
  if(typeof req.query.category==="string")filter.category=req.query.category;
  if(typeof req.query.riskLevel==="string")filter.riskLevel=req.query.riskLevel;
  if(typeof req.query.search==="string"&&req.query.search.trim())filter.$or=[{reference:{$regex:req.query.search.trim().slice(0,80),$options:"i"}},{title:{$regex:req.query.search.trim().slice(0,80),$options:"i"}},{location:{$regex:req.query.search.trim().slice(0,80),$options:"i"}}];
  const [items,total]=await Promise.all([Hazard.find(filter).sort({createdAt:-1}).skip((page-1)*limit).limit(limit).populate("reportedBy","fullName email").populate("assignedTo","fullName email").lean(),Hazard.countDocuments(filter)]);
  res.json({items,page,limit,total,pages:Math.ceil(total/limit)});
 }catch(error){next(error);}
});
hazardRouter.post("/:organizationId/hazards",requireOrganization,requirePermission("hazards:create"),async(req,res,next)=>{
 try{
  const parsed=createSchema.safeParse(req.body);if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",details:parsed.error.flatten()}});return;}
  const {score,level}=calculateRiskScore(parsed.data.severity,parsed.data.likelihood);
  const reference=`HZD-${new Date().getUTCFullYear()}-${new mongoose.Types.ObjectId().toString().slice(-6).toUpperCase()}`;
  const hazard=await Hazard.create({...parsed.data,organizationId:req.organizationMembership!.organizationId,reference,riskScore:score,riskLevel:level,reportedBy:req.auth!.userId,dueAt:parsed.data.dueAt?new Date(parsed.data.dueAt):null});
  await AuditEvent.create({organizationId:req.organizationMembership!.organizationId,actorUserId:req.auth!.userId,action:"hazard.reported",targetType:"hazard",targetId:hazard.id,metadata:{reference,riskScore:score,riskLevel:level},ipAddress:req.ip,userAgent:req.get("user-agent")?.slice(0,500)});
  res.status(201).json({hazard});
 }catch(error){next(error);}
});
hazardRouter.get("/:organizationId/hazards/:hazardId",requireOrganization,requirePermission("safety:read"),async(req,res,next)=>{
 try{const hazard=await Hazard.findOne({_id:req.params.hazardId,organizationId:req.organizationMembership!.organizationId}).populate("reportedBy","fullName email").populate("assignedTo","fullName email").lean();if(!hazard){res.status(404).json({error:{code:"HAZARD_NOT_FOUND",message:"Hazard report was not found."}});return;}res.json({hazard});}catch(error){next(error);}
});
hazardRouter.patch("/:organizationId/hazards/:hazardId",requireOrganization,requirePermission("hazards:review"),async(req,res,next)=>{
 try{
  const parsed=updateSchema.safeParse(req.body);if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",details:parsed.error.flatten()}});return;}
  const hazard=await Hazard.findOne({_id:req.params.hazardId,organizationId:req.organizationMembership!.organizationId});if(!hazard){res.status(404).json({error:{code:"HAZARD_NOT_FOUND",message:"Hazard report was not found."}});return;}
  const changes=parsed.data;
  if(changes.status&&changes.status!==hazard.status&&!(transitions[hazard.status] ?? []).includes(changes.status)){res.status(409).json({error:{code:"INVALID_STATUS_TRANSITION",message:`Cannot transition a hazard from ${hazard.status} to ${changes.status}.`}});return;}
  const before={status:hazard.status,assignedTo:hazard.assignedTo?.toString()??null,correctiveAction:hazard.correctiveAction};
  if(changes.status)hazard.status=changes.status;
  if(changes.assignedTo!==undefined){if(changes.assignedTo&&!await mongoose.model("User").exists({_id:changes.assignedTo,status:"active"})){res.status(400).json({error:{code:"INVALID_ASSIGNEE",message:"Assignee must be an active user."}});return;}if(changes.assignedTo){const Membership=mongoose.model("Membership");if(!await Membership.exists({organizationId:hazard.organizationId,userId:changes.assignedTo,status:"active"})){res.status(400).json({error:{code:"ASSIGNEE_NOT_IN_ORGANIZATION",message:"Assignee must be an active member of this organization."}});return;}}hazard.assignedTo=changes.assignedTo?new mongoose.Types.ObjectId(changes.assignedTo):null;}
  if(changes.correctiveAction!==undefined)hazard.correctiveAction=changes.correctiveAction;
  if(changes.dueAt!==undefined)hazard.dueAt=changes.dueAt?new Date(changes.dueAt):null;
  if(changes.status==="resolved")hazard.resolvedAt=new Date();if(changes.status==="in_progress")hazard.resolvedAt=null;
  await hazard.save();
  await AuditEvent.create({organizationId:hazard.organizationId,actorUserId:req.auth!.userId,action:"hazard.updated",targetType:"hazard",targetId:hazard.id,metadata:{before,after:{status:hazard.status,assignedTo:hazard.assignedTo?.toString()??null,correctiveAction:hazard.correctiveAction}},ipAddress:req.ip});
  res.json({hazard});
 }catch(error){next(error);}
});
