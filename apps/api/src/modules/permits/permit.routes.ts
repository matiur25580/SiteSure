import {Router} from "express";
import mongoose from "mongoose";
import {z} from "zod";
import {authenticate,requireOrganization,requirePermission} from "../auth/auth.middleware.js";
import {AuditEvent} from "../audit/audit-event.model.js";
import {Permit} from "./permit.model.js";
import {assertPermitWindow,canTransitionPermit,type PermitStatus} from "./permit-workflow.js";
export const permitRouter=Router();
const permitTypes=["hot_work","confined_space","working_at_height","electrical_isolation","excavation","lifting_operation","general"] as const;
const createSchema=z.object({permitType:z.enum(permitTypes),title:z.string().trim().min(4).max(160),scope:z.string().trim().min(10).max(4000),location:z.string().trim().min(2).max(240),hazards:z.array(z.string().refine(mongoose.isValidObjectId)).max(30).default([]),controlMeasures:z.array(z.string().trim().min(5).max(500)).min(1).max(30),startAt:z.string().datetime(),endAt:z.string().datetime()});
const transitionSchema=z.object({status:z.enum(["submitted","approved","rejected","active","suspended","completed","cancelled","draft"]),reviewNote:z.string().trim().max(2000).optional()}).refine(v=>Object.keys(v).length>0);
permitRouter.use(authenticate);
permitRouter.get("/:organizationId/permits",requireOrganization,requirePermission("safety:read"),async(req,res,next)=>{
 try{
  const page=Math.max(1,Number(req.query.page)||1),limit=Math.min(100,Math.max(1,Number(req.query.limit)||20));
  const filter:Record<string,unknown>={organizationId:req.organizationMembership!.organizationId};
  if(typeof req.query.status==="string")filter.status=req.query.status;
  if(typeof req.query.permitType==="string")filter.permitType=req.query.permitType;
  if(typeof req.query.search==="string"&&req.query.search.trim())filter.$or=[{reference:{$regex:req.query.search.trim().slice(0,80),$options:"i"}},{title:{$regex:req.query.search.trim().slice(0,80),$options:"i"}},{location:{$regex:req.query.search.trim().slice(0,80),$options:"i"}}];
  const [items,total]=await Promise.all([Permit.find(filter).sort({createdAt:-1}).skip((page-1)*limit).limit(limit).populate("requestedBy","fullName email").populate("reviewedBy","fullName email").lean(),Permit.countDocuments(filter)]);
  res.json({items,page,limit,total,pages:Math.ceil(total/limit)});
 }catch(error){next(error);}
});
permitRouter.post("/:organizationId/permits",requireOrganization,requirePermission("permits:manage"),async(req,res,next)=>{
 try{
  const parsed=createSchema.safeParse(req.body);if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",details:parsed.error.flatten()}});return;}
  const startAt=new Date(parsed.data.startAt),endAt=new Date(parsed.data.endAt);
  try{assertPermitWindow(startAt,endAt);}catch(error){res.status(400).json({error:{code:"INVALID_PERMIT_WINDOW",message:error instanceof Error?error.message:"Invalid permit window"}});return;}
  if(parsed.data.hazards.length){const found=await mongoose.model("Hazard").countDocuments({_id:{$in:parsed.data.hazards},organizationId:req.organizationMembership!.organizationId});if(found!==new Set(parsed.data.hazards).size){res.status(400).json({error:{code:"INVALID_HAZARD_REFERENCE",message:"Every linked hazard must belong to this organization."}});return;}}
  const reference=`PTW-${new Date().getUTCFullYear()}-${new mongoose.Types.ObjectId().toString().slice(-6).toUpperCase()}`;
  const permit=await Permit.create({...parsed.data,organizationId:req.organizationMembership!.organizationId,reference,startAt,endAt,requestedBy:req.auth!.userId,status:"draft"});
  await AuditEvent.create({organizationId:req.organizationMembership!.organizationId,actorUserId:req.auth!.userId,action:"permit.created",targetType:"permit",targetId:permit.id,metadata:{reference,permitType:permit.permitType,startAt,endAt},ipAddress:req.ip,userAgent:req.get("user-agent")?.slice(0,500)});
  res.status(201).json({permit});
 }catch(error){next(error);}
});
permitRouter.get("/:organizationId/permits/:permitId",requireOrganization,requirePermission("safety:read"),async(req,res,next)=>{
 try{const permit=await Permit.findOne({_id:req.params.permitId,organizationId:req.organizationMembership!.organizationId}).populate("requestedBy","fullName email").populate("reviewedBy","fullName email").populate("hazards","reference title riskLevel").lean();if(!permit){res.status(404).json({error:{code:"PERMIT_NOT_FOUND",message:"Permit was not found."}});return;}res.json({permit});}catch(error){next(error);}
});
permitRouter.patch("/:organizationId/permits/:permitId/status",requireOrganization,requirePermission("permits:manage"),async(req,res,next)=>{
 try{
  const parsed=transitionSchema.safeParse(req.body);if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",details:parsed.error.flatten()}});return;}
  const permit=await Permit.findOne({_id:req.params.permitId,organizationId:req.organizationMembership!.organizationId});if(!permit){res.status(404).json({error:{code:"PERMIT_NOT_FOUND",message:"Permit was not found."}});return;}
  const nextStatus=parsed.data.status as PermitStatus;
  if(!canTransitionPermit(permit.status as PermitStatus,nextStatus)){res.status(409).json({error:{code:"INVALID_STATUS_TRANSITION",message:`Cannot transition a permit from ${permit.status} to ${nextStatus}.`}});return;}
  const now=new Date();
  if(nextStatus==="active"&&(permit.startAt>now||permit.endAt<=now)){res.status(409).json({error:{code:"PERMIT_OUTSIDE_VALIDITY_WINDOW",message:"A permit can only be activated during its approved validity window."}});return;}
  const before=permit.status;permit.status=nextStatus;
  if(["approved","rejected"].includes(nextStatus)){permit.reviewedBy=new mongoose.Types.ObjectId(req.auth!.userId);permit.reviewNote=parsed.data.reviewNote??"";}
  if(nextStatus==="active")permit.activatedAt=now;
  if(["completed","cancelled"].includes(nextStatus))permit.closedAt=now;
  await permit.save();
  await AuditEvent.create({organizationId:permit.organizationId,actorUserId:req.auth!.userId,action:"permit.status_changed",targetType:"permit",targetId:permit.id,metadata:{from:before,to:nextStatus,reviewNote:parsed.data.reviewNote??""},ipAddress:req.ip});
  res.json({permit});
 }catch(error){next(error);}
});
