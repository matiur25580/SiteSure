import {Schema,model} from "mongoose";
const correctiveActionSchema=new Schema({
 organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true},
 reference:{type:String,required:true,trim:true,uppercase:true},
 inspectionId:{type:Schema.Types.ObjectId,ref:"Inspection",required:true},
 findingKey:{type:String,required:true,trim:true,maxlength:60},
 description:{type:String,required:true,trim:true,maxlength:2000},
 siteLocation:{type:String,required:true,trim:true,maxlength:240},
 priority:{type:String,enum:["low","medium","high","critical"],required:true},
 assignedTo:{type:Schema.Types.ObjectId,ref:"User",default:null},
 dueAt:{type:Date,required:true},
 status:{type:String,enum:["open","in_progress","ready_for_verification","closed"],default:"open",required:true},
 completionNote:{type:String,trim:true,maxlength:2000,default:""},
 completedAt:{type:Date,default:null},
 verifiedBy:{type:Schema.Types.ObjectId,ref:"User",default:null},
 verifiedAt:{type:Date,default:null}
},{timestamps:true,versionKey:false});
correctiveActionSchema.index({organizationId:1,reference:1},{unique:true});
correctiveActionSchema.index({organizationId:1,status:1,dueAt:1});
correctiveActionSchema.index({organizationId:1,assignedTo:1,status:1});
correctiveActionSchema.index({organizationId:1,inspectionId:1,findingKey:1},{unique:true});
export const CorrectiveAction=model("CorrectiveAction",correctiveActionSchema);
