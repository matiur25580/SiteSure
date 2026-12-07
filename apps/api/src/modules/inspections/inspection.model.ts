import {Schema,model} from "mongoose";
const inspectionSchema=new Schema({
 organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true},
 reference:{type:String,required:true,trim:true,uppercase:true},
 title:{type:String,required:true,trim:true,maxlength:160},
 inspectionType:{type:String,enum:["workplace","fire_safety","equipment","electrical","housekeeping","ppe","custom"],required:true},
 siteLocation:{type:String,required:true,trim:true,maxlength:240},
 checklist:[{key:{type:String,required:true,trim:true,maxlength:60},label:{type:String,required:true,trim:true,maxlength:240},result:{type:String,enum:["pending","pass","fail","not_applicable"],default:"pending",required:true},notes:{type:String,trim:true,maxlength:1000,default:""}}],
 status:{type:String,enum:["draft","submitted","reviewed"],default:"draft",required:true},
 inspectorId:{type:Schema.Types.ObjectId,ref:"User",required:true},
 submittedAt:{type:Date,default:null},
 reviewedBy:{type:Schema.Types.ObjectId,ref:"User",default:null},
 reviewedAt:{type:Date,default:null},
 reviewNote:{type:String,trim:true,maxlength:2000,default:""}
},{timestamps:true,versionKey:false});
inspectionSchema.index({organizationId:1,reference:1},{unique:true});
inspectionSchema.index({organizationId:1,status:1,createdAt:-1});
inspectionSchema.index({organizationId:1,siteLocation:1,createdAt:-1});
export const Inspection=model("Inspection",inspectionSchema);
