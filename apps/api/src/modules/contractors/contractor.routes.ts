import {Router} from "express";
import mongoose from "mongoose";
import {z} from "zod";
import {authenticate,requireOrganization,requirePermission} from "../auth/auth.middleware.js";
import {AuditEvent} from "../audit/audit-event.model.js";
import {Contractor} from "./contractor.model.js";
export const contractorRouter=Router();
const documentTypes=["insurance_certificate","safety_policy","risk_assessment","competency_certificate","training_record","other"] as const;
const serviceTypes=["electrical","mechanical","construction","cleaning","logistics","confined_space","working_at_height","hot_work","other"] as const;
const evidenceSchema=z.object({documentType:z.enum(documentTypes),label:z.string().trim().min(2).max(160),reference:z.string().url().max(1000).refine(v=>{try{return new URL(v).protocol==="https:";}catch{return false;}},{message:"Evidence reference must use HTTPS"}),expiresAt:z.string().datetime().optional()}).strict();
const createSchema=z.object({legalName:z.string().trim().min(2).max(180),registrationNumber:z.string().trim().min(2).max(80),contactName:z.string().trim().min(2).max(120),contactEmail:z.string().trim().email().max(254),contactPhone:z.string().trim().min(5).max(40),serviceCategories:z.array(z.enum(serviceTypes)).min(1).max(9),siteLocations:z.array(z.string().trim().min(2).max(240)).max(30).default([]),insuranceExpiry:z.string().datetime(),evidence:z.array(evidenceSchema).min(2).max(20)}).strict();
const reviewSchema=z.object({status:z.enum(["approved","rejected","suspended"]),reviewNote:z.string().trim().max(2000).optional()}).strict().superRefine((v,ctx)=>{if(["rejected","suspended"].includes(v.status)&&!v.reviewNote?.trim())ctx.addIssue({code:"custom",message:"A rationale is required for rejection or suspension",path:["reviewNote"]});});
export function contractorEvidenceIsCurrent(input:{insuranceExpiry:Date;evidence:Array<{documentType:string;expiresAt?:Date|null}>},now=new Date()){
 const required=["insurance_certificate","safety_policy","competency_certificate"];
 return input.insuranceExpiry>now&&required.every(type=>input.evidence.some(item=>item.documentType===type&&(!item.expiresAt||item.expiresAt>now)))&&input.evidence.every(item=>!item.expiresAt||item.expiresAt>now);
}
contractorRouter.use(authenticate);
contractorRouter.get("/:organizationId/contractors",requireOrganization,requirePermission("contractors:read"),async(req,res,next)=>{try{
 const page=Math.min(100000,Math.max(1,Number(req.query.page)||1)),limit=Math.min(100,Math.max(1,Number(req.query.limit)||25)),filter:Record<string,unknown>={organizationId:req.organizationMembership!.organizationId};
 if(typeof req.query.status==="string"&&["pending_review","approved","rejected","suspended"].includes(req.query.status))filter.status=req.query.status;
 if(typeof req.query.search==="string"&&req.query.search.trim()){const escaped=req.query.search.trim().slice(0,80).replace(/[.*+?^${}()|[\]\\]/g,"\\$&");const pattern=new RegExp(escaped,"i");filter.$or=[{reference:pattern},{legalName:pattern},{registrationNumber:pattern},{contactEmail:pattern}];}
 const [items,total]=await Promise.all([Contractor.find(filter).select("-evidence.reference").sort({createdAt:-1,_id:-1}).skip((page-1)*limit).limit(limit).lean(),Contractor.countDocuments(filter)]);
 res.json({items,page,limit,total,pages:Math.ceil(total/limit)});
 }catch(error){next(error);}});
