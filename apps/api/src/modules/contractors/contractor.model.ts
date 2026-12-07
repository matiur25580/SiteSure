import {Schema,model} from "mongoose";
const contractorSchema=new Schema({
 organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true},
 reference:{type:String,required:true,trim:true,uppercase:true,maxlength:40},
 legalName:{type:String,required:true,trim:true,maxlength:180},
 registrationNumber:{type:String,required:true,trim:true,uppercase:true,maxlength:80},
 contactName:{type:String,required:true,trim:true,maxlength:120},
 contactEmail:{type:String,required:true,trim:true,lowercase:true,maxlength:254},
 contactPhone:{type:String,required:true,trim:true,maxlength:40},
 serviceCategories:[{type:String,enum:["electrical","mechanical","construction","cleaning","logistics","confined_space","working_at_height","hot_work","other"],required:true}],
 siteLocations:[{type:String,trim:true,maxlength:240}],
 insuranceExpiry:{type:Date,required:true},
 evidence:[{documentType:{type:String,enum:["insurance_certificate","safety_policy","risk_assessment","competency_certificate","training_record","other"],required:true},reference:{type:String,required:true,trim:true,maxlength:1000},expiresAt:{type:Date,default:null},label:{type:String,required:true,trim:true,maxlength:160}}],
 status:{type:String,enum:["pending_review","approved","rejected","suspended"],default:"pending_review",required:true},
 submittedBy:{type:Schema.Types.ObjectId,ref:"User",required:true},
 reviewedBy:{type:Schema.Types.ObjectId,ref:"User",default:null},
 reviewedAt:{type:Date,default:null},
 reviewNote:{type:String,trim:true,maxlength:2000,default:""}
},{timestamps:true,versionKey:false});
contractorSchema.index({organizationId:1,reference:1},{unique:true});
contractorSchema.index({organizationId:1,registrationNumber:1},{unique:true});
contractorSchema.index({organizationId:1,status:1,createdAt:-1});
contractorSchema.index({organizationId:1,insuranceExpiry:1,status:1});
export const Contractor=model("Contractor",contractorSchema);
