import {Schema,model} from "mongoose";
const hazardSchema=new Schema({
 organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true},
 reference:{type:String,required:true},
 title:{type:String,required:true,trim:true,maxlength:160},
 description:{type:String,required:true,trim:true,maxlength:4000},
 category:{type:String,enum:["working_at_height","machinery","electrical","chemical","fire","manual_handling","slips_trips_falls","environmental","other"],required:true},
 location:{type:String,required:true,trim:true,maxlength:240},
 severity:{type:Number,required:true,min:1,max:5},
 likelihood:{type:Number,required:true,min:1,max:5},
 riskScore:{type:Number,required:true,min:1,max:25},
 riskLevel:{type:String,enum:["low","moderate","high","critical"],required:true},
 status:{type:String,enum:["reported","triaged","in_progress","resolved","closed"],default:"reported",required:true},
 reportedBy:{type:Schema.Types.ObjectId,ref:"User",required:true},
 assignedTo:{type:Schema.Types.ObjectId,ref:"User",default:null},
 correctiveAction:{type:String,trim:true,maxlength:3000,default:""},
 dueAt:{type:Date,default:null},
 resolvedAt:{type:Date,default:null}
},{timestamps:true,versionKey:false});
hazardSchema.index({organizationId:1,reference:1},{unique:true});
hazardSchema.index({organizationId:1,status:1,createdAt:-1});
hazardSchema.index({organizationId:1,riskLevel:1,createdAt:-1});
hazardSchema.index({organizationId:1,category:1,createdAt:-1});
hazardSchema.index({organizationId:1,location:1});
export const Hazard=model("Hazard",hazardSchema);