contractorRouter.post("/:organizationId/contractors",requireOrganization,requirePermission("contractors:manage"),async(req,res,next)=>{try{
 const parsed=createSchema.safeParse(req.body);if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",details:parsed.error.flatten()}});return;}
 const data=parsed.data,organizationId=req.organizationMembership!.organizationId;
 if(new Date(data.insuranceExpiry)<=new Date()){res.status(400).json({error:{code:"INSURANCE_EXPIRED",message:"Insurance must remain valid at submission."}});return;}
 if(new Set(data.serviceCategories).size!==data.serviceCategories.length||new Set(data.siteLocations.map(x=>x.toLowerCase())).size!==data.siteLocations.length){res.status(400).json({error:{code:"DUPLICATE_CONTRACTOR_SCOPE",message:"Service categories and site locations must be unique."}});return;}
 const registrationNumber=data.registrationNumber.toUpperCase();
 if(await Contractor.exists({organizationId,registrationNumber})){res.status(409).json({error:{code:"CONTRACTOR_ALREADY_REGISTERED",message:"This contractor registration already exists in the workspace."}});return;}
 const reference=`CTR-${new Date().getUTCFullYear()}-${new mongoose.Types.ObjectId().toString().slice(-6).toUpperCase()}`;
 const contractor=await Contractor.create({...data,organizationId,registrationNumber,insuranceExpiry:new Date(data.insuranceExpiry),evidence:data.evidence.map(item=>({...item,expiresAt:item.expiresAt?new Date(item.expiresAt):null})),reference,status:"pending_review",submittedBy:req.auth!.userId});
 await AuditEvent.create({organizationId,actorUserId:req.auth!.userId,action:"contractor.onboarding_submitted",targetType:"contractor",targetId:contractor.id,metadata:{reference,serviceCategories:data.serviceCategories,siteCount:data.siteLocations.length,evidenceCount:data.evidence.length},ipAddress:req.ip,userAgent:req.get("user-agent")?.slice(0,500)});
 res.status(201).json({contractor});
 }catch(error){next(error);}});
contractorRouter.get("/:organizationId/contractors/:contractorId",requireOrganization,requirePermission("contractors:read"),async(req,res,next)=>{try{if(!mongoose.isValidObjectId(req.params.contractorId)){res.status(400).json({error:{code:"INVALID_CONTRACTOR_ID",message:"Contractor ID is invalid."}});return;}const contractor=await Contractor.findOne({_id:req.params.contractorId,organizationId:req.organizationMembership!.organizationId}).populate("submittedBy","fullName email").populate("reviewedBy","fullName email").lean();if(!contractor){res.status(404).json({error:{code:"CONTRACTOR_NOT_FOUND",message:"Contractor was not found."}});return;}res.json({contractor});}catch(error){next(error);}});
contractorRouter.patch("/:organizationId/contractors/:contractorId/review",requireOrganization,requirePermission("contractors:manage"),async(req,res,next)=>{try{
 const parsed=reviewSchema.safeParse(req.body);if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",details:parsed.error.flatten()}});return;}
 if(!mongoose.isValidObjectId(req.params.contractorId)){res.status(400).json({error:{code:"INVALID_CONTRACTOR_ID",message:"Contractor ID is invalid."}});return;}
 const organizationId=req.organizationMembership!.organizationId,current=await Contractor.findOne({_id:req.params.contractorId,organizationId});
 if(!current){res.status(404).json({error:{code:"CONTRACTOR_NOT_FOUND",message:"Contractor was not found."}});return;}
 const target=parsed.data.status,from=current.status;
 if(!((from==="pending_review"&&["approved","rejected"].includes(target))||(from==="approved"&&target==="suspended")||(from==="suspended"&&target==="approved"))){res.status(409).json({error:{code:"INVALID_CONTRACTOR_TRANSITION",message:`Cannot move contractor from ${from} to ${target}.`}});return;}
 if(target==="approved"&&!contractorEvidenceIsCurrent({insuranceExpiry:current.insuranceExpiry,evidence:current.evidence},new Date())){res.status(422).json({error:{code:"CONTRACTOR_EVIDENCE_INCOMPLETE",message:"Approval requires current insurance, safety policy and competency evidence, and no expired evidence."}});return;}
 const updated=await Contractor.findOneAndUpdate({_id:current._id,organizationId,status:from},{$set:{status:target,reviewedBy:req.auth!.userId,reviewedAt:new Date(),reviewNote:parsed.data.reviewNote??""}},{new:true,runValidators:true});
 if(!updated){res.status(409).json({error:{code:"CONCURRENT_CONTRACTOR_REVIEW",message:"Contractor status changed during review. Reload and try again."}});return;}
 await AuditEvent.create({organizationId,actorUserId:req.auth!.userId,action:`contractor.${target}`,targetType:"contractor",targetId:updated.id,metadata:{from,to:target,rationale:parsed.data.reviewNote??""},ipAddress:req.ip});
 res.json({contractor:updated});
 }catch(error){next(error);}});
